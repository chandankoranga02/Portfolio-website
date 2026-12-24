"use client";

import { usePathname } from "next/navigation";
import SplashCursor from "./SplashCursor";

const HIDDEN_PREFIXES = ["/console", "/cms", "/terminal"];

export default function PublicSplashCursor() {
  const pathname = usePathname() || "";
  const isInternalRoute = HIDDEN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isInternalRoute) return null;

  return (
    <SplashCursor
      DENSITY_DISSIPATION={3.5}
      VELOCITY_DISSIPATION={4.5}
      PRESSURE={0.25}
      CURL={29}
      SPLAT_RADIUS={0.18}
      SPLAT_FORCE={14500}
      COLOR_UPDATE_SPEED={10}
      SHADING={false}
      RAINBOW_MODE
      COLOR="#A855F7"
    />
  );
}
