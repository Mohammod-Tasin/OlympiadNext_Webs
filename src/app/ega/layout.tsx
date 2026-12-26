import type { Metadata } from "next";
import { EgaAuthProvider } from "@/lib/auth/EgaAuthProvider";
import { EgaHeader } from "@/components/ega/EgaHeader";
import { EgaFooter } from "@/components/ega/EgaFooter";
import { SupportFab } from "@/components/support/SupportFab";
import { EGA_SUPPORT } from "@/config/support";
import { EGA } from "@/config/ega";

export const metadata: Metadata = {
  title: { default: `${EGA.name} ${EGA.byline}`, template: `%s | ${EGA.name}` },
  description: `${EGA.examTitle} (${EGA.examTitleBn}) — Class 9 & 10. Online registration, roll number and admit card.`,
  icons: { icon: EGA.logo },
};

/** ega.shikhor.net: phone sign-in, EGA header and footer, EGA help line. */
export default function EgaLayout({ children }: { children: React.ReactNode }) {
  return (
    <EgaAuthProvider>
      <div className="flex min-h-screen flex-col bg-[#f7f8fb]">
        <EgaHeader />
        <main className="flex-1">{children}</main>
        <EgaFooter />
      </div>
      <SupportFab line={EGA_SUPPORT} waText="আসসালামু আলাইকুম, EGA বৃত্তি পরীক্ষা সম্পর্কে জানতে চাই।" />
    </EgaAuthProvider>
  );
}
