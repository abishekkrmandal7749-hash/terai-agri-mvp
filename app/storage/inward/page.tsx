import Link from "next/link";
import { Suspense } from "react";
import DashboardHeader from "@/components/DashboardHeader";
import StockInward from "@/components/storage/StockInward";
import { requireStorageAccess } from "@/lib/storage/access";

async function StockInwardPageContent() {
  const access = await requireStorageAccess();
  const backHref = access.role === "storage_staff" ? "/storage/staff-dashboard" : "/storage/setup";
  const dashboardLabel = access.role === "storage_staff" ? "Back to Staff Dashboard" : "Back to Storage Dashboard";

  return (
    <main className="min-h-screen bg-gray-50">
      <DashboardHeader title="Stock Inward" subtitle="Gate Entry and Produce Receiving Management" />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={backHref} className="text-sm font-medium text-green-700 hover:text-green-900">
            ← {dashboardLabel}
          </Link>
          <p className="text-xs text-gray-500">Logged in as: {access.fullName}</p>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Stock Inward Management</h1>
          <p className="mt-2 text-sm text-gray-600">Register incoming agricultural produce, calculate net weight and generate stock receipts.</p>
        </div>
        <StockInward />
      </div>
    </main>
  );
}

export default function StockInwardPage() {
  return <Suspense fallback={<div className="p-8 text-center text-sm text-gray-500">Loading storage module...</div>}><StockInwardPageContent /></Suspense>;
}
