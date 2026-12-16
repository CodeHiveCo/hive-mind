import { AfricanLoader } from "@/components/AfricanLoader";

export default function GlobalLoading() {
  return (
    <div className="flex min-h-[70vh] w-full items-center justify-center bg-african-roots-light px-4">
      <AfricanLoader label="Loading HiveMind..." variant="light" size="lg" />
    </div>
  );
}
