import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StaffManager from "@/components/storage/StaffManager";

export default function StorageStaffPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate-500">
          Loading staff management...
        </div>
      }
    >
      <StaffAuthGate />
    </Suspense>
  );
}

async function StaffAuthGate() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role, approval_status")
    .eq("id", user.id)
    .single();

  if (
    error ||
    !profile ||
    profile.role !== "storage_operator" ||
    profile.approval_status !== "approved"
  ) {
    redirect("/login");
  }

  return <StaffManager />;
}
