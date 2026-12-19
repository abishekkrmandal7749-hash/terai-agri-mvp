import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardHeader from "@/components/DashboardHeader";
import BuyerMarketplace from "@/components/market/BuyerMarketplace";

export const instant = false;

export default async function MarketPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "buyer") {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <DashboardHeader
        title="Agricultural Marketplace"
        subtitle="Discover produce and order directly from storage operators"
      />

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Buyer Marketplace
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Browse available produce, compare prices and place orders.
          </p>
        </div>

        <BuyerMarketplace />
      </div>
    </main>
  );
}
