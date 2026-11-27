"use client";

import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import type { Card } from "../models/types";
import { CardArtwork } from "./CardArtwork";

type TriggerProps = {
  ref?: Ref<HTMLElement>;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onKeyDown?: (event: React.KeyboardEvent) => void;
  onClick?: (event: React.MouseEvent) => void;
  "aria-describedby"?: string;
  "aria-controls"?: string;
  "aria-expanded"?: boolean;
};

function previewPosition(anchor: DOMRect) {
  const padding = 12;
  const width = Math.min(420, window.innerWidth - padding * 2);
  const estimatedHeight = Math.min(620, window.innerHeight - padding * 2);
  const placeRight = anchor.right + width + padding <= window.innerWidth;
  const left = placeRight
    ? anchor.right + padding
    : Math.max(padding, anchor.left - width - padding);
  const top = Math.min(
    Math.max(padding, anchor.top),
    window.innerHeight - estimatedHeight - padding,
  );
  return { left, top, width };
}

/** A non-layout preview for a recognised catalogue card. */
export function CardPreview({
  card,
  name,
  children,
}: {
  card?: Card;
  name: string;
  children: ReactNode;
}) {
  const anchor = useRef<HTMLElement | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 12, top: 12, width: 320 });
  const id = useId();

  const close = useCallback((restoreFocus = false) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  }, []);
  const place = useCallback(() => {
    if (anchor.current) setPosition(previewPosition(anchor.current.getBoundingClientRect()));
  }, []);
  const show = useCallback(() => {
    if (!card) return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
    place();
    setOpen(true);
  }, [card, place]);
  const showAfterHover = useCallback(() => {
    if (!card || open) return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(show, 200);
  }, [card, open, show]);
  const closeAfterLeave = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => close(), 0);
  }, [close]);

  useEffect(() => {
    if (!open) return;
    const reposition = () => place();
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("keydown", escape);
    };
  }, [close, open, place]);
  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  if (!card || !isValidElement<TriggerProps>(children)) return <>{children}</>;
  const child = children as ReactElement<TriggerProps>;
  const original = child.props;
  const enhanced = cloneElement(child, {
    ref: (node: HTMLElement | null) => {
      anchor.current = node;
      trigger.current = node;
    },
    "aria-describedby": open ? id : original["aria-describedby"],
    "aria-controls": id,
    "aria-expanded": open,
    onPointerEnter: () => {
      original.onPointerEnter?.();
      showAfterHover();
    },
    onPointerLeave: () => {
      original.onPointerLeave?.();
      closeAfterLeave();
    },
    onFocus: () => {
      original.onFocus?.();
      show();
    },
    onBlur: () => {
      original.onBlur?.();
      closeAfterLeave();
    },
    onKeyDown: (event: React.KeyboardEvent) => {
      original.onKeyDown?.(event);
      if (event.key === "Escape") close(true);
    },
    onClick: (event: React.MouseEvent) => {
      original.onClick?.(event);
      if (!event.defaultPrevented) {
        if (open) close();
        else show();
      }
    },
  });
  return (
    <>
      {enhanced}
      {open &&
        createPortal(
          <div
            id={id}
            className="card-preview"
            role="tooltip"
            aria-label={`Vista previa de ${name}. Pulsa Escape para cerrar.`}
            style={position}
          >
            <CardArtwork card={card} name={name} />
          </div>,
          document.body,
        )}
    </>
  );
}
