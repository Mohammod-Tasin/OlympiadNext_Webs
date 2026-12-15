import { EGA } from "@/config/ega";
import { cn } from "@/lib/utils/cn";

/**
 * Same-origin link with `download`, so desktop and phone browsers save the
 * PDF straight to Downloads under its Bangla name; the server also sends
 * Content-Disposition: attachment for anyone who opens the URL directly.
 */
export function SyllabusDownloadButton({ className, label = "সিলেবাস ডাউনলোড" }: { className?: string; label?: string }) {
  return (
    <a
      href={EGA.syllabus.href}
      download={EGA.syllabus.fileName}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full bg-medal-500 px-6 py-3 text-base font-bold text-olympiad-900 shadow-lg shadow-medal-500/30 transition hover:-translate-y-0.5 hover:bg-medal-700 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-medal-500/40",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
        <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
      <span className="rounded-full bg-black/10 px-2 py-0.5 text-xs font-semibold">PDF</span>
    </a>
  );
}
