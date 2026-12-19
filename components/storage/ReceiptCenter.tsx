"use client";

import { useCallback, useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import { createClient } from "@/lib/supabase/client";

type StockLot = {
  id: string;
  owner_id: string;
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
  storage_rate_per_kg_month: number;
  received_at: string;
  notes: string | null;
  status: string;
};

type Facility = {
  id: string;
  facility_name: string;
  address: string;
  municipality: string;
  district: string;
  contact_phone: string;
};

type Farmer = {
  id: string;
  full_name: string;
  phone: string;
  farm_name: string | null;
  address: string;
  district: string;
  municipality: string;
};

type Chamber = {
  id: string;
  chamber_name: string;
  commodity_type: string;
};

const supabase = createClient();

export default function ReceiptCenter() {
  const [lots, setLots] = useState<StockLot[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [chambers, setChambers] = useState<Chamber[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [generatingId, setGeneratingId] = useState("");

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

      const [lotResult, facilityResult, farmerResult, chamberResult] =
        await Promise.all([
          supabase
            .from("stock_lots")
            .select(
              "id, owner_id, facility_id, chamber_id, farmer_id, receipt_number, commodity, variety, grade, sack_count, gross_weight_kg, tare_weight_kg, net_weight_kg, quantity_available_kg, storage_rate_per_kg_month, received_at, notes, status",
            )
            .eq("owner_id", ownerId)
            .order("received_at", { ascending: false }),

          supabase
            .from("storage_facilities")
            .select(
              "id, facility_name, address, municipality, district, contact_phone",
            )
            .eq("owner_id", ownerId),

          supabase
            .from("storage_farmers")
            .select(
              "id, full_name, phone, farm_name, address, district, municipality",
            )
            .eq("owner_id", ownerId),

          supabase
            .from("storage_chambers")
            .select("id, chamber_name, commodity_type"),
        ]);

      if (lotResult.error) throw lotResult.error;
      if (facilityResult.error) throw facilityResult.error;
      if (farmerResult.error) throw farmerResult.error;
      if (chamberResult.error) throw chamberResult.error;

      setLots((lotResult.data ?? []) as StockLot[]);
      setFacilities((facilityResult.data ?? []) as Facility[]);
      setFarmers((farmerResult.data ?? []) as Farmer[]);
      setChambers((chamberResult.data ?? []) as Chamber[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load receipts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function downloadReceipt(lot: StockLot) {
    setGeneratingId(lot.id);
    setError("");

    try {
      const facility = facilities.find((item) => item.id === lot.facility_id);
      const farmer = farmers.find((item) => item.id === lot.farmer_id);
      const chamber = chambers.find((item) => item.id === lot.chamber_id);

      if (!facility || !farmer || !chamber) {
        throw new Error(
          "Facility, farmer or chamber details could not be found for this receipt.",
        );
      }

      const pdf = new jsPDF();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const margin = 18;
      const receiptNumber = lot.receipt_number || "Receipt pending";
      const receivedDate = new Date(lot.received_at).toLocaleString("en-NP");

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(19);
      pdf.text("TERAI AGRI-SUPPLY", margin, 22);

      pdf.setFontSize(11);
      pdf.setFont("helvetica", "normal");
      pdf.text("COLD STORAGE — STOCK RECEIVING RECEIPT", margin, 30);

      pdf.setDrawColor(30, 120, 65);
      pdf.setLineWidth(0.8);
      pdf.line(margin, 36, pageWidth - margin, 36);

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(13);
      pdf.text("STOCK INWARD RECEIPT", margin, 47);

      pdf.setFontSize(10);
      pdf.text(`Receipt No: ${receiptNumber}`, margin, 57);
      pdf.setFont("helvetica", "normal");
      pdf.text(`Date: ${receivedDate}`, margin, 64);

      let y = 78;

      function section(title: string) {
        pdf.setFillColor(238, 247, 240);
        pdf.rect(margin, y - 5, pageWidth - margin * 2, 9, "F");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10);
        pdf.text(title, margin + 2, y + 1);
        y += 12;
      }

      function line(label: string, value: string) {
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9);
        pdf.text(label, margin + 2, y);
        pdf.setFont("helvetica", "normal");
        pdf.text(value || "-", margin + 58, y);
        y += 8;
      }

      section("STORAGE FACILITY");
      line("Facility", facility.facility_name);
      line(
        "Address",
        `${facility.address}, ${facility.municipality}, ${facility.district}`,
      );
      line("Contact", facility.contact_phone);

      y += 4;
      section("FARMER DETAILS");
      line("Farmer name", farmer.full_name);
      line("Phone", farmer.phone);
      line("Farm name", farmer.farm_name || "-");
      line(
        "Address",
        `${farmer.address}, ${farmer.municipality}, ${farmer.district}`,
      );

      y += 4;
      section("PRODUCE DETAILS");
      line("Commodity", lot.commodity);
      line("Variety", lot.variety || "-");
      line("Quality grade", lot.grade);
      line("Storage chamber", chamber.chamber_name);
      line("Chamber category", chamber.commodity_type);
      line("Number of sacks", String(lot.sack_count));

      y += 4;
      section("WEIGHT DETAILS");
      line("Gross weight", `${Number(lot.gross_weight_kg).toFixed(2)} kg`);
      line("Tare weight", `${Number(lot.tare_weight_kg).toFixed(2)} kg`);
      line("Net weight", `${Number(lot.net_weight_kg).toFixed(2)} kg`);
      line(
        "Available quantity",
        `${Number(lot.quantity_available_kg).toFixed(2)} kg`,
      );

      y += 4;
      section("STORAGE CHARGES");
      line(
        "Monthly rate",
        `NPR ${Number(lot.storage_rate_per_kg_month).toFixed(2)} per kg`,
      );

      y += 4;
      section("RECEIVING STATUS");
      line("Status", lot.status.toUpperCase());

      if (lot.notes) {
        y += 4;
        section("NOTES");
        const noteLines = pdf.splitTextToSize(
          lot.notes,
          pageWidth - margin * 2 - 4,
        );
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);
        pdf.text(noteLines, margin + 2, y);
        y += noteLines.length * 5 + 5;
      }

      y = Math.max(y + 10, 245);

      pdf.setDrawColor(150, 150, 150);
      pdf.line(margin, y, margin + 65, y);
      pdf.line(pageWidth - margin - 65, y, pageWidth - margin, y);

      pdf.setFontSize(9);
      pdf.text("Farmer signature", margin, y + 7);
      pdf.text("Storage operator signature", pageWidth - margin - 65, y + 7);

      pdf.setFontSize(8);
      pdf.setTextColor(100, 100, 100);
      pdf.text(
        "This is a computer-generated stock receiving receipt.",
        pageWidth / 2,
        282,
        { align: "center" },
      );

      const safeName = receiptNumber.replace(/[^a-zA-Z0-9-]/g, "_");
      pdf.save(`${safeName}.pdf`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate PDF receipt.",
      );
    } finally {
      setGeneratingId("");
    }
  }

  const filteredLots = lots.filter((lot) => {
    const farmer = farmers.find((item) => item.id === lot.farmer_id);
    const query = search.toLowerCase();

    return (
      (lot.receipt_number || "").toLowerCase().includes(query) ||
      lot.commodity.toLowerCase().includes(query) ||
      (farmer?.full_name || "").toLowerCase().includes(query)
    );
  });

  if (loading) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center text-sm text-gray-600">
        Loading receipt records...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Total receipts</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{lots.length}</p>
        </div>
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Stored stock</p>
          <p className="mt-2 text-2xl font-bold text-green-700">
            {lots
              .filter((lot) => lot.status === "stored")
              .reduce((sum, lot) => sum + Number(lot.quantity_available_kg), 0)
              .toLocaleString("en-IN")}{" "}
            kg
          </p>
        </div>
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Registered farmers</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {farmers.length}
          </p>
        </div>
      </div>

      <section className="rounded-xl border bg-white p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Digital Receipt Center
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Search saved stock entries and download PDF receipts.
            </p>
          </div>
          <button
            onClick={() => void loadData()}
            className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Refresh records
          </button>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search receipt number, commodity or farmer..."
          className="mt-5 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-green-600 sm:max-w-md"
        />

        {filteredLots.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed p-8 text-center">
            <p className="font-medium text-gray-700">
              No matching receipts found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Save a stock inward entry first, or try another search.
            </p>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-3">Receipt number</th>
                  <th className="px-3 py-3">Farmer</th>
                  <th className="px-3 py-3">Commodity</th>
                  <th className="px-3 py-3">Net weight</th>
                  <th className="px-3 py-3">Date</th>
                  <th className="px-3 py-3">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredLots.map((lot) => {
                  const farmer = farmers.find(
                    (item) => item.id === lot.farmer_id,
                  );

                  return (
                    <tr key={lot.id}>
                      <td className="px-3 py-3 font-semibold text-gray-900">
                        {lot.receipt_number || "Pending"}
                      </td>
                      <td className="px-3 py-3">
                        {farmer?.full_name || "Farmer unavailable"}
                      </td>
                      <td className="px-3 py-3">{lot.commodity}</td>
                      <td className="px-3 py-3">
                        {Number(lot.net_weight_kg).toLocaleString("en-IN")} kg
                      </td>
                      <td className="px-3 py-3">
                        {new Date(lot.received_at).toLocaleDateString("en-NP")}
                      </td>
                      <td className="px-3 py-3">
                        <button
                          onClick={() => downloadReceipt(lot)}
                          disabled={generatingId === lot.id}
                          className="rounded-lg bg-green-700 px-3 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60"
                        >
                          {generatingId === lot.id
                            ? "Generating..."
                            : "Download PDF"}
                        </button>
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
