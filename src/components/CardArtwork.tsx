import { useEffect, useRef, useState } from "react";
import { ImageOff } from "lucide-react";
import type { Card } from "../models/types";
import { loadCachedCardImage, loadCardImage } from "../services/images";
import { CARD_PROVIDER_ENABLED } from "../config/card-provider";

export function onlineArtworkFallback(
  imageUrl: string,
  providerEnabled = CARD_PROVIDER_ENABLED,
): { source: string; status: string } {
  return providerEnabled
    ? {
        source: imageUrl,
        status: "Imagen online · no guardada sin conexión",
      }
    : {
        source: "",
        status: "Proveedor de imágenes desactivado · solo caché local",
      };
}

export function CardArtwork({
  card,
  name,
  remoteLoad = true,
}: {
  card?: Card;
  name: string;
  /** Visual deck thumbnails read IndexedDB only; previews request on demand. */
  remoteLoad?: boolean;
}) {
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
    void (remoteLoad
      ? loadCardImage(card.imageUrl, card.printingId)
      : loadCachedCardImage(card.imageUrl))
      .then((result) => {
        if (disposed) return;
        if (!result) {
          setStatus("IlustraciÃ³n disponible al abrir la vista previa");
          return;
        }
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
        // Keep the direct <img> fallback only while the provider is enabled.
        // Withdrawing the provider must never turn a failed bounded download
        // into an untracked browser request to the original remote URL.
        const fallback = remoteLoad
          ? onlineArtworkFallback(card.imageUrl!)
          : { source: "", status: "IlustraciÃ³n disponible al abrir la vista previa" };
        setSource(fallback.source);
        setStatus(fallback.status);
      });
    return () => {
      disposed = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [card?.imageUrl, card?.printingId, remoteLoad, visible]);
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
