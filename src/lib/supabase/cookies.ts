import type { CookieOptions } from "@supabase/ssr";

const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL?.trim();
const secure = configuredOrigin
  ? configuredOrigin.toLowerCase().startsWith("https://")
  : process.env.NODE_ENV === "production";

export const authCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure,
  path: "/",
};

export function secureAuthCookie(options: CookieOptions): CookieOptions {
  return { ...options, ...authCookieOptions };
}
