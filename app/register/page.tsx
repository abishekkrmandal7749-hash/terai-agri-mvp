"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const supabase = createClient();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"buyer" | "storage_operator">("buyer");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setIsError(false);

    if (password.length < 8) {
      setIsError(true);
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    // 1. Create Auth User
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone,
          requested_role: role,
        },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    if (error) {
      setLoading(false);
      setIsError(true);
      setMessage(error.message);
      return;
    }

    // 2. Insert matching row into public.profiles
    if (data.user) {
      const { error: profileError } = await supabase.from("profiles").upsert({
        id: data.user.id,
        full_name: fullName,
        phone,
        role,
        approval_status: "pending",
      });

      if (profileError) {
        setLoading(false);
        setIsError(true);
        setMessage(
          "Auth created, but profile save failed: " + profileError.message,
        );
        return;
      }
    }

    setLoading(false);

    if (data.session) {
      setMessage(
        "Registration successful! Your account is awaiting admin approval.",
      );
    } else {
      setMessage(
        "Registration received! Please check your email to confirm your account. Your account will then await admin approval.",
      );
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-950 via-green-900 to-teal-900 px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl bg-white/95 p-8 shadow-2xl backdrop-blur-sm">
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-bold text-green-800">
            Terai Agri-Supply
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Nepal&apos;s Verified Cold Storage &amp; B2B Crop Marketplace
          </p>
        </div>

        <h2 className="mb-5 text-xl font-semibold text-gray-800">
          Create your account
        </h2>

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Full name
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 outline-none focus:border-green-600"
              placeholder="Enter your full name"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Phone number
            </label>
            <input
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 outline-none focus:border-green-600"
              placeholder="98XXXXXXXX"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Email address
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 outline-none focus:border-green-600"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 outline-none focus:border-green-600"
              placeholder="At least 8 characters"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Register as
            </label>
            <select
              value={role}
              onChange={(e) =>
                setRole(e.target.value as "buyer" | "storage_operator")
              }
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-green-600"
            >
              <option value="buyer">Wholesale Buyer</option>
              <option value="storage_operator">Cold Storage Operator</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-green-700 py-3 font-semibold text-white transition hover:bg-green-800 disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Register"}
          </button>
        </form>

        {message && (
          <p
            className={`mt-4 rounded-lg p-3 text-sm ${
              isError ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"
            }`}
          >
            {message}
          </p>
        )}

        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{" "}
          <a
            href="/login"
            className="font-semibold text-green-700 hover:underline"
          >
            Login
          </a>
        </p>

        <p className="mt-5 text-center text-xs text-gray-500">
          Farmers are registered through approved storage operators.
        </p>
      </div>
    </main>
  );
}
