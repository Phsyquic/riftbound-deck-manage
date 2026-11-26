import { describe, expect, it } from "vitest";
import { resolveAppOrigin } from "../src/lib/app-origin";
import { authCookieOptionsFor } from "../src/lib/supabase/cookies";

describe("application origin", () => {
  it("prefers a valid explicit origin over request headers", () => {
    expect(
      resolveAppOrigin(
        {
          origin: "https://request.example",
          forwardedHost: "request.example",
        },
        { NEXT_PUBLIC_APP_URL: "https://configured.example" },
      ),
    ).toBe("https://configured.example");
  });

  it("accepts an exact Origin and x-forwarded-host authority", () => {
    expect(
      resolveAppOrigin(
        {
          origin: "https://Preview.Example:8443",
          forwardedHost: "preview.example:8443",
          host: "internal.example",
        },
        { NODE_ENV: "production" },
      ),
    ).toBe("https://preview.example:8443");
  });

  it("uses host when x-forwarded-host is absent", () => {
    expect(
      resolveAppOrigin(
        { origin: "http://localhost:5173", host: "localhost:5173" },
        { NODE_ENV: "production" },
      ),
    ).toBe("http://localhost:5173");
  });

  it("normalizes an explicit default port", () => {
    expect(
      resolveAppOrigin(
        { origin: "https://preview.example", forwardedHost: "preview.example:443" },
        { NODE_ENV: "production" },
      ),
    ).toBe("https://preview.example");
  });

  it.each([
    [{ origin: "https://good.example", forwardedHost: "evil.example" }],
    [{ origin: "https://good.example", forwardedHost: "good.example,evil.example" }],
    [{ origin: "https://good.example", forwardedHost: "good.example\nevil.example" }],
    [{ origin: "https://user:secret@good.example", forwardedHost: "good.example" }],
    [{ origin: "javascript:alert(1)", forwardedHost: "good.example" }],
    [{ origin: "ftp://good.example", forwardedHost: "good.example" }],
    [{ origin: "https://good.example/path", forwardedHost: "good.example" }],
    [{ origin: "https://good.example", forwardedHost: "https://good.example" }],
    [{ origin: "https://good.example", forwardedHost: "user@good.example" }],
    [{ origin: "https://good.example, https://evil.example", forwardedHost: "good.example" }],
  ])("rejects spoofed or ambiguous request metadata: %o", (headers) => {
    expect(resolveAppOrigin(headers, { NODE_ENV: "production" })).toBeNull();
  });

  it("uses the fixed local fallback only in development", () => {
    expect(resolveAppOrigin({}, { NODE_ENV: "development" })).toBe(
      "http://localhost:5173",
    );
    expect(resolveAppOrigin({}, { NODE_ENV: "production" })).toBeNull();
  });

  it("sets Secure cookies for an explicit HTTPS origin", () => {
    expect(
      authCookieOptionsFor({ NEXT_PUBLIC_APP_URL: "https://configured.example" }),
    ).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
    });
  });

  it("does not set Secure for an explicit HTTP origin, including production", () => {
    expect(
      authCookieOptionsFor({
        NEXT_PUBLIC_APP_URL: "http://localhost:5173",
        NODE_ENV: "production",
      }).secure,
    ).toBe(false);
  });

  it("sets Secure in production when no valid explicit origin exists", () => {
    expect(authCookieOptionsFor({ NODE_ENV: "production" }).secure).toBe(true);
  });

  it("does not set Secure in development when no explicit origin exists", () => {
    expect(authCookieOptionsFor({ NODE_ENV: "development" }).secure).toBe(false);
  });
});
