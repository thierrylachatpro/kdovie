"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

// Fenêtres en « feuille » sur mobile (réservation, cotisation, virement) :
// - glisser la poignée vers le bas ferme la fenêtre (au-delà de 90 px, ou
//   d'un geste rapide), sinon elle revient en place ;
// - la page derrière ne défile plus tant que la fenêtre est ouverte.
// Sur ordinateur la poignée est masquée (sm:hidden), seul le blocage du
// défilement s'applique.
export function useFeuilleGlissable(onClose: () => void) {
  const [decalage, setDecalage] = useState(0);
  const [glisse, setGlisse] = useState(false);
  const depart = useRef<{ y: number; t: number } | null>(null);

  useEffect(() => {
    const precedent = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = precedent;
    };
  }, []);

  function terminer(y: number | null) {
    const debut = depart.current;
    depart.current = null;
    setGlisse(false);
    if (debut && y !== null) {
      const dy = y - debut.y;
      const vitesse = dy / Math.max(1, Date.now() - debut.t);
      if (dy > 90 || (dy > 30 && vitesse > 0.5)) {
        onClose();
        return;
      }
    }
    setDecalage(0);
  }

  const poigneeProps = {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      depart.current = { y: event.clientY, t: Date.now() };
      setGlisse(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      if (!depart.current) return;
      setDecalage(Math.max(0, event.clientY - depart.current.y));
    },
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      terminer(event.clientY);
    },
    onPointerCancel() {
      terminer(null);
    },
  };

  const feuilleStyle: CSSProperties = {
    transform: decalage > 0 ? `translateY(${decalage}px)` : undefined,
    transition: glisse ? "none" : "transform 200ms ease-out",
  };

  return { feuilleStyle, poigneeProps };
}

// Zone de prise de la poignée : assez grande pour le pouce, sans geste
// natif du navigateur (touch-none) pour ne pas faire défiler la page.
export function PoigneeFeuille(props: ReturnType<typeof useFeuilleGlissable>["poigneeProps"]) {
  return (
    <div
      {...props}
      aria-hidden="true"
      className="-mt-2 mb-2 flex h-8 w-full cursor-grab touch-none items-center justify-center active:cursor-grabbing sm:hidden"
    >
      <div className="h-1.25 w-11 rounded-full bg-[#E6CFB6]" />
    </div>
  );
}
