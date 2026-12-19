import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardHeader from "@/components/DashboardHeader";
import FacilityManager from "@/components/storage/FacilityManager";

export const instant = false;

export default async function FacilitiesPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role, approval_status")
    .eq("id", user.id)
    .single();

  if (
    profileError ||
    !profile ||
    profile.role !== "storage_operator" ||
    profile.approval_status !== "approved"
  ) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <DashboardHeader
        title="Storage Operator"
        subtitle="Facility Registration & Chamber Management"
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/storage/setup"
            className="text-sm font-semibold text-green-700 hover:text-green-900"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <section className="mb-8 rounded-2xl bg-gradient-to-r from-green-800 to-emerald-600 p-6 text-white shadow-lg sm:p-8">
          <p className="text-sm text-green-100">Facility Management</p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            Manage Your Storage Facilities
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-green-50">
            Welcome, {profile.full_name}. Register your cold storage facilities,
            organize chambers and maintain their storage capacity information.
          </p>
        </section>

        <FacilityManager userId={user.id} />

        <footer className="mt-10 border-t border-slate-200 py-6 text-center text-xs text-slate-400">
          Terai Agri-Supply & Cold Storage Marketplace
        </footer>
      </div>
    </main>
  );
}
