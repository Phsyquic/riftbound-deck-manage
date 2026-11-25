"use client";

import { CircleUserRound, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

type Status = {
  configured: boolean;
  authenticated: boolean;
  email: string | null;
};

export function AuthStatus() {
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/auth/status", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error("auth status unavailable");
        return response.json() as Promise<Status>;
      })
      .then(setStatus)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setStatus({ configured: true, authenticated: false, email: null });
      });
    return () => controller.abort();
  }, []);

  return (
    <a className="auth-status" href="/cuenta" aria-label="Abrir cuenta">
      {status === null ? (
        <><LoaderCircle className="spin" size={16} /> Comprobando sesión…</>
      ) : status.authenticated ? (
        <><CircleUserRound size={16} /> {status.email ?? "Sesión activa"}</>
      ) : (
        <><CircleUserRound size={16} /> {status.configured ? "Iniciar sesión" : "Modo local"}</>
      )}
    </a>
  );
}
