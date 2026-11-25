import { NextResponse } from "next/server";
import { getVerifiedIdentity } from "../../../../lib/auth";
import { getSupabasePublicConfig } from "../../../../lib/supabase/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const identity = await getVerifiedIdentity();
  return NextResponse.json(
    {
      configured: getSupabasePublicConfig() !== null,
      authenticated: identity !== null,
      userId: identity?.id ?? null,
      email: identity?.email ?? null,
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
        Pragma: "no-cache",
        Expires: "0",
        Vary: "Cookie",
      },
    },
  );
}
