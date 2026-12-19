"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Farmer = {
  id: string;
  owner_id: string;
  full_name: string;
  phone: string;
  farm_name: string | null;
  district: string;
  municipality: string;
  ward: string | null;
  address: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
};

type FarmerForm = {
  full_name: string;
  phone: string;
  farm_name: string;
  district: string;
  municipality: string;
  ward: string;
  address: string;
};

const emptyForm: FarmerForm = {
  full_name: "",
  phone: "",
  farm_name: "",
  district: "",
  municipality: "",
  ward: "",
  address: "",
};

export default function FarmerManager({ userId }: { userId: string }) {
  const supabase = useMemo(() => createClient(), []);

  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [form, setForm] = useState<FarmerForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingStatusId, setChangingStatusId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadFarmers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("storage_farmers")
        .select(
          "id, owner_id, full_name, phone, farm_name, district, municipality, ward, address, status, created_at, updated_at",
        )
        .eq("owner_id", userId)
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      setFarmers((data || []) as Farmer[]);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not load farmer records.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [supabase, userId]);

  useEffect(() => {
    void loadFarmers();
  }, [loadFarmers]);

  const filteredFarmers = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return farmers;

    return farmers.filter((farmer) =>
      [
        farmer.full_name,
        farmer.phone,
        farmer.farm_name || "",
        farmer.district,
        farmer.municipality,
        farmer.ward || "",
        farmer.address,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [farmers, search]);

  const activeCount = farmers.filter(
    (farmer) => farmer.status === "active",
  ).length;

  const inactiveCount = farmers.length - activeCount;

  function updateField(field: keyof FarmerForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function openNewForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(farmer: Farmer) {
    setEditingId(farmer.id);
    setForm({
      full_name: farmer.full_name,
      phone: farmer.phone,
      farm_name: farmer.farm_name || "",
      district: farmer.district,
      municipality: farmer.municipality,
      ward: farmer.ward || "",
      address: farmer.address,
    });
    setError("");
    setSuccess("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const fullName = form.full_name.trim();
    const phone = form.phone.trim();
    const district = form.district.trim();
    const municipality = form.municipality.trim();
    const address = form.address.trim();

    if (!fullName || !phone || !district || !municipality || !address) {
      setError("Please complete all required fields.");
      return;
    }

    const normalizedPhone = phone.replace(/[\s-]/g, "");

    if (!/^\+?\d{7,15}$/.test(normalizedPhone)) {
      setError(
        "Enter a valid phone number (7 to 15 digits, optionally starting with +).",
      );
      return;
    }

    setSaving(true);

    const farmerData = {
      full_name: fullName,
      phone: normalizedPhone,
      farm_name: form.farm_name.trim() || null,
      district,
      municipality,
      ward: form.ward.trim() || null,
      address,
      updated_at: new Date().toISOString(),
    };

    try {
      if (editingId) {
        const { error: updateError } = await supabase
          .from("storage_farmers")
          .update(farmerData)
          .eq("id", editingId)
          .eq("owner_id", userId);

        if (updateError) throw updateError;

        setSuccess("Farmer details updated successfully.");
      } else {
        const { error: insertError } = await supabase
          .from("storage_farmers")
          .insert({
            ...farmerData,
            owner_id: userId,
            status: "active",
          });

        if (insertError) throw insertError;

        setSuccess("Farmer registered successfully.");
      }

      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);
      await loadFarmers();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not save farmer details.";
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(farmer: Farmer) {
    const newStatus = farmer.status === "active" ? "inactive" : "active";

    setError("");
    setSuccess("");
    setChangingStatusId(farmer.id);

    try {
      const { error: updateError } = await supabase
        .from("storage_farmers")
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", farmer.id)
        .eq("owner_id", userId);

      if (updateError) throw updateError;

      setSuccess(
        newStatus === "active"
          ? "Farmer activated successfully."
          : "Farmer deactivated successfully.",
      );

      await loadFarmers();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not update farmer status.";
      setError(message);
    } finally {
      setChangingStatusId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Total Farmers</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {farmers.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">All registered farmers</p>
        </div>

        <div className="rounded-2xl border border-green-200 bg-green-50 p-5 shadow-sm">
          <p className="text-sm font-medium text-green-800">Active Farmers</p>
          <p className="mt-2 text-3xl font-bold text-green-900">
            {activeCount}
          </p>
          <p className="mt-1 text-xs text-green-700">Currently active</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Inactive Farmers</p>
          <p className="mt-2 text-3xl font-bold text-slate-700">
            {inactiveCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Currently inactive</p>
        </div>
      </section>

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          {success}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <strong>Something went wrong:</strong>
          <p className="mt-1 break-words">{error}</p>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Registered Farmers
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage farmers registered under your storage operation.
            </p>
          </div>

          <button
            type="button"
            onClick={openNewForm}
            className="rounded-lg bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800"
          >
            + Register Farmer
          </button>
        </div>

        {showForm && (
          <div className="border-b border-slate-200 bg-slate-50 p-5 sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit Farmer Details" : "Register New Farmer"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Fields marked with * are required.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Farmer Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={form.full_name}
                    onChange={(e) => updateField("full_name", e.target.value)}
                    placeholder="Enter farmer's full name"
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={20}
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    placeholder="e.g. 98XXXXXXXX"
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Farm Name (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={form.farm_name}
                    onChange={(e) => updateField("farm_name", e.target.value)}
                    placeholder="Enter farm or cooperative name"
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    District *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={form.district}
                    onChange={(e) => updateField("district", e.target.value)}
                    placeholder="e.g. Dhanusha"
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Municipality / Rural Municipality *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={form.municipality}
                    onChange={(e) =>
                      updateField("municipality", e.target.value)
                    }
                    placeholder="e.g. Janakpurdham"
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Ward Number (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    value={form.ward}
                    onChange={(e) => updateField("ward", e.target.value)}
                    placeholder="e.g. 4"
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Village / Tole / Full Address *
                  </label>
                  <textarea
                    required
                    rows={3}
                    maxLength={500}
                    value={form.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    placeholder="Enter village, tole or full address"
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-green-700 px-6 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Farmer"
                      : "Save Farmer"}
                </button>

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="border-b border-slate-200 p-5">
          <label
            htmlFor="farmer-search"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Search Farmers
          </label>
          <input
            id="farmer-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, farm or location..."
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
          />
        </div>

        <div className="p-5">
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading farmer records...
            </div>
          ) : filteredFarmers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
              <div className="text-4xl">👨‍🌾</div>
              <h3 className="mt-4 font-bold text-slate-800">
                {farmers.length === 0
                  ? "No farmers registered yet"
                  : "No matching farmers found"}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                {farmers.length === 0
                  ? "Register your first farmer to start maintaining farmer records."
                  : "Try searching with another name, phone number or location."}
              </p>
              {farmers.length === 0 && (
                <button
                  type="button"
                  onClick={openNewForm}
                  className="mt-5 rounded-lg bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800"
                >
                  + Register First Farmer
                </button>
              )}
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm text-slate-500">
                Showing {filteredFarmers.length} of {farmers.length} farmers
              </p>

              <div className="grid gap-4 lg:grid-cols-2">
                {filteredFarmers.map((farmer) => (
                  <article
                    key={farmer.id}
                    className="rounded-xl border border-slate-200 p-5 transition hover:shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-100 text-2xl">
                          👨‍🌾
                        </div>

                        <div>
                          <h3 className="font-bold text-slate-900">
                            {farmer.full_name}
                          </h3>
                          <p className="mt-1 text-sm text-slate-600">
                            {farmer.phone}
                          </p>
                          {farmer.farm_name && (
                            <p className="mt-1 text-sm text-slate-500">
                              {farmer.farm_name}
                            </p>
                          )}
                        </div>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          farmer.status === "active"
                            ? "bg-green-100 text-green-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {farmer.status === "active" ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
                      <p className="text-slate-600">
                        <span className="font-medium text-slate-800">
                          Location:
                        </span>{" "}
                        {farmer.municipality}, {farmer.district}
                        {farmer.ward ? `, Ward ${farmer.ward}` : ""}
                      </p>
                      <p className="text-slate-600">
                        <span className="font-medium text-slate-800">
                          Address:
                        </span>{" "}
                        {farmer.address}
                      </p>
                      <p className="text-xs text-slate-400">
                        Registered:{" "}
                        {new Date(farmer.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={() => openEditForm(farmer)}
                        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Edit Details
                      </button>

                      <button
                        type="button"
                        onClick={() => void toggleStatus(farmer)}
                        disabled={changingStatusId === farmer.id}
                        className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60 ${
                          farmer.status === "active"
                            ? "border border-amber-300 text-amber-800 hover:bg-amber-50"
                            : "border border-green-300 text-green-800 hover:bg-green-50"
                        }`}
                      >
                        {changingStatusId === farmer.id
                          ? "Updating..."
                          : farmer.status === "active"
                            ? "Deactivate"
                            : "Activate"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
