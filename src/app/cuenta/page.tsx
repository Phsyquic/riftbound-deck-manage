import AuthForm from "./auth-form";
import { getVerifiedIdentity } from "../../lib/auth";
import { getSupabasePublicConfig } from "../../lib/supabase/config";

export const dynamic = "force-dynamic";

const messages: Record<string, string> = {
  "correo-confirmado": "Correo confirmado. Ya puedes usar tu cuenta.",
  "contrasena-actualizada":
    "Contraseña actualizada correctamente. Inicia sesión con tu nueva contraseña.",
  "sesion-cerrada": "La sesión se ha cerrado. Tu colección local no se ha modificado.",
  "sesion-caducada": "La sesión ha caducado. Inicia sesión de nuevo.",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ mensaje?: string }>;
}) {
  const [{ mensaje }, identity] = await Promise.all([
    searchParams,
    getVerifiedIdentity(),
  ]);
  const configured = getSupabasePublicConfig() !== null;

  return (
    <main className="auth-page">
      <a className="brand auth-brand" href="/biblioteca">
        RIFTBOUND <small>DECK MANAGER</small>
      </a>
      {mensaje && messages[mensaje] && (
        <div className="notice success" role="status">{messages[mensaje]}</div>
      )}
      {!configured ? (
        <section className="panel auth-panel">
          <h1>Modo local disponible</h1>
          <p>
            Supabase Auth no está configurado. Puedes seguir usando toda la
            biblioteca local sin registrarte.
          </p>
          <a className="button-link primary" href="/biblioteca">Volver a mi biblioteca</a>
        </section>
      ) : identity ? (
        <section className="panel auth-panel">
          <span className="eyebrow">SESIÓN VERIFICADA</span>
          <h1>Tu cuenta</h1>
          <p>Has iniciado sesión como <strong>{identity.email ?? "usuario confirmado"}</strong>.</p>
          <p className="muted">
            Mientras la sesión esté activa, la aplicación usa tu colección
            remota privada. Tus mazos locales permanecen separados en este
            navegador y no se suben automáticamente.
          </p>
          <div className="stack-actions">
            <a className="button-link" href="/cuenta/seguridad">Ver sesión protegida</a>
            <a className="button-link" href="/biblioteca">Abrir colección remota</a>
          </div>
        </section>
      ) : (
        <AuthForm />
      )}
    </main>
  );
}
