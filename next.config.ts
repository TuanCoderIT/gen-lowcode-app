import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Tệp tối đa 4MB (MAX_UPLOAD_MB) cộng phần đầu multipart; Vercel giới hạn request ~4.5MB.
      bodySizeLimit: "4.5mb",
    },
  },
  async headers() {
    const baseHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ];
    return [
      {
        // Mọi trang trừ /embed chỉ được nhúng trong chính domain của ứng dụng
        source: "/((?!embed/).*)",
        headers: [...baseHeaders, { key: "Content-Security-Policy", value: "frame-ancestors 'self';" }],
      },
      {
        source: "/embed/:path*",
        headers: [...baseHeaders, { key: "Content-Security-Policy", value: "frame-ancestors *;" }],
      },
    ];
  },
};

export default nextConfig;
