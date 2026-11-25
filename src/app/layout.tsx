import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../styles.css";

export const metadata: Metadata = {
  title: "Riftbound Deck Manager",
  description:
    "Tu biblioteca privada de mazos de Riftbound. Importa, revisa y organiza tus decklists en modo local o remoto.",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = { themeColor: "#101319" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>
        <div id="root">{children}</div>
      </body>
    </html>
  );
}
