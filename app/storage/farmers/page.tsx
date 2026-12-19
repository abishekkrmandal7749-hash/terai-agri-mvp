import Link from "next/link";
import { Suspense } from "react";
import DashboardHeader from "@/components/DashboardHeader";
import FarmerManager from "@/components/storage/FarmerManager";
import { requireStorageAccess } from "@/lib/storage/access";

async function FarmersPageContent() {
  const access = await requireStorageAccess();
  const backHref = access.role === "storage_staff" ? "/storage/staff-dashboard" : "/storage/setup";
  const dashboardLabel = access.role === "storage_staff" ? "Back to Staff Dashboard" : "Back to Storage Dashboard";

  return (
    <main className="min-h-screen bg-gray-50">
      <DashboardHeader title="Storage Operator" subtitle="Farmer Management" />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={backHref} className="text-sm font-medium text-green-700 hover:text-green-900">
            ← {dashboardLabel}
          </Link>
          <p className="text-xs text-gray-500">Logged in as: {access.fullName}</p>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Farmer Management</h1>
          <p className="mt-2 text-sm text-gray-600">Register farmers who deposit agricultural produce at your storage facility. Maintain their contact details and registration status in one place.</p>
        </div>
        <FarmerManager userId={access.ownerId} />
      </div>
    </main>
  );
}

export default function FarmersPage() {
  return <Suspense fallback={<div className="p-8 text-center text-sm text-gray-500">Loading storage module...</div>}><FarmersPageContent /></Suspense>;
}
