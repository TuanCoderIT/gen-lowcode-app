import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { logger } from "@/server/services/logger";

export const dynamic = "force-dynamic";

/**
 * Kiểm tra máy chủ và kết nối cơ sở dữ liệu.
 * Vercel Cron gọi route này mỗi ngày (vercel.json) để dự án Supabase gói miễn phí
 * không bị tạm dừng vì không có truy cập; cũng dùng được cho dịch vụ giám sát uptime.
 */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", time: new Date().toISOString() });
  } catch (error) {
    logger.error("Health check: không kết nối được cơ sở dữ liệu", error);
    return NextResponse.json({ status: "error" }, { status: 503 });
  }
}
