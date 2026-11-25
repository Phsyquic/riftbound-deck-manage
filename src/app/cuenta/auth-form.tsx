"use client";

import { useActionState, useState } from "react";
import {
  type AuthFormState,
  signIn,
  signUp,
} from "./actions";

const initialState: AuthFormState = { message: "" };

export default function AuthForm() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loginState, loginAction, loginPending] = useActionState(
    signIn,
    initialState,
  );
  const [registerState, registerAction, registerPending] = useActionState(
    signUp,
    initialState,
  );
  const state = mode === "login" ? loginState : registerState;
  const pending = mode === "login" ? loginPending : registerPending;

  return (
    <section className="panel auth-panel" aria-labelledby="auth-title">
      <div className="tabs" role="tablist" aria-label="Acceso a la cuenta">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          className={mode === "login" ? "active" : ""}
          onClick={() => setMode("login")}
        >
          Iniciar sesión
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          className={mode === "register" ? "active" : ""}
          onClick={() => setMode("register")}
        >
          Crear cuenta
        </button>
      </div>
      <h2 id="auth-title">
        {mode === "login" ? "Accede a tu cuenta" : "Crea una cuenta local"}
      </h2>
      <p className="muted">
        Tu colección de este navegador seguirá siendo local y no se vinculará a
        la cuenta.
      </p>
      <form action={mode === "login" ? loginAction : registerAction}>
        <label htmlFor="auth-email">Correo electrónico</label>
        <input id="auth-email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="auth-password">Contraseña</label>
        <input
          id="auth-password"
          name="password"
          type="password"
          minLength={8}
          maxLength={128}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
        />
        {state.message && (
          <p className={`auth-message ${state.ok ? "success" : "error"}`} role={state.ok ? "status" : "alert"}>
            {state.message}
          </p>
        )}
        <button className="primary full" disabled={pending}>
          {pending
            ? "Procesando…"
            : mode === "login"
              ? "Iniciar sesión"
              : "Registrarme"}
        </button>
      </form>
      <a className="auth-help" href="/cuenta/recuperar">
        He olvidado mi contraseña
      </a>
    </section>
  );
}
