"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "../actions";

export default function ResetRequestForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, { message: "" });
  return (
    <form action={action}>
      <label htmlFor="reset-email">Correo electrónico</label>
      <input id="reset-email" name="email" type="email" autoComplete="email" required />
      {state.message && (
        <p className={`auth-message ${state.ok ? "success" : "error"}`} role={state.ok ? "status" : "alert"}>
          {state.message}
        </p>
      )}
      <button className="primary full" disabled={pending}>
        {pending ? "Enviando…" : "Enviar enlace de recuperación"}
      </button>
    </form>
  );
}
