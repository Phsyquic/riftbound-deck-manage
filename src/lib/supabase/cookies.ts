import type { CookieOptions } from "@supabase/ssr";
import {
  configuredAppOrigin,
  type AppOriginEnvironment,
} from "../app-origin";

export function authCookieOptionsFor(
  environment: AppOriginEnvironment = process.env,
): CookieOptions {
  const origin = configuredAppOrigin(environment.NEXT_PUBLIC_APP_URL);
  return {
    httpOnly: true,
    sameSite: "lax",
    secure:
      origin?.startsWith("https://") === true ||
      environment.NODE_ENV === "production",
    path: "/",
  };
}

export const authCookieOptions = authCookieOptionsFor();

export function secureAuthCookie(options: CookieOptions): CookieOptions {
  return { ...options, ...authCookieOptions };
}
