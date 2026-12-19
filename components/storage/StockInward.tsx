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

type Farmer = {
  id: string;
  full_name: string;
  phone: string;
  farm_name: string | null;
  status: "active" | "inactive";
};

type Chamber = {
  id: string;
  facility_id: string;
  chamber_name: string;
  commodity_type: string;
  capacity_tonnes: number;
  status: "active" | "maintenance";
};

type StockLot = {
  id: string;
  receipt_number: string | null;
  commodity: string;
  variety: string | null;
  grade: string;
  sack_count: number;
  gross_weight_kg: number;
  tare_weight_kg: number;
  net_weight_kg: number;
  quantity_available_kg: number;
  received_at: string;
  status: "stored" | "depleted" | "removed";
};

const initialForm = {
  facility_id: "",
  chamber_id: "",
  farmer_id: "",
  commodity: "",
  variety: "",
  grade: "Standard",
  sack_count: "1",
  gross_weight_kg: "",
  tare_weight_kg: "0",
  storage_rate_per_kg_month: "0",
  notes: "",
};

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100";

const labelClass = "mb-1.5 block text-sm font-medium text-gray-700";

function formatWeight(value: number) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function StockInward() {
  const supabase = useMemo(() => createClient(), []);

  const [userId, setUserId] = useState("");
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [chambers, setChambers] = useState<Chamber[]>([]);
  const [stockLots, setStockLots] = useState<StockLot[]>([]);
  const [form, setForm] = useState(initialForm);

  const [loading, setLoading] = useState(true);
  const [loadingChambers, setLoadingChambers] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [lastReceipt, setLastReceipt] = useState("");

  const grossWeight = Number(form.gross_weight_kg || 0);
  const tareWeight = Number(form.tare_weight_kg || 0);
  const netWeight = grossWeight - tareWeight;

  const selectedChamber = chambers.find(
    (chamber) => chamber.id === form.chamber_id,
  );

  const activeFarmers = farmers.filter((farmer) => farmer.status === "active");

  const loadStockLots = useCallback(
    async (ownerId: string) => {
      const { data, error: stockError } = await supabase
        .from("stock_lots")
        .select(
          "id, receipt_number, commodity, variety, grade, sack_count, gross_weight_kg, tare_weight_kg, net_weight_kg, quantity_available_kg, received_at, status",
        )
        .eq("owner_id", ownerId)
        .order("received_at", { ascending: false });

      if (stockError) throw stockError;
      setStockLots((data ?? []) as StockLot[]);
    },
    [supabase],
  );

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user)
        throw new Error("Your session has expired. Please log in again.");

      const { data: ownerId, error: ownerError } = await supabase.rpc("current_storage_owner_id");
      if (ownerError) throw ownerError;
      if (!ownerId) throw new Error("Your storage staff assignment is inactive or unavailable.");
      setUserId(ownerId);

      const [facilityResult, farmerResult] = await Promise.all([
        supabase
          .from("storage_facilities")
          .select("id, facility_name")
          .eq("owner_id", ownerId)
          .order("created_at", { ascending: false }),

        supabase
          .from("storage_farmers")
          .select("id, full_name, phone, farm_name, status")
          .eq("owner_id", ownerId)
          .order("created_at", { ascending: false }),
      ]);

      if (facilityResult.error) throw facilityResult.error;
      if (farmerResult.error) throw farmerResult.error;

      setFacilities((facilityResult.data ?? []) as Facility[]);
      setFarmers((farmerResult.data ?? []) as Farmer[]);

      await loadStockLots(ownerId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load stock inward data.",
      );
    } finally {
      setLoading(false);
    }
  }, [supabase, loadStockLots]);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    let cancelled = false;

    async function loadChambers() {
      if (!form.facility_id) {
        setChambers([]);
        return;
      }

      setLoadingChambers(true);

      const { data, error: chamberError } = await supabase
        .from("storage_chambers")
        .select(
          "id, facility_id, chamber_name, commodity_type, capacity_tonnes, status",
        )
        .eq("facility_id", form.facility_id)
        .eq("status", "active")
        .order("chamber_name", { ascending: true });

      if (cancelled) return;

      if (chamberError) {
        setError(chamberError.message);
        setChambers([]);
      } else {
        setChambers((data ?? []) as Chamber[]);
      }

      setLoadingChambers(false);
    }

    void loadChambers();

    return () => {
      cancelled = true;
    };
  }, [form.facility_id, supabase]);

  function updateField(field: keyof typeof initialForm, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
      ...(field === "facility_id" ? { chamber_id: "" } : {}),
    }));
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLastReceipt("");

    if (!userId) {
      setError("Your user session could not be found. Please log in again.");
      return;
    }

    if (!form.facility_id || !form.chamber_id || !form.farmer_id) {
      setError("Please select a facility, chamber and farmer.");
      return;
    }

    if (!form.commodity.trim()) {
      setError("Please enter the commodity name.");
      return;
    }

    const sackCount = Number(form.sack_count);
    const storageRate = Number(form.storage_rate_per_kg_month);

    if (!Number.isInteger(sackCount) || sackCount < 1) {
      setError("Sack count must be a whole number greater than zero.");
      return;
    }

    if (
      !Number.isFinite(grossWeight) ||
      !Number.isFinite(tareWeight) ||
      grossWeight <= 0 ||
      tareWeight < 0 ||
      tareWeight >= grossWeight
    ) {
      setError(
        "Enter valid weights. Tare weight must be less than gross weight.",
      );
      return;
    }

    if (!Number.isFinite(storageRate) || storageRate < 0) {
      setError("Storage rate cannot be negative.");
      return;
    }

    if (!selectedChamber) {
      setError("Please select an active chamber.");
      return;
    }

    setSaving(true);

    try {
      const { data, error: insertError } = await supabase
        .from("stock_lots")
        .insert({
          owner_id: userId,
          facility_id: form.facility_id,
          chamber_id: form.chamber_id,
          farmer_id: form.farmer_id,
          commodity: form.commodity.trim(),
          variety: form.variety.trim() || null,
          grade: form.grade,
          sack_count: sackCount,
          gross_weight_kg: grossWeight,
          tare_weight_kg: tareWeight,
          quantity_available_kg: netWeight,
          storage_rate_per_kg_month: storageRate,
          notes: form.notes.trim() || null,
        })
        .select("id, receipt_number")
        .single();

      if (insertError) throw insertError;

      const receiptNumber = data?.receipt_number || "Receipt created";
      setLastReceipt(receiptNumber);
      setSuccess("Stock inward entry saved successfully.");

      setForm({
        ...initialForm,
        facility_id: form.facility_id,
        farmer_id: form.farmer_id,
      });

      await loadStockLots(userId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save this stock inward entry.",
      );
    } finally {
      setSaving(false);
    }
  }

  const totalStoredKg = stockLots
    .filter((lot) => lot.status === "stored")
    .reduce((sum, lot) => sum + Number(lot.quantity_available_kg || 0), 0);

  const totalEntries = stockLots.length;

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-600">
        Loading stock inward module...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total inward entries</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {totalEntries}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Currently stored stock</p>
          <p className="mt-2 text-2xl font-bold text-green-700">
            {formatWeight(totalStoredKg)} kg
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Registered active farmers</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {activeFarmers.length}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
        >
          <p className="font-semibold">{success}</p>
          {lastReceipt && (
            <p className="mt-1">
              Receipt number: <strong>{lastReceipt}</strong>
            </p>
          )}
        </div>
      )}

      <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-gray-900">
            New Stock Inward Entry
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Record produce received from a registered farmer.
          </p>
        </div>

        {facilities.length === 0 ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            No storage facility is registered yet. Register a facility before
            recording stock inward.
          </div>
        ) : activeFarmers.length === 0 ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            No active farmers are registered. Add or activate a farmer before
            recording stock inward.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
                1. Receiving details
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="inward-facility">
                    Storage facility *
                  </label>
                  <select
                    id="inward-facility"
                    className={inputClass}
                    value={form.facility_id}
                    onChange={(e) => updateField("facility_id", e.target.value)}
                    required
                  >
                    <option value="">Select facility</option>
                    {facilities.map((facility) => (
                      <option key={facility.id} value={facility.id}>
                        {facility.facility_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass} htmlFor="inward-chamber">
                    Storage chamber *
                  </label>
                  <select
                    id="inward-chamber"
                    className={inputClass}
                    value={form.chamber_id}
                    onChange={(e) => updateField("chamber_id", e.target.value)}
                    required
                    disabled={!form.facility_id || loadingChambers}
                  >
                    <option value="">
                      {loadingChambers
                        ? "Loading chambers..."
                        : !form.facility_id
                          ? "Select facility first"
                          : "Select active chamber"}
                    </option>
                    {chambers.map((chamber) => (
                      <option key={chamber.id} value={chamber.id}>
                        {chamber.chamber_name} — {chamber.commodity_type} (
                        {chamber.capacity_tonnes} tonnes)
                      </option>
                    ))}
                  </select>
                  {form.facility_id &&
                    !loadingChambers &&
                    chambers.length === 0 && (
                      <p className="mt-1 text-xs text-amber-700">
                        No active chambers found for this facility.
                      </p>
                    )}
                </div>

                <div>
                  <label className={labelClass} htmlFor="inward-farmer">
                    Farmer *
                  </label>
                  <select
                    id="inward-farmer"
                    className={inputClass}
                    value={form.farmer_id}
                    onChange={(e) => updateField("farmer_id", e.target.value)}
                    required
                  >
                    <option value="">Select farmer</option>
                    {activeFarmers.map((farmer) => (
                      <option key={farmer.id} value={farmer.id}>
                        {farmer.full_name} — {farmer.phone}
                        {farmer.farm_name ? ` (${farmer.farm_name})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass} htmlFor="inward-sacks">
                    Number of sacks *
                  </label>
                  <input
                    id="inward-sacks"
                    className={inputClass}
                    type="number"
                    min="1"
                    step="1"
                    value={form.sack_count}
                    onChange={(e) => updateField("sack_count", e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-5">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
                2. Produce details
              </h3>
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className={labelClass} htmlFor="inward-commodity">
                    Commodity *
                  </label>
                  <input
                    id="inward-commodity"
                    className={inputClass}
                    placeholder="e.g. Paddy, Wheat, Potato"
                    value={form.commodity}
                    onChange={(e) => updateField("commodity", e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="inward-variety">
                    Variety (optional)
                  </label>
                  <input
                    id="inward-variety"
                    className={inputClass}
                    placeholder="e.g. Mansuli"
                    value={form.variety}
                    onChange={(e) => updateField("variety", e.target.value)}
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="inward-grade">
                    Quality grade
                  </label>
                  <select
                    id="inward-grade"
                    className={inputClass}
                    value={form.grade}
                    onChange={(e) => updateField("grade", e.target.value)}
                  >
                    <option>Premium</option>
                    <option>Grade A</option>
                    <option>Grade B</option>
                    <option>Standard</option>
                    <option>Below Standard</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-5">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
                3. Weight and storage rate
              </h3>
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className={labelClass} htmlFor="inward-gross">
                    Gross weight (kg) *
                  </label>
                  <input
                    id="inward-gross"
                    className={inputClass}
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="Total weight"
                    value={form.gross_weight_kg}
                    onChange={(e) =>
                      updateField("gross_weight_kg", e.target.value)
                    }
                    required
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="inward-tare">
                    Tare weight (kg) *
                  </label>
                  <input
                    id="inward-tare"
                    className={inputClass}
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Empty sack weight"
                    value={form.tare_weight_kg}
                    onChange={(e) =>
                      updateField("tare_weight_kg", e.target.value)
                    }
                    required
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="inward-rate">
                    Storage rate (NPR/kg/month)
                  </label>
                  <input
                    id="inward-rate"
                    className={inputClass}
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.storage_rate_per_kg_month}
                    onChange={(e) =>
                      updateField("storage_rate_per_kg_month", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="mt-4 rounded-lg bg-green-50 p-4">
                <p className="text-sm font-medium text-green-900">
                  Calculated net weight
                </p>
                <p className="mt-1 text-2xl font-bold text-green-800">
                  {formatWeight(netWeight)} kg
                </p>
                <p className="mt-1 text-xs text-green-700">
                  Gross weight minus tare weight. This is the quantity recorded
                  as available stock.
                </p>
              </div>

              {selectedChamber && (
                <p className="mt-3 text-sm text-gray-600">
                  Selected chamber capacity:{" "}
                  <strong>
                    {formatWeight(
                      Number(selectedChamber.capacity_tonnes) * 1000,
                    )}{" "}
                    kg
                  </strong>
                  . The database will check available capacity when you save.
                </p>
              )}
            </div>

            <div className="border-t border-gray-100 pt-5">
              <label className={labelClass} htmlFor="inward-notes">
                Notes (optional)
              </label>
              <textarea
                id="inward-notes"
                className={inputClass}
                rows={3}
                placeholder="Add observations about the produce, moisture, packaging, etc."
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving || loadingChambers || chambers.length === 0}
                className="rounded-lg bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving stock entry..." : "Save Stock Inward"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setForm(initialForm);
                  setError("");
                  setSuccess("");
                  setLastReceipt("");
                }}
                disabled={saving}
                className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
              >
                Clear form
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Recent Stock Inward
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Stock entries recorded by your storage facility.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              userId &&
              void loadStockLots(userId).catch((err) =>
                setError(
                  err instanceof Error
                    ? err.message
                    : "Could not refresh stock entries.",
                ),
              )
            }
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Refresh
          </button>
        </div>

        {stockLots.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
            <p className="font-medium text-gray-700">
              No stock inward entries yet
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Your saved stock receipts will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[850px] w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-3 py-3">Receipt</th>
                  <th className="px-3 py-3">Commodity</th>
                  <th className="px-3 py-3">Grade</th>
                  <th className="px-3 py-3">Sacks</th>
                  <th className="px-3 py-3">Gross (kg)</th>
                  <th className="px-3 py-3">Net (kg)</th>
                  <th className="px-3 py-3">Date received</th>
                  <th className="px-3 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {stockLots.map((lot) => (
                  <tr key={lot.id} className="text-gray-700">
                    <td className="px-3 py-3 font-semibold text-gray-900">
                      {lot.receipt_number || "Pending"}
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-medium">{lot.commodity}</div>
                      {lot.variety && (
                        <div className="text-xs text-gray-500">
                          {lot.variety}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">{lot.grade}</td>
                    <td className="px-3 py-3">{lot.sack_count}</td>
                    <td className="px-3 py-3">
                      {formatWeight(lot.gross_weight_kg)}
                    </td>
                    <td className="px-3 py-3 font-semibold">
                      {formatWeight(lot.net_weight_kg)}
                    </td>
                    <td className="px-3 py-3">{formatDate(lot.received_at)}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          lot.status === "stored"
                            ? "bg-green-100 text-green-800"
                            : lot.status === "depleted"
                              ? "bg-gray-100 text-gray-700"
                              : "bg-red-100 text-red-700"
                        }`}
                      >
                        {lot.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
