"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { resolveAppOrigin } from "../../lib/app-origin";
import { createClient } from "../../lib/supabase/server";

export type AuthFormState = { message: string; ok?: boolean };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function credentials(
  formData: FormData,
): { error: string } | { email: string; password: string } {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!EMAIL_PATTERN.test(email)) {
    return { error: "Introduce una dirección de correo válida." };
  }
  if (password.length < 8 || password.length > 128) {
    return { error: "La contraseña debe tener entre 8 y 128 caracteres." };
  }
  return { email, password };
}

async function configuredClient() {
  return createClient();
}

async function requestAppOrigin(): Promise<string | null> {
  const requestHeaders = await headers();
  return resolveAppOrigin({
    origin: requestHeaders.get("origin"),
    forwardedHost: requestHeaders.get("x-forwarded-host"),
    host: requestHeaders.get("host"),
  });
}

export async function signUp(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = credentials(formData);
  if ("error" in parsed) return { message: parsed.error };
  const appOrigin = await requestAppOrigin();
  if (!appOrigin) {
    return { message: "No se pudo validar el origen de la solicitud." };
  }
  const supabase = await configuredClient();
  if (!supabase) return { message: "La autenticación local no está configurada." };

  const { error } = await supabase.auth.signUp({
    email: parsed.email,
    password: parsed.password,
    options: {
      emailRedirectTo: `${appOrigin}/auth/confirm?next=/cuenta`,
    },
  });
  if (error) {
    return {
      message:
        error.code === "user_already_exists"
          ? "No se pudo crear la cuenta con esos datos."
          : "No se pudo completar el registro. Revisa los datos e inténtalo de nuevo.",
    };
  }
  return {
    ok: true,
    message: "Revisa el correo local y confirma la dirección para iniciar sesión.",
  };
}

export async function signIn(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = credentials(formData);
  if ("error" in parsed) return { message: parsed.error };
  const supabase = await configuredClient();
  if (!supabase) return { message: "La autenticación local no está configurada." };

  const { error } = await supabase.auth.signInWithPassword(parsed);
  if (error) {
    return {
      message:
        error.code === "email_not_confirmed"
          ? "Confirma primero tu dirección desde el correo local."
          : "Correo o contraseña incorrectos.",
    };
  }
  revalidatePath("/", "layout");
  redirect("/cuenta/seguridad");
}

export async function signOut() {
  const supabase = await configuredClient();
  if (supabase) await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/cuenta?mensaje=sesion-cerrada");
}

export async function requestPasswordReset(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    return { message: "Introduce una dirección de correo válida." };
  }
  const appOrigin = await requestAppOrigin();
  if (!appOrigin) {
    return { message: "No se pudo validar el origen de la solicitud." };
  }
  const supabase = await configuredClient();
  if (!supabase) return { message: "La autenticación local no está configurada." };

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appOrigin}/auth/confirm?next=/cuenta/restablecer`,
  });
  if (error) {
    return { message: "No se pudo solicitar el restablecimiento. Inténtalo más tarde." };
  }
  return {
    ok: true,
    message:
      "Si existe una cuenta con ese correo, recibirás un enlace en el correo local.",
  };
}

export async function updatePassword(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("passwordConfirmation") ?? "");
  if (password.length < 8 || password.length > 128) {
    return { message: "La contraseña debe tener entre 8 y 128 caracteres." };
  }
  if (password !== confirmation) {
    return { message: "Las contraseñas no coinciden." };
  }
  const supabase = await configuredClient();
  if (!supabase) return { message: "La autenticación local no está configurada." };
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError || !claims?.claims?.sub) {
    return { message: "El enlace ha caducado. Solicita uno nuevo." };
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { message: "No se pudo actualizar la contraseña." };
  const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
  if (signOutError) {
    return {
      message:
        "La contraseña se actualizó, pero no se pudo cerrar la sesión de recuperación. Cierra la sesión manualmente.",
    };
  }
  revalidatePath("/", "layout");
  redirect("/cuenta?mensaje=contrasena-actualizada");
}
