import { Suspense } from "react";
import { ProfileSettingsClient } from "@/components/ProfileSettingsClient";

export const metadata = {
  title: "Profile & Marketplace Settings | HiveMind",
  description:
    "Manage your shipping address, notification preferences, followed stores, and account security.",
};

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-xs text-neutral-500">
          Loading profile...
        </div>
      }
    >
      <ProfileSettingsClient />
    </Suspense>
  );
}
