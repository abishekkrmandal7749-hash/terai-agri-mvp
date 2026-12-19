import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import DashboardHeader from "@/components/DashboardHeader";

const modules = [
  {
    icon: "🏭",
    title: "Facilities & Chambers",
    description: "Register cold storage facilities and manage chambers.",
    href: "/storage/facilities",
    action: "Manage facilities",
  },
  {
    icon: "👨‍🌾",
    title: "Farmer Management",
    description: "Register farmers and manage their records.",
    href: "/storage/farmers",
    action: "Manage farmers",
  },
  {
    icon: "📥",
    title: "Stock Inward",
    description: "Record produce received from farmers.",
    href: "/storage/inward",
    action: "Record inward stock",
  },
  {
    icon: "🧾",
    title: "Digital Receipts",
    description: "Search, view and download stock receipts.",
    href: "/storage/receipts",
    action: "Open receipts",
  },
  {
    icon: "📦",
    title: "Inventory Management",
    description: "Monitor stored produce and available quantities.",
    href: "/storage/inventory",
    action: "View inventory",
  },
  {
    icon: "🛒",
    title: "Marketplace Listings",
    description: "Publish, update or pause produce listings.",
    href: "/storage/listings",
    action: "Manage listings",
  },
  {
    icon: "📋",
    title: "Buyer Orders",
    description: "Review orders and accept, reject or fulfil them.",
    href: "/storage/orders",
    action: "Manage orders",
  },
  {
    icon: "🚚",
    title: "Stock Outward",
    description: "Record dispatches and monitor stock leaving storage.",
    href: "/storage/outward",
    action: "Manage dispatches",
  },
  {
    icon: "👥",
    title: "Staff Management",
    description: "Invite staff, view assigned staff and deactivate access.",
    href: "/storage/staff",
    action: "Manage staff",
  },
];

type Chamber = {
  id: string;
  facility_id: string;
  chamber_name: string;
  capacity_tonnes: number;
  status: string;
};

async function StorageDashboardContent() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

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

  const { data: facilities, error: facilityError } = await supabase
    .from("storage_facilities")
    .select("id, facility_name, district, municipality, created_at")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const facilityIds = (facilities || []).map((facility) => facility.id);
  let chambers: Chamber[] = [];
  let chamberError: string | null = null;

  if (facilityIds.length > 0) {
    const result = await supabase
      .from("storage_chambers")
      .select("id, facility_id, chamber_name, capacity_tonnes, status")
      .in("facility_id", facilityIds);
    if (result.error) chamberError = result.error.message;
    else chambers = (result.data || []) as Chamber[];
  }

  const { count: farmerCount, error: farmerError } = await supabase
    .from("storage_farmers")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user.id);

  const facilityCount = facilities?.length || 0;
  const chamberCount = chambers.length;
  const totalCapacity = chambers.reduce(
    (total, chamber) => total + Number(chamber.capacity_tonnes || 0),
    0,
  );
  const databaseError =
    facilityError?.message || chamberError || farmerError?.message;

  const stats = [
    {
      title: "Storage Facilities",
      value: facilityCount,
      description: "Registered facilities",
      symbol: "🏭",
    },
    {
      title: "Storage Chambers",
      value: chamberCount,
      description: "Total chambers",
      symbol: "❄️",
    },
    {
      title: "Total Capacity",
      value: `${totalCapacity.toLocaleString("en-IN")} MT`,
      description: "Combined chamber capacity",
      symbol: "📦",
    },
    {
      title: "Registered Farmers",
      value: farmerCount ?? 0,
      description: "Farmers under your account",
      symbol: "👨‍🌾",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-100">
      <DashboardHeader
        title="Storage Operator"
        subtitle="Cold Storage Management"
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="mb-8 rounded-2xl bg-gradient-to-r from-green-800 to-emerald-600 p-6 text-white shadow-lg sm:p-8">
          <p className="text-sm text-green-100">Storage Management Dashboard</p>
          <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
            Welcome, {profile.full_name}
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-green-50">
            Manage your facilities, farmers, stock inward, inventory,
            marketplace listings, buyer orders and staff from one place.
          </p>
          <div className="mt-5 inline-flex rounded-full bg-white/15 px-4 py-2 text-sm font-medium">
            ✓ Account approved and active
          </div>
        </section>

        {databaseError && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <strong>Could not load all dashboard data.</strong>
            <p className="mt-1">{databaseError}</p>
          </div>
        )}

        <section>
          <div className="mb-4">
            <h3 className="text-xl font-bold text-slate-800">Overview</h3>
            <p className="mt-1 text-sm text-slate-500">
              Your current storage operation summary.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">
                    {stat.title}
                  </p>
                  <span className="text-2xl">{stat.symbol}</span>
                </div>
                <p className="mt-4 text-3xl font-bold text-slate-800">
                  {stat.value}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  {stat.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-9">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold text-slate-800">
                My Facilities
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Facilities registered under your account.
              </p>
            </div>
            <Link
              href="/storage/facilities"
              className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800"
            >
              + Add Facility
            </Link>
          </div>
          {facilityCount === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <div className="text-4xl">🏭</div>
              <h4 className="mt-4 text-lg font-bold text-slate-800">
                No facility registered yet
              </h4>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                Start by registering your cold storage facility. You can add
                chambers after creating the facility.
              </p>
              <Link
                href="/storage/facilities"
                className="mt-5 inline-block rounded-lg bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800"
              >
                Register Your First Facility
              </Link>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {(facilities || []).map((facility) => {
                const facilityChambers = chambers.filter(
                  (chamber) => chamber.facility_id === facility.id,
                );
                const capacity = facilityChambers.reduce(
                  (sum, chamber) => sum + Number(chamber.capacity_tonnes || 0),
                  0,
                );
                return (
                  <div
                    key={facility.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-lg font-bold text-slate-800">
                          {facility.facility_name}
                        </h4>
                        <p className="mt-1 text-sm text-slate-500">
                          {facility.municipality}, {facility.district}
                        </p>
                      </div>
                      <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                        Registered
                      </span>
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5">
                      <div>
                        <p className="text-xs text-slate-500">Chambers</p>
                        <p className="mt-1 text-xl font-bold text-slate-800">
                          {facilityChambers.length}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Total Capacity</p>
                        <p className="mt-1 text-xl font-bold text-slate-800">
                          {capacity.toLocaleString("en-IN")} MT
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="mt-10">
          <div className="mb-5">
            <h3 className="text-xl font-bold text-slate-800">
              Storage Management Modules
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Select a module to open its management screen.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {modules.map((module) => (
              <Link
                key={module.href}
                href={module.href}
                className={`group rounded-xl border bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md ${module.href === "/storage/staff" ? "border-emerald-300 ring-1 ring-emerald-100 hover:border-emerald-500" : "border-slate-200 hover:border-green-400"}`}
              >
                <span className="text-3xl">{module.icon}</span>
                <h4 className="mt-3 font-bold text-slate-800 group-hover:text-green-700">
                  {module.title}
                </h4>
                <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">
                  {module.description}
                </p>
                <p className="mt-4 text-sm font-semibold text-green-700">
                  {module.action} →
                </p>
              </Link>
            ))}
          </div>
        </section>

        {chamberCount > 0 && (
          <section className="mt-9 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800">
              Chamber Summary
            </h3>
            <div className="mt-4 divide-y divide-slate-100">
              {chambers.map((chamber) => (
                <div
                  key={chamber.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div>
                    <p className="font-semibold text-slate-800">
                      {chamber.chamber_name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {chamber.status}
                    </p>
                  </div>
                  <p className="font-semibold text-green-800">
                    {Number(chamber.capacity_tonnes).toLocaleString("en-IN")} MT
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
        <footer className="mt-10 border-t border-slate-200 py-6 text-center text-xs text-slate-400">
          Terai Agri-Supply & Cold Storage Marketplace
        </footer>
      </div>
    </main>
  );
}

export default function StorageDashboard() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-100 p-8">
          <div className="mx-auto max-w-7xl rounded-xl bg-white p-6 text-slate-600 shadow-sm">
            Loading storage dashboard...
          </div>
        </main>
      }
    >
      <StorageDashboardContent />
    </Suspense>
  );
}
