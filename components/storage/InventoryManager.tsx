"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Facility = {
  id: string;
  facility_name: string;
  district: string;
  municipality: string;
};

type Chamber = {
  id: string;
  facility_id: string;
  chamber_name: string;
  commodity_type: string;
  capacity_tonnes: number;
  min_temp_c: number;
  max_temp_c: number;
  status: "active" | "maintenance";
};

type StockLot = {
  id: string;
  facility_id: string;
  chamber_id: string;
  farmer_id: string;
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

type Farmer = {
  id: string;
  full_name: string;
};

const supabase = createClient();

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(value);
}

function percentage(used: number, capacity: number) {
  if (capacity <= 0) return 0;
  return Math.min(100, Math.max(0, (used / capacity) * 100));
}

export default function InventoryManager() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [chambers, setChambers] = useState<Chamber[]>([]);
  const [lots, setLots] = useState<StockLot[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [facilityFilter, setFacilityFilter] = useState("all");
  const [chamberFilter, setChamberFilter] = useState("all");
  const [commodityFilter, setCommodityFilter] = useState("all");

  const loadInventory = useCallback(async () => {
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

      const [facilityResult, chamberResult, lotResult, farmerResult] =
        await Promise.all([
          supabase
            .from("storage_facilities")
            .select("id, facility_name, district, municipality")
            .eq("owner_id", ownerId)
            .order("created_at", { ascending: false }),

          supabase
            .from("storage_chambers")
            .select(
              "id, facility_id, chamber_name, commodity_type, capacity_tonnes, min_temp_c, max_temp_c, status",
            ),

          supabase
            .from("stock_lots")
            .select(
              "id, facility_id, chamber_id, farmer_id, receipt_number, commodity, variety, grade, sack_count, gross_weight_kg, tare_weight_kg, net_weight_kg, quantity_available_kg, received_at, status",
            )
            .eq("owner_id", ownerId)
            .order("received_at", { ascending: false }),

          supabase
            .from("storage_farmers")
            .select("id, full_name")
            .eq("owner_id", ownerId),
        ]);

      if (facilityResult.error) throw facilityResult.error;
      if (chamberResult.error) throw chamberResult.error;
      if (lotResult.error) throw lotResult.error;
      if (farmerResult.error) throw farmerResult.error;

      const facilityIds = new Set(
        (facilityResult.data ?? []).map((facility) => facility.id),
      );

      setFacilities((facilityResult.data ?? []) as Facility[]);
      setChambers(
        ((chamberResult.data ?? []) as Chamber[]).filter((chamber) =>
          facilityIds.has(chamber.facility_id),
        ),
      );
      setLots((lotResult.data ?? []) as StockLot[]);
      setFarmers((farmerResult.data ?? []) as Farmer[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load inventory.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const storedLots = useMemo(
    () => lots.filter((lot) => lot.status === "stored"),
    [lots],
  );

  const totalStored = storedLots.reduce(
    (sum, lot) => sum + Number(lot.quantity_available_kg || 0),
    0,
  );

  const totalCapacity = chambers.reduce(
    (sum, chamber) => sum + Number(chamber.capacity_tonnes || 0) * 1000,
    0,
  );

  const availableCapacity = Math.max(0, totalCapacity - totalStored);

  const commodities = Array.from(
    new Set(storedLots.map((lot) => lot.commodity).filter(Boolean)),
  ).sort();

  const filteredLots = lots.filter((lot) => {
    const farmer = farmers.find((item) => item.id === lot.farmer_id);
    const query = search.toLowerCase();

    const matchesSearch =
      lot.commodity.toLowerCase().includes(query) ||
      (lot.receipt_number || "").toLowerCase().includes(query) ||
      (lot.variety || "").toLowerCase().includes(query) ||
      (farmer?.full_name || "").toLowerCase().includes(query);

    const matchesFacility =
      facilityFilter === "all" || lot.facility_id === facilityFilter;

    const matchesChamber =
      chamberFilter === "all" || lot.chamber_id === chamberFilter;

    const matchesCommodity =
      commodityFilter === "all" || lot.commodity === commodityFilter;

    return (
      matchesSearch && matchesFacility && matchesChamber && matchesCommodity
    );
  });

  function chamberStock(chamberId: string) {
    return storedLots
      .filter((lot) => lot.chamber_id === chamberId)
      .reduce((sum, lot) => sum + Number(lot.quantity_available_kg || 0), 0);
  }

  function facilityStock(facilityId: string) {
    return storedLots
      .filter((lot) => lot.facility_id === facilityId)
      .reduce((sum, lot) => sum + Number(lot.quantity_available_kg || 0), 0);
  }

  if (loading) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center text-sm text-gray-600">
        Loading inventory...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Total stored stock</p>
          <p className="mt-2 text-2xl font-bold text-green-700">
            {formatNumber(totalStored)} kg
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Current stored quantities
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Total chamber capacity</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {formatNumber(totalCapacity)} kg
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Across registered chambers
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Remaining capacity</p>
          <p className="mt-2 text-2xl font-bold text-blue-700">
            {formatNumber(availableCapacity)} kg
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Based on total registered capacity
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Total stock entries</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{lots.length}</p>
          <p className="mt-1 text-xs text-gray-500">
            Including depleted and removed lots
          </p>
        </div>
      </div>

      <section className="rounded-xl border bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Chamber-wise inventory
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              View stored quantities and remaining capacity for each chamber.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadInventory()}
            className="rounded-lg border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Refresh inventory
          </button>
        </div>

        {chambers.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed p-8 text-center">
            <p className="font-medium text-gray-700">
              No storage chambers found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Add a chamber under Facility Management to see its inventory.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {chambers.map((chamber) => {
              const capacity = Number(chamber.capacity_tonnes) * 1000;
              const used = chamberStock(chamber.id);
              const remaining = Math.max(0, capacity - used);
              const usedPercent = percentage(used, capacity);

              const facility = facilities.find(
                (item) => item.id === chamber.facility_id,
              );

              return (
                <div
                  key={chamber.id}
                  className="rounded-xl border border-gray-200 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {chamber.chamber_name}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        {facility?.facility_name || "Facility"} ·{" "}
                        {chamber.commodity_type}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        chamber.status === "active"
                          ? "bg-green-100 text-green-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {chamber.status}
                    </span>
                  </div>

                  <div className="mt-5 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs text-gray-500">Stored</p>
                      <p className="text-xl font-bold text-gray-900">
                        {formatNumber(used)} kg
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Capacity</p>
                      <p className="font-semibold text-gray-800">
                        {formatNumber(capacity)} kg
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full ${
                        usedPercent >= 90 ? "bg-amber-500" : "bg-green-600"
                      }`}
                      style={{ width: `${usedPercent}%` }}
                    />
                  </div>

                  <div className="mt-2 flex justify-between text-xs text-gray-500">
                    <span>{usedPercent.toFixed(1)}% occupied</span>
                    <span>{formatNumber(remaining)} kg remaining</span>
                  </div>

                  <div className="mt-4 border-t pt-3 text-xs text-gray-500">
                    Temperature range: {chamber.min_temp_c}°C to{" "}
                    {chamber.max_temp_c}°C
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border bg-white p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-gray-900">
            Facility-wise stock
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Total quantity currently stored in each facility.
          </p>
        </div>

        {facilities.length === 0 ? (
          <p className="text-sm text-gray-500">No facilities registered.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {facilities.map((facility) => (
              <div key={facility.id} className="rounded-lg border p-4">
                <p className="font-semibold text-gray-900">
                  {facility.facility_name}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {facility.municipality}, {facility.district}
                </p>
                <p className="mt-3 text-lg font-bold text-green-700">
                  {formatNumber(facilityStock(facility.id))} kg
                </p>
                <p className="text-xs text-gray-500">Currently stored</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border bg-white p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-gray-900">
            Stock lot register
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Search and filter individual stock entries.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search receipt, farmer or crop..."
            className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-green-600"
          />

          <select
            value={facilityFilter}
            onChange={(e) => {
              setFacilityFilter(e.target.value);
              setChamberFilter("all");
            }}
            className="rounded-lg border px-3 py-2.5 text-sm"
          >
            <option value="all">All facilities</option>
            {facilities.map((facility) => (
              <option key={facility.id} value={facility.id}>
                {facility.facility_name}
              </option>
            ))}
          </select>

          <select
            value={chamberFilter}
            onChange={(e) => setChamberFilter(e.target.value)}
            className="rounded-lg border px-3 py-2.5 text-sm"
          >
            <option value="all">All chambers</option>
            {chambers
              .filter(
                (chamber) =>
                  facilityFilter === "all" ||
                  chamber.facility_id === facilityFilter,
              )
              .map((chamber) => (
                <option key={chamber.id} value={chamber.id}>
                  {chamber.chamber_name}
                </option>
              ))}
          </select>

          <select
            value={commodityFilter}
            onChange={(e) => setCommodityFilter(e.target.value)}
            className="rounded-lg border px-3 py-2.5 text-sm"
          >
            <option value="all">All commodities</option>
            {commodities.map((commodity) => (
              <option key={commodity} value={commodity}>
                {commodity}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
          <span>{filteredLots.length} matching entries</span>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setFacilityFilter("all");
              setChamberFilter("all");
              setCommodityFilter("all");
            }}
            className="font-medium text-green-700 hover:text-green-900"
          >
            Clear filters
          </button>
        </div>

        {filteredLots.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed p-8 text-center">
            <p className="font-medium text-gray-700">No stock entries found</p>
            <p className="mt-1 text-sm text-gray-500">
              Try changing your filters or record stock inward first.
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-3">Receipt</th>
                  <th className="px-3 py-3">Commodity</th>
                  <th className="px-3 py-3">Farmer</th>
                  <th className="px-3 py-3">Facility</th>
                  <th className="px-3 py-3">Chamber</th>
                  <th className="px-3 py-3">Net weight</th>
                  <th className="px-3 py-3">Available</th>
                  <th className="px-3 py-3">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredLots.map((lot) => {
                  const farmer = farmers.find(
                    (item) => item.id === lot.farmer_id,
                  );
                  const facility = facilities.find(
                    (item) => item.id === lot.facility_id,
                  );
                  const chamber = chambers.find(
                    (item) => item.id === lot.chamber_id,
                  );

                  return (
                    <tr key={lot.id} className="text-gray-700">
                      <td className="px-3 py-3 font-semibold text-gray-900">
                        {lot.receipt_number || "Pending"}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium">{lot.commodity}</p>
                        <p className="text-xs text-gray-500">
                          {lot.variety || lot.grade}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        {farmer?.full_name || "Unavailable"}
                      </td>
                      <td className="px-3 py-3">
                        {facility?.facility_name || "Unavailable"}
                      </td>
                      <td className="px-3 py-3">
                        {chamber?.chamber_name || "Unavailable"}
                      </td>
                      <td className="px-3 py-3">
                        {formatNumber(Number(lot.net_weight_kg))} kg
                      </td>
                      <td className="px-3 py-3 font-semibold">
                        {formatNumber(Number(lot.quantity_available_kg))} kg
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                          {lot.status}
                        </span>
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
