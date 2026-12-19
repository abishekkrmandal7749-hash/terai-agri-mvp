import Link from "next/link";
import { Suspense } from "react";
import DashboardHeader from "@/components/DashboardHeader";
import StockOutward from "@/components/storage/StockOutward";
import { requireStorageAccess } from "@/lib/storage/access";

async function StockOutwardPageContent() {
  const access = await requireStorageAccess();
  const backHref = access.role === "storage_staff" ? "/storage/staff-dashboard" : "/storage/setup";
  const dashboardLabel = access.role === "storage_staff" ? "Back to Staff Dashboard" : "Back to Storage Dashboard";

  return (
    <main className="min-h-screen bg-gray-50">
      <DashboardHeader title="Stock Outward & Dispatch" subtitle="Record outgoing stock and manage dispatch transactions" />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={backHref} className="text-sm font-medium text-green-700 hover:text-green-900">
            ← {dashboardLabel}
          </Link>
          <p className="text-xs text-gray-500">Logged in as: {access.fullName}</p>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Stock Outward Management</h1>
          <p className="mt-2 text-sm text-gray-600">Dispatch produce from your cold storage facility.</p>
        </div>
        <StockOutward />
      </div>
    </main>
  );
}

export default function StockOutwardPage() {
  return <Suspense fallback={<div className="p-8 text-center text-sm text-gray-500">Loading storage module...</div>}><StockOutwardPageContent /></Suspense>;
}
