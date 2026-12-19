import Link from "next/link";
import { Suspense } from "react";
import DashboardHeader from "@/components/DashboardHeader";
import MarketplaceListings from "@/components/storage/MarketplaceListings";
import { requireStorageAccess } from "@/lib/storage/access";

async function MarketplaceListingsPageContent() {
  const access = await requireStorageAccess();
  const backHref = access.role === "storage_staff" ? "/storage/staff-dashboard" : "/storage/setup";
  const dashboardLabel = access.role === "storage_staff" ? "Back to Staff Dashboard" : "Back to Storage Dashboard";

  return (
    <main className="min-h-screen bg-gray-50">
      <DashboardHeader title="Marketplace Listings" subtitle="Publish your available agricultural stock for buyers" />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={backHref} className="text-sm font-medium text-green-700 hover:text-green-900">
            ← {dashboardLabel}
          </Link>
          <p className="text-xs text-gray-500">Logged in as: {access.fullName}</p>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Marketplace Listings</h1>
          <p className="mt-2 text-sm text-gray-600">Set prices and publish available stock for potential buyers.</p>
        </div>
        <MarketplaceListings />
      </div>
    </main>
  );
}

export default function MarketplaceListingsPage() {
  return <Suspense fallback={<div className="p-8 text-center text-sm text-gray-500">Loading storage module...</div>}><MarketplaceListingsPageContent /></Suspense>;
}
