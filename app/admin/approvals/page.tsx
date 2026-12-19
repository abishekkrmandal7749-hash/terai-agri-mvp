"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Applicant = {
  id: string;
  full_name: string;
  phone: string | null;
  role: "buyer" | "storage_operator";
  approval_status: string;
  created_at: string;
};

export default function AdminApprovalsPage() {
  const supabase = useMemo(() => createClient(), []);

  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadApplicants = useCallback(async () => {
    setLoading(true);
    setMessage("");

    const { data: userData, error: authError } = await supabase.auth.getUser();

    if (authError || !userData.user) {
      setMessage("Please log in as an administrator.");
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, approval_status")
      .eq("id", userData.user.id)
      .single();

    if (
      profileError ||
      profile?.role !== "super_admin" ||
      profile?.approval_status !== "approved"
    ) {
      setMessage(
        "Access denied. Only approved Super Admins can view this page.",
      );
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, phone, role, approval_status, created_at")
      .in("role", ["buyer", "storage_operator"])
      .eq("approval_status", "pending")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
    } else {
      setApplicants((data || []) as Applicant[]);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadApplicants();
  }, [loadApplicants]);

  async function reviewApplicant(
    userId: string,
    decision: "approved" | "rejected",
  ) {
    const action = decision === "approved" ? "approve" : "reject";

    if (!window.confirm(`Are you sure you want to ${action} this account?`)) {
      return;
    }

    setProcessingId(userId);
    setMessage("");

    const { error } = await supabase.rpc("review_registration", {
      target_user_id: userId,
      decision,
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage(`Account ${decision} successfully.`);
      await loadApplicants();
    }

    setProcessingId(null);
  }

  return (
    <main className="min-h-screen bg-gray-100">
      <header className="bg-green-800 px-6 py-6 text-white shadow">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-2xl font-bold">Terai Agri-Supply</h1>
          <p className="mt-1 text-sm text-green-100">
            Super Admin — Registration Approval
          </p>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              Pending Registrations
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Review buyer and cold storage operator applications.
            </p>
          </div>

          <button
            onClick={loadApplicants}
            disabled={loading}
            className="rounded-lg border border-green-700 px-4 py-2 font-medium text-green-800 hover:bg-green-50 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {message && (
          <div className="mb-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
            {message}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl bg-white p-8 text-center text-gray-600 shadow">
            Loading registrations...
          </div>
        ) : applicants.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow">
            <h3 className="text-lg font-semibold text-gray-800">
              No pending registrations
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              New buyer and storage operator applications will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {applicants.map((applicant) => (
              <article
                key={applicant.id}
                className="rounded-xl bg-white p-6 shadow-sm"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800">
                      {applicant.full_name}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      {applicant.role === "buyer"
                        ? "Wholesale Buyer"
                        : "Cold Storage Operator"}
                    </p>
                  </div>

                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                    Pending
                  </span>
                </div>

                <div className="space-y-2 text-sm text-gray-700">
                  <p>
                    <strong>Phone:</strong> {applicant.phone || "Not provided"}
                  </p>
                  <p>
                    <strong>Registered:</strong>{" "}
                    {new Date(applicant.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="mt-6 flex gap-3">
                  <button
                    onClick={() => reviewApplicant(applicant.id, "approved")}
                    disabled={processingId !== null}
                    className="flex-1 rounded-lg bg-green-700 px-4 py-2 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                  >
                    {processingId === applicant.id
                      ? "Processing..."
                      : "Approve"}
                  </button>

                  <button
                    onClick={() => reviewApplicant(applicant.id, "rejected")}
                    disabled={processingId !== null}
                    className="flex-1 rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {processingId === applicant.id ? "Processing..." : "Reject"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
