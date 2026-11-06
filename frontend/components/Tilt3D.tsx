"use client";

import { useRef } from "react";
import type { CSSProperties, PointerEvent, ReactNode } from "react";

interface Tilt3DProps {
  children: ReactNode;
  className?: string;
  wrapperClassName?: string;
  maxTilt?: number; // degrees
  // Forwarded to the inner (rotating) card element -- for one-off inline
  // styling callers can't express as a Tailwind class, e.g. a border
  // color sourced from a JS constant rather than a static className.
  style?: CSSProperties;
}

// Real CSS 3D tilt, tracked from pointer position -- no canvas, no WebGL,
// no new dependency. Two nested elements on purpose: the outer one
// establishes the perspective (the "camera distance" children are
// projected through), the inner one is what actually rotates. Giving
// each card its own perspective wrapper (rather than one shared on the
// page) is what makes a whole row of independently-tilting cards look
// correct regardless of where they sit in the grid.
export default function Tilt3D({
  children,
  className = "",
  wrapperClassName = "",
  maxTilt = 8,
  style,
}: Tilt3DProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width; // 0..1 across the card
    const py = (e.clientY - rect.top) / rect.height;
    el.style.setProperty("--ry", `${(px - 0.5) * 2 * maxTilt}deg`);
    el.style.setProperty("--rx", `${(0.5 - py) * 2 * maxTilt}deg`);
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <div className={`tilt-perspective h-full ${wrapperClassName}`}>
      <div
        ref={ref}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        className={`tilt-card h-full ${className}`}
        style={style}
      >
        {children}
      </div>
    </div>
  );
}
