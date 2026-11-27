import { useEffect, useRef, useState } from "react";
import { ImageOff } from "lucide-react";
import type { Card } from "../models/types";
import { invalidateCachedCardImage, loadCachedCardImage, loadCardImage } from "../services/images";
import { CARD_PROVIDER_ENABLED } from "../config/card-provider";

export function onlineArtworkFallback(imageUrl: string, providerEnabled = CARD_PROVIDER_ENABLED): { source: string; status: string } {
  return providerEnabled
    ? { source: imageUrl, status: "Imagen online · no guardada sin conexión" }
    : { source: "", status: "Proveedor de imágenes desactivado · solo caché local" };
}

export function CardArtwork({ card, name, remoteLoad = true }: { card?: Card; name: string; /** Visual deck thumbnails read IndexedDB only; previews request on demand. */ remoteLoad?: boolean; }) {
  const container = useRef<HTMLDivElement>(null);
  const objectUrl = useRef<string | undefined>(undefined);
  const [visible, setVisible] = useState(false);
  const [source, setSource] = useState("");
  const [status, setStatus] = useState("Cargando imagen…");
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  function releaseObjectUrl() {
    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = undefined;
    }
  }
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: "200px" });
    if (container.current) observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    setSource("");
    releaseObjectUrl();
    setFailed(false);
    if (!visible || !card?.imageUrl) return;
    let disposed = false;
    setStatus("Cargando imagen…");
    void (remoteLoad ? loadCardImage(card.imageUrl, card.printingId) : loadCachedCardImage(card.imageUrl))
      .then((result) => {
        if (disposed) return;
        if (!result) { setStatus("Ilustración disponible al abrir la vista previa"); return; }
        objectUrl.current = URL.createObjectURL(result.blob);
        setSource(objectUrl.current);
        setStatus(result.cached ? "Disponible sin conexión" : "Imagen sin guardar en este navegador");
      })
      .catch(() => {
        if (disposed) return;
        setSource("");
        setFailed(remoteLoad && CARD_PROVIDER_ENABLED);
        setStatus(remoteLoad ? "No se pudo cargar la imagen" : "Ilustración disponible al abrir la vista previa");
      });
    return () => { disposed = true; releaseObjectUrl(); };
  }, [card?.imageUrl, card?.printingId, remoteLoad, retry, visible]);
  return (
    <div ref={container} className={`card-artwork ${card?.type === "Battlefield" ? "landscape" : ""}`}>
      {source ? (
        <img src={source} alt={name} title={status} referrerPolicy="no-referrer" onError={() => {
          releaseObjectUrl();
          setSource("");
          setStatus("Imagen no disponible");
          setFailed(remoteLoad && CARD_PROVIDER_ENABLED);
          if (card?.imageUrl) void invalidateCachedCardImage(card.imageUrl);
        }} />
      ) : (
        <div className="artwork-placeholder">
          <ImageOff size={28} />
          <strong>{name}</strong>
          <span>{!card ? "Carta sin reconocer" : !card.imageUrl ? "Sin ilustración en el catálogo local" : status}</span>
          {failed && <button type="button" onClick={() => setRetry((value) => value + 1)}>Reintentar imagen</button>}
        </div>
      )}
    </div>
  );
}
