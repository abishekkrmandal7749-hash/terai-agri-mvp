import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardHeader from "@/components/DashboardHeader";

export default async function FarmerDashboard() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, approval_status")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    profile.role !== "farmer" ||
    profile.approval_status !== "approved"
  ) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-gray-100">
      <DashboardHeader title="Farmer" subtitle="Farmer Dashboard" />

      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">Welcome</p>
          <h2 className="mt-1 text-2xl font-bold text-green-800">
            {profile.full_name}
          </h2>
          <p className="mt-3 text-gray-600">Your farmer account is active.</p>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h3 className="font-bold text-gray-800">My Stored Produce</h3>
            <p className="mt-2 text-sm text-gray-500">
              View produce stored at your registered cold storage facility.
            </p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h3 className="font-bold text-gray-800">My Receipts</h3>
            <p className="mt-2 text-sm text-gray-500">
              View your digital storage receipts.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
