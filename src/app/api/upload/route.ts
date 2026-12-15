import { NextResponse } from "next/server";
import { writeFile, mkdir, access } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { getSession } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/rate-limit";

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_VIDEO_BYTES = 30 * 1024 * 1024; // 30MB

/**
 * Magic-byte signature inspection to prevent MIME-spoofed executable/HTML uploads.
 */
function hasValidMagicBytes(buf: Buffer, kind: "jpg" | "png" | "webp" | "mp4" | "webm"): boolean {
  if (buf.length < 12) return false;
  switch (kind) {
    case "jpg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case "png":
      return (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47
      );
    case "webp":
      return (
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "mp4":
      return buf.subarray(4, 8).toString("ascii") === "ftyp";
    case "webm":
      return (
        buf[0] === 0x1a &&
        buf[1] === 0x45 &&
        buf[2] === 0xdf &&
        buf[3] === 0xa3
      );
    default:
      return false;
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "vendor" && session.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`upload:${session.userId}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Upload rate limit reached. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const imageExt = IMAGE_TYPES[file.type] as "jpg" | "png" | "webp" | undefined;
    const videoExt = VIDEO_TYPES[file.type] as "mp4" | "webm" | undefined;

    if (!imageExt && !videoExt) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP images or MP4, WebM videos are allowed." },
        { status: 400 }
      );
    }

    const maxBytes = videoExt ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (file.size === 0 || file.size > maxBytes) {
      return NextResponse.json(
        { error: videoExt ? "Video must be between 1B and 30MB." : "Image must be under 5MB." },
        { status: 400 }
      );
    }

    const ext = (imageExt ?? videoExt)!;
    const buffer = Buffer.from(await file.arrayBuffer());

    if (!hasValidMagicBytes(buffer, ext)) {
      return NextResponse.json(
        { error: "File contents do not match declared media format." },
        { status: 400 }
      );
    }

    // Content-addressed hash prevents duplicate uploads of identical media
    const sha256 = crypto.createHash("sha256").update(buffer).digest("hex").slice(0, 24);
    const fileName = `media-${sha256}.${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });
    const fullPath = path.join(uploadDir, fileName);

    let deduplicated = false;
    try {
      await access(fullPath);
      deduplicated = true;
    } catch {
      await writeFile(fullPath, buffer);
    }

    return NextResponse.json(
      {
        url: `/uploads/${fileName}`,
        mediaType: videoExt ? "video" : "image",
        sha256,
        deduplicated,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
