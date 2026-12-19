"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { createClient } from "@/lib/supabase/client";

type Facility = {
  id: string;
  facility_name: string;
};

type Chamber = {
  id: string;
  facility_id: string;
  chamber_name: string;
};

type Farmer = {
  id: string;
  full_name: string;
};

type StockLot = {
  id: string;
  facility_id: string;
  chamber_id: string;
  farmer_id: string;
  receipt_number: string;
  commodity: string;
  variety: string | null;
  grade: string | null;
  quantity_available_kg: number;
  status: string;
  received_at: string;
};

type Dispatch = {
  id: string;
  stock_lot_id: string;
  facility_id: string;
  chamber_id: string;
  dispatch_number: string;
  receiver_name: string;
  receiver_phone: string;
  vehicle_number: string | null;
  quantity_kg: number;
  dispatch_notes: string | null;
  dispatched_at: string;
};

export default function StockOutward() {
  const supabase = useMemo(() => createClient(), []);

  const [userId, setUserId] = useState("");
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [chambers, setChambers] = useState<Chamber[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [stockLots, setStockLots] = useState<StockLot[]>([]);
  const [dispatches, setDispatches] = useState<Dispatch[]>([]);

  const [selectedLotId, setSelectedLotId] = useState("");
  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(
    async (currentUserId?: string) => {
      setLoading(true);
      setError("");

      try {
        let activeUserId = currentUserId;

        if (!activeUserId) {
          const { data: authData, error: authError } =
            await supabase.auth.getUser();

          if (authError) throw authError;
          if (!authData.user) throw new Error("Please log in again.");

          const { data: ownerId, error: ownerError } = await supabase.rpc("current_storage_owner_id");
          if (ownerError) throw ownerError;
          if (!ownerId) throw new Error("Your storage staff assignment is inactive or unavailable.");
          activeUserId = ownerId;
          setUserId(ownerId);
        }

        const [
          facilityResult,
          chamberResult,
          farmerResult,
          lotResult,
          dispatchResult,
        ] = await Promise.all([
          supabase
            .from("storage_facilities")
            .select("id, facility_name")
            .eq("owner_id", activeUserId)
            .order("created_at", { ascending: false }),

          supabase
            .from("storage_chambers")
            .select("id, facility_id, chamber_name"),

          supabase
            .from("storage_farmers")
            .select("id, full_name")
            .eq("owner_id", activeUserId)
            .order("created_at", { ascending: false }),

          supabase
            .from("stock_lots")
            .select(
              "id, facility_id, chamber_id, farmer_id, receipt_number, commodity, variety, grade, quantity_available_kg, status, received_at",
            )
            .eq("owner_id", activeUserId)
            .eq("status", "stored")
            .gt("quantity_available_kg", 0)
            .order("received_at", { ascending: false }),

          supabase
            .from("stock_dispatches")
            .select(
              "id, stock_lot_id, facility_id, chamber_id, dispatch_number, receiver_name, receiver_phone, vehicle_number, quantity_kg, dispatch_notes, dispatched_at",
            )
            .eq("owner_id", activeUserId)
            .order("dispatched_at", { ascending: false }),
        ]);

        const results = [
          facilityResult,
          chamberResult,
          farmerResult,
          lotResult,
          dispatchResult,
        ];

        const failedResult = results.find((result) => result.error);
        if (failedResult?.error) throw failedResult.error;

        setFacilities((facilityResult.data ?? []) as Facility[]);
        setChambers((chamberResult.data ?? []) as Chamber[]);
        setFarmers((farmerResult.data ?? []) as Farmer[]);
        setStockLots((lotResult.data ?? []) as StockLot[]);
        setDispatches((dispatchResult.data ?? []) as Dispatch[]);

        setSelectedLotId((current) => {
          if (
            current &&
            (lotResult.data ?? []).some((lot: any) => lot.id === current)
          ) {
            return current;
          }
          return lotResult.data?.[0]?.id ?? "";
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load dispatch information.",
        );
      } finally {
        setLoading(false);
      }
    },
    [supabase],
  );

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedLot = stockLots.find((lot) => lot.id === selectedLotId);

  const getFacilityName = (id: string) =>
    facilities.find((facility) => facility.id === id)?.facility_name ??
    "Facility";

  const getChamberName = (id: string) =>
    chambers.find((chamber) => chamber.id === id)?.chamber_name ?? "Chamber";

  const getFarmerName = (id: string) =>
    farmers.find((farmer) => farmer.id === id)?.full_name ?? "Farmer";

  async function handleDispatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!selectedLot) {
      setError("Please select an available stock receipt.");
      return;
    }

    const dispatchQuantity = Number(quantity);

    if (!Number.isFinite(dispatchQuantity) || dispatchQuantity <= 0) {
      setError("Enter a valid dispatch quantity greater than zero.");
      return;
    }

    if (dispatchQuantity > Number(selectedLot.quantity_available_kg)) {
      setError(
        `Only ${Number(selectedLot.quantity_available_kg).toLocaleString()} kg is available in this receipt.`,
      );
      return;
    }

    if (!receiverName.trim() || !receiverPhone.trim()) {
      setError("Receiver name and phone number are required.");
      return;
    }

    setSaving(true);

    try {
      const { data, error: dispatchError } = await supabase.rpc(
        "dispatch_stock",
        {
          p_stock_lot_id: selectedLot.id,
          p_quantity_kg: dispatchQuantity,
          p_receiver_name: receiverName.trim(),
          p_receiver_phone: receiverPhone.trim(),
          p_vehicle_number: vehicleNumber.trim() || null,
          p_dispatch_notes: notes.trim() || null,
        },
      );

      if (dispatchError) throw dispatchError;

      const result = Array.isArray(data) ? data[0] : data;

      if (!result?.dispatch_number) {
        throw new Error(
          "Dispatch was submitted, but no dispatch number was returned. Refresh the page to check the dispatch history.",
        );
      }

      setSuccess(
        `Dispatch ${result.dispatch_number} recorded successfully. Remaining stock: ${Number(result.remaining_quantity_kg).toLocaleString()} kg.`,
      );

      setReceiverName("");
      setReceiverPhone("");
      setVehicleNumber("");
      setQuantity("");
      setNotes("");

      await loadData(userId);
    } catch (err: any) {
      console.error("STOCK DISPATCH ERROR:", err);

      const message =
        err?.message ||
        err?.details ||
        err?.hint ||
        err?.error_description ||
        (typeof err === "string" ? err : null);

      setError(message || "Unknown dispatch error. Check the browser console.");
    } finally {
      setSaving(false);
    }
  }

  const totalAvailable = stockLots.reduce(
    (sum, lot) => sum + Number(lot.quantity_available_kg || 0),
    0,
  );

  const totalDispatched = dispatches.reduce(
    (sum, dispatch) => sum + Number(dispatch.quantity_kg || 0),
    0,
  );

  if (loading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-600">
        Loading stock and dispatch records...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Available stock</p>
          <p className="mt-2 text-2xl font-bold text-green-700">
            {totalAvailable.toLocaleString()} kg
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Dispatch records</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {dispatches.length}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total dispatched</p>
          <p className="mt-2 text-2xl font-bold text-orange-700">
            {totalDispatched.toLocaleString()} kg
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          {success}
        </div>
      )}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">
            Record Stock Outward
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Select a stored receipt and enter the quantity being dispatched.
          </p>
        </div>

        {stockLots.length === 0 ? (
          <div className="rounded-xl bg-amber-50 p-5 text-sm text-amber-800">
            No available stock receipts were found. Record stock inward first,
            or check whether your existing stock has already been fully
            dispatched.
          </div>
        ) : (
          <form onSubmit={handleDispatch} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Select stock receipt *
              </label>
              <select
                value={selectedLotId}
                onChange={(event) => setSelectedLotId(event.target.value)}
                required
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
              >
                {stockLots.map((lot) => (
                  <option key={lot.id} value={lot.id}>
                    {lot.receipt_number} — {lot.commodity} —{" "}
                    {Number(lot.quantity_available_kg).toLocaleString()} kg
                    available
                  </option>
                ))}
              </select>
            </div>

            {selectedLot && (
              <div className="grid gap-3 rounded-xl bg-green-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-gray-500">Commodity</p>
                  <p className="font-semibold text-gray-900">
                    {selectedLot.commodity}
                    {selectedLot.variety ? ` — ${selectedLot.variety}` : ""}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Receipt number</p>
                  <p className="font-semibold text-gray-900">
                    {selectedLot.receipt_number}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Facility / chamber</p>
                  <p className="font-semibold text-gray-900">
                    {getFacilityName(selectedLot.facility_id)} /{" "}
                    {getChamberName(selectedLot.chamber_id)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Farmer</p>
                  <p className="font-semibold text-gray-900">
                    {getFarmerName(selectedLot.farmer_id)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Available quantity</p>
                  <p className="text-lg font-bold text-green-800">
                    {Number(selectedLot.quantity_available_kg).toLocaleString()}{" "}
                    kg
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Grade</p>
                  <p className="font-semibold text-gray-900">
                    {selectedLot.grade || "Not specified"}
                  </p>
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Receiver / buyer name *
                </label>
                <input
                  value={receiverName}
                  onChange={(event) => setReceiverName(event.target.value)}
                  required
                  maxLength={150}
                  placeholder="Enter receiver's full name"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Receiver phone *
                </label>
                <input
                  type="tel"
                  value={receiverPhone}
                  onChange={(event) => setReceiverPhone(event.target.value)}
                  required
                  maxLength={30}
                  placeholder="Enter phone number"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Vehicle number
                </label>
                <input
                  value={vehicleNumber}
                  onChange={(event) => setVehicleNumber(event.target.value)}
                  maxLength={50}
                  placeholder="e.g. Province 2-01-001 Kha 1234"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Dispatch quantity (kg) *
                </label>
                <input
                  type="number"
                  min="0.01"
                  max={selectedLot?.quantity_available_kg ?? undefined}
                  step="0.01"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  required
                  placeholder="Enter quantity in kg"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                />
                {selectedLot && (
                  <p className="mt-1 text-xs text-gray-500">
                    Maximum available:{" "}
                    {Number(selectedLot.quantity_available_kg).toLocaleString()}{" "}
                    kg
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Dispatch notes
              </label>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="Optional remarks about this dispatch..."
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
              />
            </div>

            <button
              type="submit"
              disabled={saving || !selectedLot}
              className="w-full rounded-xl bg-green-700 px-5 py-3 font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {saving ? "Recording dispatch..." : "Record Dispatch"}
            </button>
          </form>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 p-5">
          <h2 className="text-xl font-bold text-gray-900">Dispatch History</h2>
          <p className="mt-1 text-sm text-gray-500">
            Previous stock outward transactions.
          </p>
        </div>

        {dispatches.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">No dispatch records yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3">Dispatch number</th>
                  <th className="px-5 py-3">Receipt</th>
                  <th className="px-5 py-3">Commodity</th>
                  <th className="px-5 py-3">Receiver</th>
                  <th className="px-5 py-3">Quantity</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {dispatches.map((dispatch) => {
                  const lot = stockLots.find(
                    (item) => item.id === dispatch.stock_lot_id,
                  );

                  return (
                    <tr key={dispatch.id} className="hover:bg-gray-50">
                      <td className="px-5 py-4 font-semibold text-green-800">
                        {dispatch.dispatch_number}
                      </td>
                      <td className="px-5 py-4 text-gray-700">
                        {lot?.receipt_number ?? "Stock receipt"}
                      </td>
                      <td className="px-5 py-4 text-gray-700">
                        {lot?.commodity ?? "—"}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-900">
                          {dispatch.receiver_name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {dispatch.receiver_phone}
                        </p>
                      </td>
                      <td className="px-5 py-4 font-semibold text-gray-900">
                        {Number(dispatch.quantity_kg).toLocaleString()} kg
                      </td>
                      <td className="px-5 py-4 text-gray-600">
                        {new Date(dispatch.dispatched_at).toLocaleString()}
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
