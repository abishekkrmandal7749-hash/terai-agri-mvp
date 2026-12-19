import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StaffSignOut from "@/components/storage/StaffSignOut";

const staffModules = [
  {
    title: "Farmer Management",
    description: "View and manage farmer records.",
    href: "/storage/farmers",
    icon: "👨‍🌾",
  },
  {
    title: "Stock Inward",
    description: "Register produce received at your facility.",
    href: "/storage/inward",
    icon: "📥",
  },
  {
    title: "Digital Receipts",
    description: "View and generate storage receipts.",
    href: "/storage/receipts",
    icon: "🧾",
  },
  {
    title: "Inventory",
    description: "View stored stock and available quantities.",
    href: "/storage/inventory",
    icon: "📦",
  },
  {
    title: "Marketplace Listings",
    description: "Manage produce listings for your facility.",
    href: "/storage/listings",
    icon: "🛒",
  },
  {
    title: "Buyer Orders",
    description: "Review and respond to buyer orders.",
    href: "/storage/orders",
    icon: "📋",
  },
  {
    title: "Stock Dispatch",
    description: "Manage outgoing stock and dispatch records.",
    href: "/storage/outward",
    icon: "🚚",
  },
];

async function StaffDashboardContent() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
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
    profile.role !== "storage_staff" ||
    profile.approval_status !== "approved"
  ) {
    redirect("/login");
  }

  const { data: facilities, error: facilityError } = await supabase
    .from("storage_facilities")
    .select("id, facility_name, district, municipality")
    .order("facility_name", { ascending: true });

  if (facilityError) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          Unable to load your assigned facility: {facilityError.message}
        </div>
      </main>
    );
  }

  if (!facilities || facilities.length === 0) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-2xl font-bold text-slate-900">Staff Dashboard</h1>
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
          No active facility assignment was found for your account. Please
          contact your storage facility owner.
        </div>
      </main>
    );
  }

  const facility = facilities[0];

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5">
          <div>
            <p className="text-sm font-medium text-green-700">
              Terai Agri-Supply
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Staff Dashboard
            </h1>
          </div>

          <StaffSignOut />
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <section className="rounded-2xl bg-green-800 p-6 text-white shadow-sm">
          <p className="text-sm text-green-100">Welcome</p>
          <h2 className="mt-1 text-2xl font-bold">
            {profile.full_name || "Storage Staff"}
          </h2>
          <p className="mt-2 text-sm text-green-100">
            You are signed in as a storage facility staff member.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Your assigned facility
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">
                {facility.facility_name}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {[facility.municipality, facility.district]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>

            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
              Assigned facility
            </span>
          </div>
        </section>

        <section>
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Facility Operations
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Select the operation you want to manage.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {staffModules.map((module) => (
              <Link
                key={module.href}
                href={module.href}
                className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-green-300 hover:shadow-md"
              >
                <span className="text-3xl">{module.icon}</span>
                <h3 className="mt-4 font-semibold text-slate-900 group-hover:text-green-800">
                  {module.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {module.description}
                </p>
                <p className="mt-4 text-sm font-semibold text-green-700">
                  Open module →
                </p>
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">
          <h3 className="font-semibold text-blue-900">
            Your access permissions
          </h3>
          <p className="mt-2 text-sm leading-6 text-blue-800">
            Your account is assigned to this facility. You cannot register new
            facilities, invite other staff, or change facility ownership. Your
            access to stock, listings, orders, and dispatch is limited by your
            facility assignment.
          </p>
        </section>
      </div>
    </main>
  );
}

export default function StaffDashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="p-8 text-center text-slate-600">
          Loading staff dashboard...
        </main>
      }
    >
      <StaffDashboardContent />
    </Suspense>
  );
}
