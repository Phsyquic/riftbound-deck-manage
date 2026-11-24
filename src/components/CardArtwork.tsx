import { useEffect, useRef, useState } from "react";
import { ImageOff } from "lucide-react";
import type { Card } from "../models/types";
import { loadCardImage } from "../services/images";

export function CardArtwork({ card, name }: { card?: Card; name: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [source, setSource] = useState("");
  const [status, setStatus] = useState("Cargando imagen…");
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    if (container.current) observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    setSource("");
    if (!visible || !card?.imageUrl) return;
    let disposed = false;
    let objectUrl: string | undefined;
    setStatus("Cargando imagen…");
    void loadCardImage(card.imageUrl, card.printingId)
      .then((result) => {
        if (disposed) return;
        objectUrl = URL.createObjectURL(result.blob);
        setSource(objectUrl);
        setStatus(
          result.cached
            ? "Disponible sin conexión"
            : "Imagen sin guardar en este navegador",
        );
      })
      .catch(() => {
        if (disposed) return;
        // Some providers allow <img> but not CORS downloads. Still show the card,
        // explicitly indicating that it has not been stored for offline use.
        setSource(card.imageUrl!);
        setStatus("Imagen online · no guardada sin conexión");
      });
    return () => {
      disposed = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [card?.imageUrl, card?.printingId, visible]);
  return (
    <div
      ref={container}
      className={`card-artwork ${card?.type === "Battlefield" ? "landscape" : ""}`}
    >
      {source ? (
        <img
          src={source}
          alt={name}
          title={status}
          referrerPolicy="no-referrer"
          onError={() => {
            setSource("");
            setStatus("Imagen no disponible");
          }}
        />
      ) : (
        <div className="artwork-placeholder">
          <ImageOff size={28} />
          <strong>{name}</strong>
          <span>
            {!card
              ? "Carta sin reconocer"
              : !card.imageUrl
                ? "Sin ilustración en el catálogo local"
                : status}
          </span>
        </div>
      )}
    </div>
  );
}
