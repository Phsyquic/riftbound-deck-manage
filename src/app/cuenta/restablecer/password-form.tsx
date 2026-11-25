"use client";

import { useActionState } from "react";
import { updatePassword } from "../actions";

export default function PasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, { message: "" });
  return (
    <form action={action}>
      <label htmlFor="new-password">Nueva contraseña</label>
      <input id="new-password" name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" required />
      <label htmlFor="new-password-confirmation">Repite la contraseña</label>
      <input id="new-password-confirmation" name="passwordConfirmation" type="password" minLength={8} maxLength={128} autoComplete="new-password" required />
      {state.message && (
        <p className={`auth-message ${state.ok ? "success" : "error"}`} role={state.ok ? "status" : "alert"}>{state.message}</p>
      )}
      <button className="primary full" disabled={pending}>{pending ? "Actualizando…" : "Guardar contraseña"}</button>
    </form>
  );
}
