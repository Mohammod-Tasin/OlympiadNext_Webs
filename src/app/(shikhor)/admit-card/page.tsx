import type { Metadata } from "next";
import { AdmitCardClient } from "./AdmitCardClient";

export const metadata: Metadata = {
  title: "Admit Card | Shikhor",
  description: "Download your Shikhor exam admit card.",
  robots: { index: false },
};

export default function AdmitCardPage() {
  return <AdmitCardClient />;
}
