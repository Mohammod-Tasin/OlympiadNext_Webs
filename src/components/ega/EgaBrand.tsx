import Image from "next/image";
import Link from "next/link";
import { EGA } from "@/config/ega";
import { cn } from "@/lib/utils/cn";

/** "Education Grower Association by Shikhor" lockup used across the EGA site. */
export function EgaBrand({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <Link href="/" className={cn("flex items-center gap-3", className)} aria-label={`${EGA.name} ${EGA.byline} — home`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-sm ring-2 ring-medal-500/50">
        <Image src={EGA.logo} alt="" width={40} height={40} className="h-full w-full object-contain" priority />
      </span>
      <span className="leading-tight">
        <span className={cn("block text-[15px] font-bold tracking-tight sm:text-base", light ? "text-white" : "text-olympiad-900")}>
          {EGA.name}
        </span>
        <span className={cn("flex items-center gap-1 text-xs font-medium", light ? "text-medal-500" : "text-medal-700")}>
          <Image src="/logo-transparent.png" alt="" width={14} height={14} className="h-3.5 w-3.5 object-contain" />
          {EGA.byline}
        </span>
      </span>
    </Link>
  );
}
