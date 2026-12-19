import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type StorageAccess = {
  userId: string;
  ownerId: string;
  fullName: string;
  role: "storage_operator" | "storage_staff";
};

export async function requireStorageAccess(): Promise<StorageAccess> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, role, approval_status")
    .eq("id", user.id)
    .single();

  if (
    profileError ||
    !profile ||
    !["storage_operator", "storage_staff"].includes(profile.role) ||
    profile.approval_status !== "approved"
  ) redirect("/login");

  const { data: ownerId, error: ownerError } = await supabase.rpc("current_storage_owner_id");

  if (ownerError || !ownerId) redirect("/login");

  return {
    userId: user.id,
    ownerId: String(ownerId),
    fullName: profile.full_name || "Storage team member",
    role: profile.role,
  };
}
