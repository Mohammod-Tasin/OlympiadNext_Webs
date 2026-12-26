import type { Metadata } from "next";
import { Suspense } from "react";
import { EgaLoginClient } from "./EgaLoginClient";

export const metadata: Metadata = { title: "লগ ইন" };

export default function EgaLoginPage() {
  return (
    <Suspense fallback={null}>
      <EgaLoginClient />
    </Suspense>
  );
}
