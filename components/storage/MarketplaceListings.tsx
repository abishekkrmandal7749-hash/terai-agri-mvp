"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type StockLot = {
  id: string;
  receipt_number: string;
  commodity: string;
  variety: string | null;
  grade: string | null;
  quantity_available_kg: number;
  status: string;
};

type Listing = {
  id: string;
  stock_lot_id: string;
  price_per_kg: number;
  minimum_order_kg: number;
  listing_status: "active" | "paused";
  description: string | null;
};

export default function MarketplaceListings() {
  const supabase = useMemo(() => createClient(), []);

  const [lots, setLots] = useState<StockLot[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [userId, setUserId] = useState("");
  const [selectedLot, setSelectedLot] = useState<StockLot | null>(null);

  const [price, setPrice] = useState("");
  const [minimumOrder, setMinimumOrder] = useState("1");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please log in again.");

      const { data: ownerId, error: ownerError } = await supabase.rpc("current_storage_owner_id");
      if (ownerError) throw ownerError;
      if (!ownerId) throw new Error("Your storage staff assignment is inactive or unavailable.");
      setUserId(ownerId);

      const [lotsResult, listingsResult] = await Promise.all([
        supabase
          .from("stock_lots")
          .select(
            "id, receipt_number, commodity, variety, grade, quantity_available_kg, status",
          )
          .eq("owner_id", ownerId)
          .order("created_at", { ascending: false }),

        supabase
          .from("marketplace_listings")
          .select(
            "id, stock_lot_id, price_per_kg, minimum_order_kg, listing_status, description",
          )
          .eq("owner_id", ownerId),
      ]);

      if (lotsResult.error) throw lotsResult.error;
      if (listingsResult.error) throw listingsResult.error;

      setLots((lotsResult.data || []) as StockLot[]);
      setListings((listingsResult.data || []) as Listing[]);
    } catch (err: any) {
      console.error("MARKETPLACE LISTINGS ERROR:", err);
      setError(err?.message || "Unable to load marketplace listings.");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openEditor(lot: StockLot) {
    const existing = listings.find(
      (listing) => listing.stock_lot_id === lot.id,
    );

    setSelectedLot(lot);
    setPrice(existing ? String(existing.price_per_kg) : "");
    setMinimumOrder(existing ? String(existing.minimum_order_kg) : "1");
    setDescription(existing?.description || "");
    setError("");
    setSuccess("");
  }

  async function saveListing(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedLot || !userId) return;

    const parsedPrice = Number(price);
    const parsedMinimum = Number(minimumOrder);

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Enter a valid selling price per kg.");
      return;
    }

    if (!Number.isFinite(parsedMinimum) || parsedMinimum <= 0) {
      setError("Enter a valid minimum order quantity.");
      return;
    }

    if (parsedMinimum > Number(selectedLot.quantity_available_kg)) {
      setError("Minimum order cannot exceed available stock.");
      return;
    }

    if (
      selectedLot.status !== "stored" ||
      Number(selectedLot.quantity_available_kg) <= 0
    ) {
      setError("This stock lot has no available quantity to list.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const existing = listings.find(
        (listing) => listing.stock_lot_id === selectedLot.id,
      );

      const values = {
        owner_id: userId,
        stock_lot_id: selectedLot.id,
        price_per_kg: parsedPrice,
        minimum_order_kg: parsedMinimum,
        description: description.trim() || null,
      };

      if (existing) {
        const { error: updateError } = await supabase
          .from("marketplace_listings")
          .update(values)
          .eq("id", existing.id)
          .eq("owner_id", userId);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("marketplace_listings")
          .insert({
            ...values,
            listing_status: "active",
          });

        if (insertError) throw insertError;
      }

      setSuccess(
        existing
          ? "Marketplace listing updated successfully."
          : "Stock published to the marketplace successfully.",
      );

      setSelectedLot(null);
      await loadData();
    } catch (err: any) {
      console.error("SAVE LISTING ERROR:", err);
      setError(err?.message || "Unable to save this listing.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleListing(listing: Listing) {
    const newStatus = listing.listing_status === "active" ? "paused" : "active";

    setError("");
    setSuccess("");

    try {
      const { error: updateError } = await supabase
        .from("marketplace_listings")
        .update({ listing_status: newStatus })
        .eq("id", listing.id)
        .eq("owner_id", userId);

      if (updateError) throw updateError;

      setSuccess(
        newStatus === "active" ? "Listing published." : "Listing paused.",
      );

      await loadData();
    } catch (err: any) {
      console.error("TOGGLE LISTING ERROR:", err);
      setError(err?.message || "Unable to change listing status.");
    }
  }

  const availableLots = lots.filter(
    (lot) => lot.status === "stored" && Number(lot.quantity_available_kg) > 0,
  );

  const activeCount = listings.filter(
    (listing) => listing.listing_status === "active",
  ).length;

  if (loading) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center text-gray-600">
        Loading marketplace listings...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Available stock lots</p>
          <p className="mt-2 text-3xl font-bold">{availableLots.length}</p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Total listings</p>
          <p className="mt-2 text-3xl font-bold">{listings.length}</p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Active listings</p>
          <p className="mt-2 text-3xl font-bold text-green-700">
            {activeCount}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      <section className="rounded-xl border bg-white p-5">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-gray-900">Available stock</h2>
          <p className="mt-1 text-sm text-gray-500">
            Select a stock lot to publish it for buyers.
          </p>
        </div>

        {availableLots.length === 0 ? (
          <p className="rounded-lg bg-gray-50 p-5 text-sm text-gray-600">
            No available stock found. Add stock through Stock Inward before
            creating a marketplace listing.
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {availableLots.map((lot) => {
              const listing = listings.find(
                (item) => item.stock_lot_id === lot.id,
              );

              return (
                <div key={lot.id} className="rounded-xl border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {lot.commodity}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        Receipt: {lot.receipt_number}
                      </p>
                    </div>

                    {listing ? (
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          listing.listing_status === "active"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {listing.listing_status === "active"
                          ? "Published"
                          : "Paused"}
                      </span>
                    ) : (
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">
                        Not listed
                      </span>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-gray-500">Available quantity</p>
                      <p className="font-semibold">
                        {Number(lot.quantity_available_kg).toLocaleString()} kg
                      </p>
                    </div>

                    <div>
                      <p className="text-gray-500">Grade / Variety</p>
                      <p className="font-semibold">
                        {[lot.grade, lot.variety].filter(Boolean).join(" / ") ||
                          "Not specified"}
                      </p>
                    </div>
                  </div>

                  {listing && (
                    <p className="mt-3 text-sm text-gray-700">
                      Selling price: Rs.{" "}
                      {Number(listing.price_per_kg).toLocaleString()} / kg
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEditor(lot)}
                      className="rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800"
                    >
                      {listing ? "Edit listing" : "Create listing"}
                    </button>

                    {listing && (
                      <button
                        type="button"
                        onClick={() => toggleListing(listing)}
                        className="rounded-lg border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        {listing.listing_status === "active"
                          ? "Pause listing"
                          : "Publish again"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {selectedLot && (
        <section className="rounded-xl border border-green-200 bg-white p-5">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {listings.some((item) => item.stock_lot_id === selectedLot.id)
                  ? "Edit marketplace listing"
                  : "Create marketplace listing"}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {selectedLot.commodity} · {selectedLot.receipt_number}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedLot(null)}
              className="rounded-lg border px-3 py-1 text-sm hover:bg-gray-50"
            >
              Close
            </button>
          </div>

          <form onSubmit={saveListing} className="space-y-4">
            <div className="rounded-lg bg-gray-50 p-3 text-sm">
              Available stock:{" "}
              <strong>
                {Number(selectedLot.quantity_available_kg).toLocaleString()} kg
              </strong>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">
                  Selling price (Rs. per kg) *
                </span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="Example: 85"
                  className="w-full rounded-lg border px-3 py-2 outline-none focus:border-green-600"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">
                  Minimum order (kg) *
                </span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={minimumOrder}
                  onChange={(event) => setMinimumOrder(event.target.value)}
                  className="w-full rounded-lg border px-3 py-2 outline-none focus:border-green-600"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">
                Description (optional)
              </span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={3}
                placeholder="Describe quality, harvest details, or other information for buyers."
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-green-600"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-green-700 px-5 py-3 font-medium text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save marketplace listing"}
            </button>
          </form>
        </section>
      )}

      <section className="rounded-xl border bg-white p-5">
        <h2 className="mb-4 text-xl font-bold text-gray-900">
          All marketplace listings
        </h2>

        {listings.length === 0 ? (
          <p className="rounded-lg bg-gray-50 p-5 text-sm text-gray-600">
            You have not created any marketplace listings yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">Receipt</th>
                  <th className="p-3">Commodity</th>
                  <th className="p-3">Price / kg</th>
                  <th className="p-3">Minimum order</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {listings.map((listing) => {
                  const lot = lots.find(
                    (item) => item.id === listing.stock_lot_id,
                  );

                  return (
                    <tr key={listing.id} className="border-t">
                      <td className="p-3">
                        {lot?.receipt_number || "Stock lot"}
                      </td>
                      <td className="p-3">{lot?.commodity || "Unknown"}</td>
                      <td className="p-3">
                        Rs. {Number(listing.price_per_kg).toLocaleString()}
                      </td>
                      <td className="p-3">
                        {Number(listing.minimum_order_kg).toLocaleString()} kg
                      </td>
                      <td className="p-3">
                        {listing.listing_status === "active"
                          ? "Published"
                          : "Paused"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
