/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // Serve the hero (and any future next/image asset) as AVIF where the
    // browser accepts it, falling back to WebP.
    formats: ["image/avif", "image/webp"],
  },
  // ega.shikhor.net is served by the /ega routes of this same app: any page
  // path on that host (no file extension, not a Next internal, not already
  // /ega) renders the matching /ega page while the browser keeps the short
  // URL. Done here rather than in src/proxy.ts because a proxy rewrite to
  // another path is re-run through the proxy with the server's own host.
  async rewrites() {
    const ega = [{ type: "host", value: "ega\\..+" }];
    return {
      beforeFiles: [
        { source: "/", has: ega, destination: "/ega" },
        { source: "/:path((?!_next/|ega/|ega$)[^.]*)", has: ega, destination: "/ega/:path" },
      ],
    };
  },
  async headers() {
    return [
      {
        // Downloadable documents save straight to the device (no in-browser
        // viewer), under a readable name even when the URL is opened directly.
        source: "/downloads/ega-5th-scholarship-syllabus.pdf",
        headers: [
          {
            key: "Content-Disposition",
            // filename*: "৫ম বৃত্তি পরীক্ষার সিলেবাস.pdf" (RFC 5987), ASCII fallback first.
            value: `attachment; filename="EGA-5th-Scholarship-Syllabus.pdf"; filename*=UTF-8''%E0%A7%AB%E0%A6%AE%20%E0%A6%AC%E0%A7%83%E0%A6%A4%E0%A7%8D%E0%A6%A4%E0%A6%BF%20%E0%A6%AA%E0%A6%B0%E0%A7%80%E0%A6%95%E0%A7%8D%E0%A6%B7%E0%A6%BE%E0%A6%B0%20%E0%A6%B8%E0%A6%BF%E0%A6%B2%E0%A7%87%E0%A6%AC%E0%A6%BE%E0%A6%B8.pdf`,
          },
          { key: "Cache-Control", value: "public, max-age=3600" },
        ],
      },
    ];
  },
};

export default nextConfig;
