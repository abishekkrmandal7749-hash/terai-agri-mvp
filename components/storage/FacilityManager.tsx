"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Facility = {
  id: string;
  owner_id: string;
  facility_name: string;
  province: string;
  district: string;
  municipality: string;
  ward: string | null;
  address: string;
  contact_phone: string;
  created_at: string;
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

const provinces = [
  "Koshi Province",
  "Madhesh Province",
  "Bagmati Province",
  "Gandaki Province",
  "Lumbini Province",
  "Karnali Province",
  "Sudurpashchim Province",
];

const commodities = [
  "Potato",
  "Onion",
  "Tomato",
  "Cauliflower",
  "Cabbage",
  "Fruits",
  "Other",
];

const initialFacility = {
  facility_name: "",
  province: "Madhesh Province",
  district: "",
  municipality: "",
  ward: "",
  address: "",
  contact_phone: "",
};

const initialChamber = {
  chamber_name: "",
  commodity_type: "Potato",
  capacity_tonnes: "",
  min_temp_c: "2",
  max_temp_c: "8",
};

export default function FacilityManager({ userId }: { userId: string }) {
  const [supabase] = useState(() => createClient());

  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [chambers, setChambers] = useState<Chamber[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingFacility, setSavingFacility] = useState(false);
  const [savingChamber, setSavingChamber] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showFacilityForm, setShowFacilityForm] = useState(false);
  const [activeChamberFacility, setActiveChamberFacility] = useState<
    string | null
  >(null);

  const [facilityForm, setFacilityForm] = useState(initialFacility);
  const [chamberForm, setChamberForm] = useState(initialChamber);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data: facilityData, error: facilityError } = await supabase
        .from("storage_facilities")
        .select(
          "id, owner_id, facility_name, province, district, municipality, ward, address, contact_phone, created_at",
        )
        .eq("owner_id", userId)
        .order("created_at", { ascending: false });

      if (facilityError) throw facilityError;

      const loadedFacilities = (facilityData || []) as Facility[];
      setFacilities(loadedFacilities);

      if (loadedFacilities.length === 0) {
        setChambers([]);
        return;
      }

      const facilityIds = loadedFacilities.map((facility) => facility.id);

      const { data: chamberData, error: chamberError } = await supabase
        .from("storage_chambers")
        .select(
          "id, facility_id, chamber_name, commodity_type, capacity_tonnes, min_temp_c, max_temp_c, status",
        )
        .in("facility_id", facilityIds);

      if (chamberError) throw chamberError;

      setChambers((chamberData || []) as Chamber[]);
    } catch (err) {
      console.error("Facility data loading error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Could not load your facility information.",
      );
    } finally {
      setLoading(false);
    }
  }, [supabase, userId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleFacilitySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (
      !facilityForm.facility_name.trim() ||
      !facilityForm.district.trim() ||
      !facilityForm.municipality.trim() ||
      !facilityForm.address.trim() ||
      !facilityForm.contact_phone.trim()
    ) {
      setError("Please fill in all required facility fields.");
      return;
    }

    setSavingFacility(true);

    try {
      const { error: insertError } = await supabase
        .from("storage_facilities")
        .insert({
          owner_id: userId,
          facility_name: facilityForm.facility_name.trim(),
          province: facilityForm.province,
          district: facilityForm.district.trim(),
          municipality: facilityForm.municipality.trim(),
          ward: facilityForm.ward.trim() || null,
          address: facilityForm.address.trim(),
          contact_phone: facilityForm.contact_phone.trim(),
        });

      if (insertError) throw insertError;

      setFacilityForm(initialFacility);
      setShowFacilityForm(false);

      await loadData();

      setSuccess("Your storage facility has been registered successfully.");
    } catch (err) {
      console.error("Facility registration error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Facility registration failed. Please try again.",
      );
    } finally {
      setSavingFacility(false);
    }
  }

  async function handleChamberSubmit(
    event: FormEvent<HTMLFormElement>,
    facilityId: string,
  ) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const capacity = Number(chamberForm.capacity_tonnes);
    const minTemp = Number(chamberForm.min_temp_c);
    const maxTemp = Number(chamberForm.max_temp_c);

    if (
      !chamberForm.chamber_name.trim() ||
      !chamberForm.capacity_tonnes ||
      !chamberForm.min_temp_c ||
      !chamberForm.max_temp_c
    ) {
      setError("Please complete all chamber fields.");
      return;
    }

    if (!Number.isFinite(capacity) || capacity <= 0) {
      setError("Chamber capacity must be greater than zero.");
      return;
    }

    if (
      !Number.isFinite(minTemp) ||
      !Number.isFinite(maxTemp) ||
      minTemp > maxTemp
    ) {
      setError(
        "Minimum temperature cannot be higher than maximum temperature.",
      );
      return;
    }

    setSavingChamber(true);

    try {
      const { error: insertError } = await supabase
        .from("storage_chambers")
        .insert({
          facility_id: facilityId,
          chamber_name: chamberForm.chamber_name.trim(),
          commodity_type: chamberForm.commodity_type,
          capacity_tonnes: capacity,
          min_temp_c: minTemp,
          max_temp_c: maxTemp,
          status: "active",
        });

      if (insertError) throw insertError;

      setChamberForm(initialChamber);
      setActiveChamberFacility(null);

      await loadData();

      setSuccess("The storage chamber has been added successfully.");
    } catch (err) {
      console.error("Chamber registration error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Chamber registration failed. Please try again.",
      );
    } finally {
      setSavingChamber(false);
    }
  }

  async function changeChamberStatus(chamber: Chamber) {
    setError("");
    setSuccess("");

    const newStatus = chamber.status === "active" ? "maintenance" : "active";

    try {
      const { error: updateError } = await supabase
        .from("storage_chambers")
        .update({ status: newStatus })
        .eq("id", chamber.id);

      if (updateError) throw updateError;

      await loadData();
      setSuccess(`Chamber status changed to ${newStatus}.`);
    } catch (err) {
      console.error("Chamber status update error:", err);
      setError(
        err instanceof Error ? err.message : "Could not update chamber status.",
      );
    }
  }

  const totalCapacity = chambers.reduce(
    (total, chamber) => total + Number(chamber.capacity_tonnes || 0),
    0,
  );

  if (loading) {
    return (
      <div className="rounded-xl bg-white p-10 text-center shadow-sm">
        Loading your facilities...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Registered Facilities</p>
          <p className="mt-2 text-3xl font-bold">{facilities.length}</p>
        </div>
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Chambers</p>
          <p className="mt-2 text-3xl font-bold">{chambers.length}</p>
        </div>
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Combined Capacity</p>
          <p className="mt-2 text-3xl font-bold">
            {totalCapacity.toLocaleString("en-IN")} MT
          </p>
        </div>
      </section>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <strong>Something went wrong:</strong> {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          {success}
        </div>
      )}

      <section className="rounded-2xl border bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Register a Storage Facility</h2>
            <p className="mt-1 text-sm text-slate-500">
              Add the details of your cold storage location.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowFacilityForm((current) => !current);
              setError("");
              setSuccess("");
            }}
            className="rounded-lg bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800"
          >
            {showFacilityForm ? "Close Form" : "+ Register Facility"}
          </button>
        </div>

        {showFacilityForm && (
          <form
            onSubmit={handleFacilitySubmit}
            className="mt-6 space-y-5 border-t pt-6"
          >
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Facility Name *
                </label>
                <input
                  required
                  value={facilityForm.facility_name}
                  onChange={(e) =>
                    setFacilityForm({
                      ...facilityForm,
                      facility_name: e.target.value,
                    })
                  }
                  placeholder="e.g. Janakpur Cold Storage"
                  className="w-full rounded-lg border px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Province *
                </label>
                <select
                  value={facilityForm.province}
                  onChange={(e) =>
                    setFacilityForm({
                      ...facilityForm,
                      province: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border bg-white px-4 py-3 text-sm"
                >
                  {provinces.map((province) => (
                    <option key={province}>{province}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  District *
                </label>
                <input
                  required
                  value={facilityForm.district}
                  onChange={(e) =>
                    setFacilityForm({
                      ...facilityForm,
                      district: e.target.value,
                    })
                  }
                  placeholder="e.g. Dhanusha"
                  className="w-full rounded-lg border px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Municipality / Rural Municipality *
                </label>
                <input
                  required
                  value={facilityForm.municipality}
                  onChange={(e) =>
                    setFacilityForm({
                      ...facilityForm,
                      municipality: e.target.value,
                    })
                  }
                  placeholder="e.g. Janakpurdham"
                  className="w-full rounded-lg border px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Ward Number
                </label>
                <input
                  value={facilityForm.ward}
                  onChange={(e) =>
                    setFacilityForm({
                      ...facilityForm,
                      ward: e.target.value,
                    })
                  }
                  placeholder="e.g. 4"
                  className="w-full rounded-lg border px-4 py-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Contact Phone *
                </label>
                <input
                  required
                  type="tel"
                  value={facilityForm.contact_phone}
                  onChange={(e) =>
                    setFacilityForm({
                      ...facilityForm,
                      contact_phone: e.target.value,
                    })
                  }
                  placeholder="e.g. 98XXXXXXXX"
                  className="w-full rounded-lg border px-4 py-3 text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium">
                  Full Address *
                </label>
                <textarea
                  required
                  rows={3}
                  value={facilityForm.address}
                  onChange={(e) =>
                    setFacilityForm({
                      ...facilityForm,
                      address: e.target.value,
                    })
                  }
                  placeholder="Enter the complete facility address"
                  className="w-full rounded-lg border px-4 py-3 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingFacility}
              className="rounded-lg bg-green-700 px-6 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
            >
              {savingFacility ? "Saving Facility..." : "Save Facility"}
            </button>
          </form>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">My Registered Facilities</h2>
        <p className="mt-1 text-sm text-slate-500">
          Manage your facilities and their storage chambers.
        </p>

        {facilities.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed bg-white px-6 py-12 text-center">
            <p className="text-4xl">🏭</p>
            <h3 className="mt-4 text-lg font-bold">No facilities registered</h3>
            <p className="mt-2 text-sm text-slate-500">
              Use Register Facility above to add your first cold storage
              facility.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            {facilities.map((facility) => {
              const facilityChambers = chambers.filter(
                (chamber) => chamber.facility_id === facility.id,
              );

              const facilityCapacity = facilityChambers.reduce(
                (total, chamber) =>
                  total + Number(chamber.capacity_tonnes || 0),
                0,
              );

              return (
                <article
                  key={facility.id}
                  className="rounded-2xl border bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold">
                        {facility.facility_name}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600">
                        {facility.municipality}, {facility.district},{" "}
                        {facility.province}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {facility.address}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Contact: {facility.contact_phone}
                      </p>
                    </div>
                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                      Registered
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-4 border-t pt-5">
                    <div>
                      <p className="text-sm text-slate-500">Chambers</p>
                      <p className="mt-1 text-2xl font-bold">
                        {facilityChambers.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Total Capacity</p>
                      <p className="mt-1 text-2xl font-bold">
                        {facilityCapacity.toLocaleString("en-IN")} MT
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 border-t pt-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <h4 className="font-bold">Storage Chambers</h4>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveChamberFacility(
                            activeChamberFacility === facility.id
                              ? null
                              : facility.id,
                          );
                          setChamberForm(initialChamber);
                          setError("");
                          setSuccess("");
                        }}
                        className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                      >
                        {activeChamberFacility === facility.id
                          ? "Close Form"
                          : "+ Add Chamber"}
                      </button>
                    </div>

                    {activeChamberFacility === facility.id && (
                      <form
                        onSubmit={(event) =>
                          handleChamberSubmit(event, facility.id)
                        }
                        className="mb-6 space-y-4 rounded-xl bg-slate-50 p-5"
                      >
                        <h5 className="font-semibold">New Chamber Details</h5>

                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <label className="mb-2 block text-sm font-medium">
                              Chamber Name *
                            </label>
                            <input
                              required
                              value={chamberForm.chamber_name}
                              onChange={(e) =>
                                setChamberForm({
                                  ...chamberForm,
                                  chamber_name: e.target.value,
                                })
                              }
                              placeholder="e.g. Chamber A"
                              className="w-full rounded-lg border bg-white px-4 py-3 text-sm"
                            />
                          </div>

                          <div>
                            <label className="mb-2 block text-sm font-medium">
                              Commodity Type *
                            </label>
                            <select
                              value={chamberForm.commodity_type}
                              onChange={(e) =>
                                setChamberForm({
                                  ...chamberForm,
                                  commodity_type: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border bg-white px-4 py-3 text-sm"
                            >
                              {commodities.map((commodity) => (
                                <option key={commodity}>{commodity}</option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-2 block text-sm font-medium">
                              Capacity (Metric Tonnes) *
                            </label>
                            <input
                              required
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={chamberForm.capacity_tonnes}
                              onChange={(e) =>
                                setChamberForm({
                                  ...chamberForm,
                                  capacity_tonnes: e.target.value,
                                })
                              }
                              placeholder="e.g. 100"
                              className="w-full rounded-lg border bg-white px-4 py-3 text-sm"
                            />
                          </div>

                          <div>
                            <label className="mb-2 block text-sm font-medium">
                              Minimum Temperature (°C) *
                            </label>
                            <input
                              required
                              type="number"
                              step="0.1"
                              value={chamberForm.min_temp_c}
                              onChange={(e) =>
                                setChamberForm({
                                  ...chamberForm,
                                  min_temp_c: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border bg-white px-4 py-3 text-sm"
                            />
                          </div>

                          <div>
                            <label className="mb-2 block text-sm font-medium">
                              Maximum Temperature (°C) *
                            </label>
                            <input
                              required
                              type="number"
                              step="0.1"
                              value={chamberForm.max_temp_c}
                              onChange={(e) =>
                                setChamberForm({
                                  ...chamberForm,
                                  max_temp_c: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border bg-white px-4 py-3 text-sm"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={savingChamber}
                          className="rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                        >
                          {savingChamber ? "Saving Chamber..." : "Save Chamber"}
                        </button>
                      </form>
                    )}

                    {facilityChambers.length === 0 ? (
                      <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                        No chambers added to this facility yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {facilityChambers.map((chamber) => (
                          <div
                            key={chamber.id}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4"
                          >
                            <div>
                              <p className="font-semibold">
                                {chamber.chamber_name}
                              </p>
                              <p className="mt-1 text-sm text-slate-500">
                                {chamber.commodity_type} ·{" "}
                                {Number(chamber.capacity_tonnes).toLocaleString(
                                  "en-IN",
                                )}{" "}
                                MT
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                Temperature: {chamber.min_temp_c}°C to{" "}
                                {chamber.max_temp_c}°C
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  chamber.status === "active"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {chamber.status === "active"
                                  ? "Active"
                                  : "Maintenance"}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  void changeChamberStatus(chamber)
                                }
                                className="rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-slate-100"
                              >
                                {chamber.status === "active"
                                  ? "Set Maintenance"
                                  : "Set Active"}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
