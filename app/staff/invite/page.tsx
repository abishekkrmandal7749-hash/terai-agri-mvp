import { Suspense } from "react";
import StaffInvitation from "@/components/storage/StaffInvitation";

export default function StaffInvitationPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-12 text-center text-sm text-slate-500">
          Loading invitation...
        </div>
      }
    >
      <StaffInvitation />
    </Suspense>
  );
}
