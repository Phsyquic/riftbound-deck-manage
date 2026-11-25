import { requireVerifiedIdentity } from "../../../lib/auth";
import { signOut } from "../actions";

export const dynamic = "force-dynamic";

export default async function ProtectedAccountPage() {
  const identity = await requireVerifiedIdentity();
  return (
    <main className="auth-page">
      <section className="panel auth-panel">
        <span className="eyebrow">ÁREA PROTEGIDA</span>
        <h1>Sesión activa</h1>
        <p>Identidad verificada en servidor para <strong>{identity.email ?? identity.id}</strong>.</p>
        <p className="muted">
          Esta página no contiene mazos. La biblioteca usa la colección remota
          privada de esta identidad mientras la sesión siga activa.
        </p>
        <form action={signOut}>
          <button className="primary full">Cerrar sesión</button>
        </form>
        <a className="auth-help" href="/biblioteca">Volver a la colección remota</a>
      </section>
    </main>
  );
}
