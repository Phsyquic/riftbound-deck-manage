import { afterEach, describe, expect, it, vi } from "vitest";

const { getClaims, redirect, revalidatePath, signOut, updateUser } = vi.hoisted(
  () => ({
    getClaims: vi.fn(),
    redirect: vi.fn(),
    revalidatePath: vi.fn(),
    signOut: vi.fn(),
    updateUser: vi.fn(),
  }),
);

vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("../src/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getClaims, signOut, updateUser },
  })),
}));

import { updatePassword } from "../src/app/cuenta/actions";

afterEach(() => {
  vi.clearAllMocks();
});

function passwordForm(password = "Synthetic-New-Password-2!") {
  const formData = new FormData();
  formData.set("password", password);
  formData.set("passwordConfirmation", password);
  return formData;
}

describe("password recovery completion", () => {
  it("closes only the recovery session and redirects to login after success", async () => {
    getClaims.mockResolvedValue({
      data: { claims: { sub: "synthetic-user" } },
      error: null,
    });
    updateUser.mockResolvedValue({ error: null });
    signOut.mockResolvedValue({ error: null });

    await updatePassword({ message: "" }, passwordForm());

    expect(updateUser).toHaveBeenCalledWith({
      password: "Synthetic-New-Password-2!",
    });
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(updateUser.mock.invocationCallOrder[0]).toBeLessThan(
      signOut.mock.invocationCallOrder[0] ?? 0,
    );
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(redirect).toHaveBeenCalledWith(
      "/cuenta?mensaje=contrasena-actualizada",
    );
  });

  it("does not sign out or redirect when the password update fails", async () => {
    getClaims.mockResolvedValue({
      data: { claims: { sub: "synthetic-user" } },
      error: null,
    });
    updateUser.mockResolvedValue({ error: new Error("synthetic failure") });

    const result = await updatePassword({ message: "" }, passwordForm());

    expect(result).toEqual({ message: "No se pudo actualizar la contraseña." });
    expect(signOut).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("does not report or redirect as success when recovery sign-out fails", async () => {
    getClaims.mockResolvedValue({
      data: { claims: { sub: "synthetic-user" } },
      error: null,
    });
    updateUser.mockResolvedValue({ error: null });
    signOut.mockResolvedValue({ error: new Error("synthetic failure") });

    const result = await updatePassword({ message: "" }, passwordForm());

    expect(result).toEqual({
      message:
        "La contraseña se actualizó, pero no se pudo cerrar la sesión de recuperación. Cierra la sesión manualmente.",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });
});
