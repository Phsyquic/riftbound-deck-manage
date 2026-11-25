import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type VerifiedIdentity = { id: string; email: string | null };

export async function getVerifiedIdentity(): Promise<VerifiedIdentity | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return {
    id: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
  };
}

export async function requireVerifiedIdentity() {
  const identity = await getVerifiedIdentity();
  if (!identity) redirect("/cuenta?mensaje=sesion-caducada");
  return identity;
}
