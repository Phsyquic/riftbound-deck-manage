import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { safeRedirectPath } from "../../../lib/redirects";
import { createClient } from "../../../lib/supabase/server";

const EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  "email",
  "recovery",
  "invite",
  "email_change",
  "magiclink",
]);

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return value !== null && EMAIL_OTP_TYPES.has(value as EmailOtpType);
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safeRedirectPath(params.get("next"));
  const supabase = await createClient();
  let verified = false;

  if (supabase) {
    const code = params.get("code");
    const tokenHash = params.get("token_hash");
    const type = params.get("type");
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      verified = !error;
    } else if (tokenHash && isEmailOtpType(type)) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });
      verified = !error;
    }
  }

  const destination = request.nextUrl.clone();
  const target = new URL(verified ? next : "/cuenta", request.nextUrl.origin);
  destination.pathname = target.pathname;
  destination.search = verified ? target.search : "?mensaje=sesion-caducada";
  destination.hash = target.hash;
  if (verified && next === "/cuenta") {
    destination.searchParams.set("mensaje", "correo-confirmado");
  }
  const response = NextResponse.redirect(destination);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Pragma", "no-cache");
  return response;
}
