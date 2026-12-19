"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Order = {
  id: string;
  stock_lot_id: string;
  buyer_name: string;
  buyer_phone: string;
  delivery_address: string;
  quantity_kg: number;
  price_per_kg: number;
  total_amount: number;
  notes: string | null;
  status: "pending" | "accepted" | "rejected" | "fulfilled";
  created_at: string;
};

type StockInfo = {
  id: string;
  commodity: string;
  receipt_number: string;
};

export default function OrderManagement() {
  const supabase = useMemo(() => createClient(), []);

  const [orders, setOrders] = useState<Order[]>([]);
  const [stockInfo, setStockInfo] = useState<Record<string, StockInfo>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadOrders = useCallback(async () => {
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

      const { data, error: orderError } = await supabase
        .from("marketplace_orders")
        .select(
          "id, stock_lot_id, buyer_name, buyer_phone, delivery_address, quantity_kg, price_per_kg, total_amount, notes, status, created_at",
        )
        .eq("seller_id", ownerId)
        .order("created_at", { ascending: false });

      if (orderError) throw orderError;

      const orderRows = (data || []) as Order[];
      setOrders(orderRows);

      const stockIds = [
        ...new Set(orderRows.map((order) => order.stock_lot_id)),
      ];

      if (stockIds.length > 0) {
        const { data: stockRows, error: stockError } = await supabase
          .from("stock_lots")
          .select("id, commodity, receipt_number")
          .in("id", stockIds);

        if (stockError) throw stockError;

        const mapped: Record<string, StockInfo> = {};
        (stockRows || []).forEach((stock) => {
          mapped[stock.id] = stock as StockInfo;
        });
        setStockInfo(mapped);
      } else {
        setStockInfo({});
      }
    } catch (err: any) {
      console.error("ORDER MANAGEMENT ERROR:", err);
      setError(err?.message || "Unable to load incoming orders.");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function respond(
    order: Order,
    decision: "accepted" | "rejected" | "fulfilled",
  ) {
    const confirmation =
      decision === "rejected"
        ? "Reject this order? Its reserved stock quantity will be returned to inventory."
        : decision === "fulfilled"
          ? "Mark this order as fulfilled?"
          : "Accept this buyer's order?";

    if (!window.confirm(confirmation)) return;

    setBusyId(order.id);
    setError("");
    setSuccess("");

    try {
      const { error: responseError } = await supabase.rpc(
        "respond_to_marketplace_order",
        {
          p_order_id: order.id,
          p_decision: decision,
        },
      );

      if (responseError) throw responseError;

      setSuccess(`Order successfully marked as ${decision}.`);
      await loadOrders();
    } catch (err: any) {
      console.error("ORDER RESPONSE ERROR:", err);
      setError(err?.message || "Unable to update this order.");
    } finally {
      setBusyId("");
    }
  }

  const pendingCount = orders.filter(
    (order) => order.status === "pending",
  ).length;

  const acceptedCount = orders.filter(
    (order) => order.status === "accepted",
  ).length;

  if (loading) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center text-gray-600">
        Loading incoming orders...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Total orders</p>
          <p className="mt-2 text-3xl font-bold">{orders.length}</p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Pending orders</p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Accepted orders</p>
          <p className="mt-2 text-3xl font-bold text-green-700">
            {acceptedCount}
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
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Incoming marketplace orders
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Review buyer details and update each order.
            </p>
          </div>

          <button
            type="button"
            onClick={loadOrders}
            className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50"
          >
            Refresh orders
          </button>
        </div>

        {orders.length === 0 ? (
          <p className="rounded-lg bg-gray-50 p-5 text-sm text-gray-600">
            No marketplace orders have been received yet.
          </p>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const stock = stockInfo[order.stock_lot_id];

              return (
                <article key={order.id} className="rounded-xl border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-gray-900">
                        {stock?.commodity || "Agricultural produce"}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        Receipt: {stock?.receipt_number || "Stock record"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Order ID: {order.id}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                        order.status === "pending"
                          ? "bg-amber-100 text-amber-800"
                          : order.status === "accepted"
                            ? "bg-green-100 text-green-800"
                            : order.status === "rejected"
                              ? "bg-red-100 text-red-800"
                              : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <p className="text-gray-500">Buyer</p>
                      <p className="font-semibold">{order.buyer_name}</p>
                      <p>{order.buyer_phone}</p>
                    </div>

                    <div>
                      <p className="text-gray-500">Order quantity</p>
                      <p className="font-semibold">{order.quantity_kg} kg</p>
                      <p>Rs. {order.price_per_kg}/kg</p>
                    </div>

                    <div>
                      <p className="text-gray-500">Order total</p>
                      <p className="text-lg font-bold">
                        Rs. {Number(order.total_amount).toLocaleString()}
                      </p>
                    </div>

                    <div className="sm:col-span-2 lg:col-span-3">
                      <p className="text-gray-500">Delivery address</p>
                      <p>{order.delivery_address}</p>
                    </div>

                    {order.notes && (
                      <div className="sm:col-span-2 lg:col-span-3">
                        <p className="text-gray-500">Buyer notes</p>
                        <p>{order.notes}</p>
                      </div>
                    )}

                    <div>
                      <p className="text-gray-500">Order date</p>
                      <p>{new Date(order.created_at).toLocaleString()}</p>
                    </div>
                  </div>

                  {order.status === "pending" && (
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => respond(order, "accepted")}
                        className="rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
                      >
                        {busyId === order.id ? "Processing..." : "Accept order"}
                      </button>

                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => respond(order, "rejected")}
                        className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        Reject order
                      </button>
                    </div>
                  )}

                  {order.status === "accepted" && (
                    <div className="mt-5">
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => respond(order, "fulfilled")}
                        className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                      >
                        {busyId === order.id
                          ? "Processing..."
                          : "Mark as fulfilled"}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
