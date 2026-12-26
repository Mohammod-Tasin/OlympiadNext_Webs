"use client";

import { EgaGuard } from "@/components/ega/EgaGuard";
import { AdmitCards } from "@/app/(shikhor)/admit-card/AdmitCardClient";
import { EGA_SUPPORT } from "@/config/support";

/** Target of the "admit card ready" SMS: sign in if needed, then the card
 * downloads by itself when there is exactly one. */
export default function EgaAdmitCardPage() {
  return (
    <EgaGuard>
      <AdmitCards help={EGA_SUPPORT} />
    </EgaGuard>
  );
}
