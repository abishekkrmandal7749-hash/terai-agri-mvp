"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Listing = {
  listing_id: string;
  stock_lot_id: string;
  seller_id: string;
  seller_name: string;
  commodity: string;
  variety: string | null;
  grade: string | null;
  available_kg: number;
  price_per_kg: number;
  minimum_order_kg: number;
  description: string | null;
  receipt_number: string;
  facility_name: string;
  district: string;
  municipality: string;
};

type Order = {
  id: string;
  buyer_name: string;
  quantity_kg: number;
  price_per_kg: number;
  total_amount: number;
  status: string;
  created_at: string;
  delivery_address: string;
};

type Tab = "browse" | "orders";

export default function BuyerMarketplace() {
  const supabase = useMemo(() => createClient(), []);

  const [listings, setListings] = useState<Listing[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selected, setSelected] = useState<Listing | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("browse");
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [listingResult, orderResult] = await Promise.all([
        supabase.rpc("browse_marketplace_listings"),
        supabase
          .from("marketplace_orders")
          .select(
            "id, buyer_name, quantity_kg, price_per_kg, total_amount, status, created_at, delivery_address",
          )
          .order("created_at", { ascending: false }),
      ]);

      if (listingResult.error) throw listingResult.error;
      if (orderResult.error) throw orderResult.error;

      setListings((listingResult.data || []) as Listing[]);
      setOrders((orderResult.data || []) as Order[]);
    } catch (err: any) {
      console.error("BUYER MARKETPLACE ERROR:", err);
      setError(err?.message || "Unable to load marketplace.");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredListings = listings.filter((listing) => {
    const term = search.toLowerCase().trim();

    if (!term) return true;

    return [
      listing.commodity,
      listing.variety,
      listing.grade,
      listing.district,
      listing.municipality,
      listing.facility_name,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term));
  });

  const parsedQuantity = Number(quantity);

  const estimatedTotal =
    selected && parsedQuantity > 0
      ? parsedQuantity * Number(selected.price_per_kg)
      : 0;

  async function placeOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selected) return;

    if (
      !Number.isFinite(parsedQuantity) ||
      parsedQuantity < Number(selected.minimum_order_kg)
    ) {
      setError(
        `Minimum order for this listing is ${selected.minimum_order_kg} kg.`,
      );
      return;
    }

    if (parsedQuantity > Number(selected.available_kg)) {
      setError(`Only ${selected.available_kg} kg is currently available.`);
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { data, error: orderError } = await supabase.rpc(
        "place_marketplace_order",
        {
          p_listing_id: selected.listing_id,
          p_quantity_kg: parsedQuantity,
          p_buyer_name: buyerName,
          p_buyer_phone: buyerPhone,
          p_delivery_address: deliveryAddress,
          p_notes: notes || null,
        },
      );

      if (orderError) throw orderError;

      const createdOrder = Array.isArray(data) ? data[0] : data;

      setSuccess(
        `Order placed successfully. Order ID: ${
          createdOrder?.order_id || "Created"
        }. The storage operator must now review your order.`,
      );

      setSelected(null);
      setQuantity("");
      setNotes("");

      await loadData();
      setActiveTab("orders");
    } catch (err: any) {
      console.error("PLACE ORDER ERROR:", err);
      setError(err?.message || "Unable to place your order.");
    } finally {
      setSaving(false);
    }
  }

  function statusStyle(status: string) {
    switch (status.toLowerCase()) {
      case "accepted":
        return "bg-green-100 text-green-800";
      case "fulfilled":
        return "bg-blue-100 text-blue-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      case "pending":
      default:
        return "bg-yellow-100 text-yellow-800";
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center text-gray-600">
        Loading marketplace...
      </div>
    );
  }

  return (
    <div className="space-y-6">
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

      {/* Buyer navigation */}
      <div className="flex flex-wrap gap-3 border-b pb-4">
        <button
          type="button"
          onClick={() => {
            setActiveTab("browse");
            setSelected(null);
            setError("");
          }}
          className={`rounded-lg px-5 py-3 text-sm font-semibold ${
            activeTab === "browse"
              ? "bg-green-700 text-white"
              : "border bg-white text-gray-700 hover:bg-gray-50"
          }`}
        >
          Browse Produce
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("orders");
            setSelected(null);
            setError("");
          }}
          className={`rounded-lg px-5 py-3 text-sm font-semibold ${
            activeTab === "orders"
              ? "bg-green-700 text-white"
              : "border bg-white text-gray-700 hover:bg-gray-50"
          }`}
        >
          My Orders ({orders.length})
        </button>

        <button
          type="button"
          onClick={loadData}
          className="ml-auto rounded-lg border bg-white px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Refresh
        </button>
      </div>

      {/* Browse Produce */}
      {activeTab === "browse" && (
        <>
          <section className="rounded-xl border bg-white p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Available agricultural produce
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Browse produce published by storage operators.
                </p>
              </div>

              <div className="w-full sm:max-w-sm">
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Search produce or location
                </label>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="e.g. rice, wheat, Dhanusha"
                  className="w-full rounded-lg border px-3 py-2"
                />
              </div>
            </div>

            {filteredListings.length === 0 ? (
              <p className="mt-5 rounded-lg bg-gray-50 p-5 text-sm text-gray-600">
                No active listings found. Please check again later.
              </p>
            ) : (
              <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredListings.map((listing) => (
                  <article
                    key={listing.listing_id}
                    className="flex flex-col rounded-xl border p-4"
                  >
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-bold text-gray-900">
                          {listing.commodity}
                        </h3>
                        <span className="rounded-full bg-green-50 px-2 py-1 text-xs text-green-700">
                          Available
                        </span>
                      </div>

                      <p className="mt-1 text-sm text-gray-500">
                        {[listing.variety, listing.grade]
                          .filter(Boolean)
                          .join(" · ") || "Grade not specified"}
                      </p>

                      <div className="mt-4 rounded-lg bg-green-50 p-3">
                        <p className="text-xs text-gray-600">Selling price</p>
                        <p className="text-2xl font-bold text-green-800">
                          Rs. {Number(listing.price_per_kg).toLocaleString()}
                          <span className="text-sm font-normal"> / kg</span>
                        </p>
                      </div>

                      <div className="mt-4 space-y-2 text-sm">
                        <p>
                          <span className="text-gray-500">Available:</span>{" "}
                          <strong>
                            {Number(listing.available_kg).toLocaleString()} kg
                          </strong>
                        </p>
                        <p>
                          <span className="text-gray-500">Minimum order:</span>{" "}
                          <strong>{listing.minimum_order_kg} kg</strong>
                        </p>
                        <p>
                          <span className="text-gray-500">
                            Storage facility:
                          </span>{" "}
                          {listing.facility_name}
                        </p>
                        <p>
                          <span className="text-gray-500">Location:</span>{" "}
                          {[listing.municipality, listing.district]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                        <p>
                          <span className="text-gray-500">Seller:</span>{" "}
                          {listing.seller_name}
                        </p>
                      </div>

                      {listing.description && (
                        <p className="mt-3 text-sm text-gray-600">
                          {listing.description}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelected(listing);
                        setQuantity(String(listing.minimum_order_kg));
                        setError("");
                        setSuccess("");
                      }}
                      className="mt-5 w-full rounded-lg bg-green-700 px-4 py-3 font-medium text-white hover:bg-green-800"
                    >
                      Place order
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Order form */}
          {selected && (
            <section className="rounded-xl border border-green-200 bg-white p-5">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    Place your order
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    {selected.commodity} · Rs. {selected.price_per_kg}/kg
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg border px-3 py-1 text-sm hover:bg-gray-50"
                >
                  Close
                </button>
              </div>

              <form onSubmit={placeOrder} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-sm font-medium">
                      Your full name *
                    </span>
                    <input
                      required
                      value={buyerName}
                      onChange={(event) => setBuyerName(event.target.value)}
                      className="w-full rounded-lg border px-3 py-2"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-sm font-medium">
                      Phone number *
                    </span>
                    <input
                      required
                      type="tel"
                      value={buyerPhone}
                      onChange={(event) => setBuyerPhone(event.target.value)}
                      className="w-full rounded-lg border px-3 py-2"
                    />
                  </label>

                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-sm font-medium">
                      Delivery address *
                    </span>
                    <textarea
                      required
                      rows={2}
                      value={deliveryAddress}
                      onChange={(event) =>
                        setDeliveryAddress(event.target.value)
                      }
                      className="w-full rounded-lg border px-3 py-2"
                    />
                  </label>

                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-sm font-medium">
                      Order quantity (kg) *
                    </span>
                    <input
                      required
                      type="number"
                      min={selected.minimum_order_kg}
                      max={selected.available_kg}
                      step="0.01"
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                      className="w-full rounded-lg border px-3 py-2"
                    />
                    <span className="mt-1 block text-xs text-gray-500">
                      Minimum: {selected.minimum_order_kg} kg. Available:{" "}
                      {selected.available_kg} kg.
                    </span>
                  </label>

                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-sm font-medium">
                      Additional notes (optional)
                    </span>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      className="w-full rounded-lg border px-3 py-2"
                    />
                  </label>
                </div>

                <div className="rounded-lg bg-gray-50 p-4">
                  <p className="text-sm text-gray-500">Estimated order total</p>
                  <p className="mt-1 text-2xl font-bold text-gray-900">
                    Rs. {estimatedTotal.toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Delivery charges, if any, are not included.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-green-700 px-5 py-3 font-medium text-white hover:bg-green-800 disabled:opacity-60"
                >
                  {saving ? "Submitting order..." : "Confirm and place order"}
                </button>
              </form>
            </section>
          )}
        </>
      )}

      {/* My Orders */}
      {activeTab === "orders" && (
        <section className="rounded-xl border bg-white p-5">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-gray-900">My orders</h2>
            <p className="mt-1 text-sm text-gray-500">
              Track orders you have placed and check their latest status.
            </p>
          </div>

          {orders.length === 0 ? (
            <div className="rounded-lg bg-gray-50 p-6 text-center">
              <p className="font-medium text-gray-700">
                You have not placed any orders yet.
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Browse available produce to place your first order.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("browse")}
                className="mt-4 rounded-lg bg-green-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-800"
              >
                Browse Produce
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <article key={order.id} className="rounded-xl border p-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-xs text-gray-500">Order ID</p>
                      <p className="break-all font-semibold text-gray-900">
                        {order.id}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Placed on{" "}
                        {new Date(order.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    <span
                      className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(
                        order.status,
                      )}`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 border-t pt-4 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-gray-500">Quantity</p>
                      <p className="font-semibold">
                        {Number(order.quantity_kg).toLocaleString()} kg
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Price per kg</p>
                      <p className="font-semibold">
                        Rs. {Number(order.price_per_kg).toLocaleString()}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Total amount</p>
                      <p className="font-semibold text-green-800">
                        Rs. {Number(order.total_amount).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedOrder(
                        expandedOrder === order.id ? null : order.id,
                      )
                    }
                    className="mt-4 rounded-lg border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    {expandedOrder === order.id
                      ? "Hide Details"
                      : "View Details"}
                  </button>

                  {expandedOrder === order.id && (
                    <div className="mt-4 space-y-3 rounded-lg bg-gray-50 p-4 text-sm">
                      <div>
                        <p className="text-xs text-gray-500">Buyer name</p>
                        <p className="font-medium">{order.buyer_name}</p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">
                          Delivery address
                        </p>
                        <p className="font-medium">{order.delivery_address}</p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Order status</p>
                        <p className="font-medium capitalize">{order.status}</p>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
