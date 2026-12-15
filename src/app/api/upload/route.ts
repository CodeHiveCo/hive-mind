import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { getSession } from "@/lib/auth/session";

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

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "vendor" && session.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const imageExt = IMAGE_TYPES[file.type];
    const videoExt = VIDEO_TYPES[file.type];

    if (!imageExt && !videoExt) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP images or MP4, WebM videos are allowed." },
        { status: 400 }
      );
    }

    const maxBytes = videoExt ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: videoExt ? "Video must be under 30MB." : "Image must be under 5MB." },
        { status: 400 }
      );
    }

    const ext = imageExt ?? videoExt;
    const fileName = `upload-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(uploadDir, fileName), buffer);

    return NextResponse.json(
      {
        url: `/uploads/${fileName}`,
        mediaType: videoExt ? "video" : "image",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Upload failed." }, { status: 500 });
  }
}
