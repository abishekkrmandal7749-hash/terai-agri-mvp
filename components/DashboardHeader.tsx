"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = {
  title: string;
  subtitle: string;
};

export default function DashboardHeader({ title, subtitle }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      setLoading(false);
      alert(error.message);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="bg-green-800 px-5 py-5 text-white shadow">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">Terai Agri-Supply</h1>
          <p className="mt-1 text-sm text-green-100">
            {title} — {subtitle}
          </p>
        </div>

        <button
          onClick={handleLogout}
          disabled={loading}
          className="rounded-lg border border-white/50 px-4 py-2 text-sm font-semibold hover:bg-white/10 disabled:opacity-50"
        >
          {loading ? "Logging out..." : "Logout"}
        </button>
      </div>
    </header>
  );
}
