import { afterEach, describe, expect, it, vi } from "vitest";

const { requestHeaders, resetPasswordForEmail, signUp } = vi.hoisted(() => ({
  requestHeaders: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: requestHeaders }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("../src/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      resetPasswordForEmail,
      signUp,
    },
  })),
}));

import {
  requestPasswordReset,
  signUp as submitSignUp,
} from "../src/app/cuenta/actions";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

function headersFor(origin: string, forwardedHost?: string): Headers {
  const result = new Headers({ origin, host: "internal.example" });
  if (forwardedHost) result.set("x-forwarded-host", forwardedHost);
  return result;
}

describe("authentication callback origins", () => {
  it("uses the validated same-request origin for registration", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    requestHeaders.mockResolvedValue(
      headersFor("https://register-preview.example", "register-preview.example"),
    );
    signUp.mockResolvedValue({ error: null });
    const formData = new FormData();
    formData.set("email", "evaluation@example.test");
    formData.set("password", "synthetic-password");

    await submitSignUp({ message: "" }, formData);

    expect(signUp).toHaveBeenCalledWith({
      email: "evaluation@example.test",
      password: "synthetic-password",
      options: {
        emailRedirectTo:
          "https://register-preview.example/auth/confirm?next=/cuenta",
      },
    });
  });

  it("uses the validated same-request origin for password recovery", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    requestHeaders.mockResolvedValue(
      headersFor("https://recovery-preview.example", "recovery-preview.example"),
    );
    resetPasswordForEmail.mockResolvedValue({ error: null });
    const formData = new FormData();
    formData.set("email", "evaluation@example.test");

    await requestPasswordReset({ message: "" }, formData);

    expect(resetPasswordForEmail).toHaveBeenCalledWith(
      "evaluation@example.test",
      {
        redirectTo:
          "https://recovery-preview.example/auth/confirm?next=/cuenta/restablecer",
      },
    );
  });

  it("keeps the explicit configured override", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://configured.example");
    vi.stubEnv("NODE_ENV", "production");
    requestHeaders.mockResolvedValue(
      headersFor("https://request.example", "request.example"),
    );
    signUp.mockResolvedValue({ error: null });
    const formData = new FormData();
    formData.set("email", "evaluation@example.test");
    formData.set("password", "synthetic-password");

    await submitSignUp({ message: "" }, formData);

    expect(signUp.mock.calls[0]?.[0].options.emailRedirectTo).toBe(
      "https://configured.example/auth/confirm?next=/cuenta",
    );
  });

  it("rejects a mismatched forwarded host before calling Supabase", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    requestHeaders.mockResolvedValue(
      headersFor("https://preview.example", "spoofed.example"),
    );
    const formData = new FormData();
    formData.set("email", "evaluation@example.test");
    formData.set("password", "synthetic-password");

    const result = await submitSignUp({ message: "" }, formData);

    expect(result).toEqual({
      message: "No se pudo validar el origen de la solicitud.",
    });
    expect(signUp).not.toHaveBeenCalled();
  });
});
