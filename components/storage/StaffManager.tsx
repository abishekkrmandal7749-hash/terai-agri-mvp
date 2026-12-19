"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Facility = {
  id: string;
  facility_name: string;
};

type StaffMember = {
  staff_user_id: string;
  full_name: string | null;
  phone: string | null;
  facility_id: string;
  facility_name: string;
  is_active: boolean;
  created_at: string;
};

export default function StaffManager() {
  const supabase = useMemo(() => createClient(), []);

  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [facilityId, setFacilityId] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workingStaffId, setWorkingStaffId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [invitationUrl, setInvitationUrl] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const [facilityResult, staffResult] = await Promise.all([
      supabase
        .from("storage_facilities")
        .select("id, facility_name")
        .order("facility_name", { ascending: true }),

      supabase.rpc("list_storage_staff"),
    ]);

    if (facilityResult.error) {
      setError(facilityResult.error.message);
    } else {
      const rows = (facilityResult.data || []) as Facility[];
      setFacilities(rows);
      setFacilityId((current) => current || rows[0]?.id || "");
    }

    if (staffResult.error) {
      setError((current) =>
        current
          ? `${current} | ${staffResult.error.message}`
          : staffResult.error.message,
      );
    } else {
      setStaff((staffResult.data || []) as StaffMember[]);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function createInvitation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setInvitationUrl("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!facilityId || !normalizedEmail) {
      setError("Choose a facility and enter the staff member's email.");
      return;
    }

    setSaving(true);

    const { data, error: rpcError } = await supabase.rpc(
      "create_storage_staff_invitation",
      {
        p_facility_id: facilityId,
        p_email: normalizedEmail,
      },
    );

    if (rpcError) {
      setError(rpcError.message);
      setSaving(false);
      return;
    }

    const token = String(data || "").trim();

    if (!token) {
      setError("The invitation was created but no token was returned.");
      setSaving(false);
      return;
    }

    const url = `${window.location.origin}/staff/invite?token=${encodeURIComponent(token)}`;

    setInvitationUrl(url);
    setMessage(
      "Invitation created. Share this link with the invited staff member.",
    );
    setEmail("");
    setSaving(false);
  }

  async function deactivateStaff(member: StaffMember) {
    const confirmed = window.confirm(
      `Deactivate ${
        member.full_name || member.phone || "this staff member"
      }? Their access to the assigned facility will be paused.`,
    );

    if (!confirmed) return;

    setWorkingStaffId(member.staff_user_id);
    setMessage("");
    setError("");

    const { error: rpcError } = await supabase.rpc("deactivate_storage_staff", {
      p_staff_user_id: member.staff_user_id,
    });

    if (rpcError) {
      setError(rpcError.message);
    } else {
      setMessage("Staff access deactivated.");
      await loadData();
    }

    setWorkingStaffId(null);
  }

  async function reactivateStaff(member: StaffMember) {
    const confirmed = window.confirm(
      `Reactivate ${
        member.full_name || member.phone || "this staff member"
      }? Their existing facility assignment and account will be restored.`,
    );

    if (!confirmed) return;

    setWorkingStaffId(member.staff_user_id);
    setMessage("");
    setError("");

    const { error: rpcError } = await supabase.rpc("reactivate_storage_staff", {
      p_staff_user_id: member.staff_user_id,
    });

    if (rpcError) {
      setError(rpcError.message);
    } else {
      setMessage(
        "Staff account reactivated. The existing facility assignment is unchanged.",
      );
      await loadData();
    }

    setWorkingStaffId(null);
  }

  async function copyInvitation() {
    if (!invitationUrl) return;

    try {
      await navigator.clipboard.writeText(invitationUrl);
      setMessage("Invitation link copied.");
    } catch {
      setError(
        "Could not copy automatically. Select and copy the invitation link below.",
      );
    }
  }

  return (
    <div className="space-y-8">
      {/* INVITATION SECTION */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-slate-900">
            Invite Storage Staff
          </h2>

          <p className="mt-1 text-sm text-slate-600">
            Invite a new staff member and assign them to one facility. Existing
            staff should be reactivated from the staff list below.
          </p>
        </div>

        <form
          onSubmit={createInvitation}
          className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end"
        >
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">
              Facility
            </span>

            <select
              value={facilityId}
              onChange={(event) => setFacilityId(event.target.value)}
              required
              disabled={facilities.length === 0 || saving}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            >
              {facilities.length === 0 && (
                <option value="">No facility available</option>
              )}

              {facilities.map((facility) => (
                <option key={facility.id} value={facility.id}>
                  {facility.facility_name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">
              Staff email
            </span>

            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              placeholder="staff@example.com"
              disabled={saving}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            />
          </label>

          <button
            type="submit"
            disabled={saving || facilities.length === 0}
            className="rounded-lg bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Creating..." : "Create invitation"}
          </button>
        </form>

        {facilities.length === 0 && !loading && (
          <p className="mt-3 text-sm text-amber-700">
            Register a storage facility before inviting staff.
          </p>
        )}

        {invitationUrl && (
          <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4">
            <p className="text-sm font-semibold text-green-900">
              Staff invitation link
            </p>

            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                readOnly
                value={invitationUrl}
                onFocus={(event) => event.currentTarget.select()}
                className="min-w-0 flex-1 rounded-lg border border-green-200 bg-white px-3 py-2 text-sm text-slate-800"
              />

              <button
                type="button"
                onClick={copyInvitation}
                className="rounded-lg border border-green-700 px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-100"
              >
                Copy link
              </button>
            </div>

            <p className="mt-2 text-xs text-green-800">
              This link is for a new invitation only. Do not generate another
              invitation to restore a deactivated staff account.
            </p>
          </div>
        )}
      </section>

      {/* STAFF MANAGEMENT SECTION */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Staff Management
            </h2>

            <p className="mt-1 text-sm text-slate-600">
              Manage existing staff accounts and their assigned facilities.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Loading staff...
          </p>
        ) : staff.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 px-5 py-10 text-center">
            <p className="font-semibold text-slate-800">
              No staff accounts found
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Create an invitation above to add your first staff member.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-3 py-3 font-semibold">Staff member</th>
                  <th className="px-3 py-3 font-semibold">Facility</th>
                  <th className="px-3 py-3 font-semibold">Added</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {staff.map((member) => (
                  <tr key={member.staff_user_id}>
                    <td className="px-3 py-4">
                      <p className="font-semibold text-slate-900">
                        {member.full_name || "Staff member"}
                      </p>

                      <p className="mt-0.5 text-xs text-slate-500">
                        {member.phone || member.staff_user_id}
                      </p>
                    </td>

                    <td className="px-3 py-4 text-slate-700">
                      {member.facility_name}
                    </td>

                    <td className="px-3 py-4 text-slate-600">
                      {member.created_at
                        ? new Date(member.created_at).toLocaleDateString()
                        : "—"}
                    </td>

                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          member.is_active
                            ? "bg-green-100 text-green-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {member.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-3 py-4 text-right">
                      {member.is_active ? (
                        <button
                          type="button"
                          onClick={() => void deactivateStaff(member)}
                          disabled={workingStaffId !== null}
                          className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          {workingStaffId === member.staff_user_id
                            ? "Please wait..."
                            : "Deactivate"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void reactivateStaff(member)}
                          disabled={workingStaffId !== null}
                          className="rounded-lg bg-green-700 px-3 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                        >
                          {workingStaffId === member.staff_user_id
                            ? "Please wait..."
                            : "Reactivate"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SUCCESS AND ERROR MESSAGES */}
      {message && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
        >
          {message}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}
    </div>
  );
}
