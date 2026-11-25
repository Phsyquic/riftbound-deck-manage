"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";

// The existing application uses navigator and IndexedDB. Load its entire
// module tree in the browser so neither rendering nor imports access them on SSR.
const App = dynamic(() => import("../App"), { ssr: false });

class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main>
        <h1>No se pudo abrir la aplicación</h1>
        <p>
          Comprueba que el navegador permite IndexedDB y recarga la página. Tus
          datos no se han borrado.
        </p>
        <button onClick={() => location.reload()}>Reintentar</button>
      </main>
    ) : (
      this.props.children
    );
  }
}

export default function BrowserApp() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
