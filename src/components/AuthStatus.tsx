"use client";

import { CircleUserRound, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

export type AuthStatusValue = {
  configured: boolean;
  authenticated: boolean;
  userId: string | null;
  email: string | null;
};

export function AuthStatus({ value }: { value?: AuthStatusValue | null }) {
  const [fetchedStatus, setFetchedStatus] = useState<AuthStatusValue | null>(null);
  const status = value === undefined ? fetchedStatus : value;
  useEffect(() => {
    if (value !== undefined) return;
    const controller = new AbortController();
    void fetch("/api/auth/status", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error("auth status unavailable");
        return response.json() as Promise<AuthStatusValue>;
      })
      .then(setFetchedStatus)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setFetchedStatus({
          configured: true,
          authenticated: false,
          userId: null,
          email: null,
        });
      });
    return () => controller.abort();
  }, [value]);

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
