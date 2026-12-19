"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Mode = "register" | "login";

export default function StaffInvitation() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const processing = useRef(false);

  const [token, setToken] = useState("");
  const [mode, setMode] = useState<Mode>("register");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  const redeemInvitation = useCallback(
    async (invitationToken: string) => {
      if (processing.current) return;

      processing.current = true;
      setLoading(true);
      setErrorMessage("");
      setMessage("Verifying your invitation...");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        processing.current = false;
        setLoading(false);
        setMessage("");
        setErrorMessage("Please sign in or create your account first.");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) {
        processing.current = false;
        setLoading(false);
        setMessage("");
        setErrorMessage(profileError.message);
        return;
      }

      if (!profile) {
        const { error: insertError } = await supabase.from("profiles").insert({
          id: user.id,
          full_name:
            fullName.trim() || String(user.user_metadata?.full_name || ""),
          phone: phone.trim() || String(user.user_metadata?.phone || ""),
          role: "buyer",
          approval_status: "pending",
        });

        if (insertError) {
          processing.current = false;
          setLoading(false);
          setMessage("");
          setErrorMessage(insertError.message);
          return;
        }
      } else if (profile.role !== "buyer" && profile.role !== "storage_staff") {
        processing.current = false;
        setLoading(false);
        setMessage("");
        setErrorMessage(
          "This invitation can only be used with a buyer account or a staff account.",
        );
        return;
      }

      if (profile?.role === "storage_staff") {
        setMessage(
          "Your staff account is already active. Opening dashboard...",
        );
        router.replace("/storage/staff-dashboard");
        router.refresh();
        return;
      }

      const { error: redeemError } = await supabase.rpc(
        "redeem_storage_staff_invitation",
        {
          p_invitation_token: invitationToken,
        },
      );

      if (redeemError) {
        processing.current = false;
        setLoading(false);
        setMessage("");
        setErrorMessage(
          redeemError.message ||
            "We could not redeem this invitation. Please contact the facility owner.",
        );
        return;
      }

      setMessage("Invitation accepted. Opening your staff dashboard...");
      router.replace("/storage/staff-dashboard");
      router.refresh();
    },
    [fullName, phone, router, supabase],
  );

  useEffect(() => {
    const invitationToken = new URLSearchParams(window.location.search).get(
      "token",
    );

    if (!invitationToken) {
      setErrorMessage(
        "The invitation link is missing its token. Please ask the facility owner for a new invitation.",
      );
      setChecking(false);
      return;
    }

    setToken(invitationToken);

    async function checkExistingSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      setChecking(false);

      if (session) {
        await redeemInvitation(invitationToken);
      }
    }

    void checkExistingSession();
  }, [redeemInvitation, supabase]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setMessage("");
    setErrorMessage("");

    if (!token) {
      setErrorMessage("The invitation token is missing.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Your password must contain at least 6 characters.");
      return;
    }

    setLoading(true);

    const cleanedEmail = email.trim().toLowerCase();

    if (mode === "register") {
      const { data, error } = await supabase.auth.signUp({
        email: cleanedEmail,
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            requested_role: "buyer",
          },
          emailRedirectTo: `${window.location.origin}/staff/invite?token=${encodeURIComponent(token)}`,
        },
      });

      if (error) {
        setLoading(false);
        setErrorMessage(error.message);
        return;
      }

      if (!data.session) {
        setLoading(false);
        setMessage(
          "Your registration has been submitted. Check your email and confirm your address using the verification link. You will return here to complete your staff invitation.",
        );
        return;
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanedEmail,
        password,
      });

      if (error) {
        setLoading(false);
        setErrorMessage(error.message);
        return;
      }
    }

    await redeemInvitation(token);
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm text-slate-600">Checking your invitation...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-7 text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            Join a Storage Facility
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Complete your account setup to accept the staff invitation.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
          >
            {message}
          </div>
        )}

        {!loading && token && (
          <>
            <div className="mb-6 flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setErrorMessage("");
                  setMessage("");
                }}
                className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${
                  mode === "register"
                    ? "bg-white text-green-800 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Create account
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMessage("");
                  setMessage("");
                }}
                className={`flex-1 rounded-md px-3 py-2 text-sm font-medium ${
                  mode === "login"
                    ? "bg-white text-green-800 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Already have an account?
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <>
                  <div>
                    <label
                      htmlFor="full-name"
                      className="mb-2 block text-sm font-medium text-slate-700"
                    >
                      Full name
                    </label>
                    <input
                      id="full-name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="phone"
                      className="mb-2 block text-sm font-medium text-slate-700"
                    >
                      Phone number
                    </label>
                    <input
                      id="phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Invited email address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Use the email address invited by the owner"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  {mode === "register" ? "Create password" : "Password"}
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-green-700 px-4 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? "Processing..."
                  : mode === "register"
                    ? "Create account and accept invitation"
                    : "Sign in and accept invitation"}
              </button>
            </form>
          </>
        )}

        <p className="mt-6 text-center text-xs text-slate-500">
          This invitation is intended only for the email address entered by the
          facility owner and expires after seven days.
        </p>
      </div>
    </main>
  );
}
