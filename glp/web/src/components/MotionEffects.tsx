"use client";

import { useEffect } from "react";

/** Decorative effects follow the pointer without rerendering the application. */
export function MotionEffects() {
  useEffect(() => {
    const enabled = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    let card: HTMLElement | null = null;
    let action: HTMLElement | null = null;

    function clear() {
      card?.removeAttribute("data-pointer");
      action?.style.removeProperty("--magnet-x");
      action?.style.removeProperty("--magnet-y");
      card = action = null;
    }

    function move(event: PointerEvent) {
      if (!enabled.matches || event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
      const nextCard = event.target.closest<HTMLElement>(".motion-sheen");
      const nextAction = event.target.closest<HTMLElement>(".motion-magnetic");
      if (nextCard !== card || nextAction !== action) {
        clear();
        card = nextCard;
        action = nextAction;
      }
      cancelAnimationFrame(frame);
      if (!card && !action) return;
      frame = requestAnimationFrame(() => {
        const cardRect = card?.getBoundingClientRect();
        const actionRect = action?.getBoundingClientRect();
        if (card && cardRect) {
          card.style.setProperty("--sheen-x", `${event.clientX - cardRect.left}px`);
          card.style.setProperty("--sheen-y", `${event.clientY - cardRect.top}px`);
          card.setAttribute("data-pointer", "");
        }
        if (action && actionRect) {
          const clamp = (n: number) => Math.max(-3, Math.min(3, n));
          action.style.setProperty("--magnet-x", `${clamp((event.clientX - actionRect.x - actionRect.width / 2) * 0.055)}px`);
          action.style.setProperty("--magnet-y", `${clamp((event.clientY - actionRect.y - actionRect.height / 2) * 0.09)}px`);
        }
      });
    }

    function reset() {
      cancelAnimationFrame(frame);
      clear();
    }

    function leave(event: PointerEvent) {
      if (!event.relatedTarget) reset();
    }

    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", leave, { passive: true });
    enabled.addEventListener("change", reset);
    window.addEventListener("blur", reset);
    return () => {
      reset();
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", leave);
      enabled.removeEventListener("change", reset);
      window.removeEventListener("blur", reset);
    };
  }, []);
  return null;
}
