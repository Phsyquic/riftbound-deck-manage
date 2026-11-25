import ResetRequestForm from "./reset-request-form";

export const dynamic = "force-dynamic";

export default function RecoverPage() {
  return (
    <main className="auth-page">
      <section className="panel auth-panel">
        <h1>Recuperar contraseña</h1>
        <p className="muted">El enlace se enviará al servicio de correo de Supabase local.</p>
        <ResetRequestForm />
        <a className="auth-help" href="/cuenta">Volver al inicio de sesión</a>
      </section>
    </main>
  );
}
