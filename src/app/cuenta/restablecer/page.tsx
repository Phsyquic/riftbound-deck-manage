import { getVerifiedIdentity } from "../../../lib/auth";
import PasswordForm from "./password-form";

export const dynamic = "force-dynamic";

export default async function UpdatePasswordPage() {
  const identity = await getVerifiedIdentity();
  return (
    <main className="auth-page">
      <section className="panel auth-panel">
        <h1>Nueva contraseña</h1>
        {identity ? (
          <PasswordForm />
        ) : (
          <div className="notice error" role="alert">
            El enlace no es válido o ha caducado. Solicita uno nuevo.
          </div>
        )}
        <a className="auth-help" href="/cuenta/recuperar">Solicitar otro enlace</a>
      </section>
    </main>
  );
}
