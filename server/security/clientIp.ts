import { headers } from "next/headers";

/** Lấy IP người gửi từ header proxy; trả về 127.0.0.1 khi không đọc được. */
export async function getClientIp(): Promise<string> {
  try {
    const headerList = await headers();
    return (
      headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      headerList.get("x-real-ip") ||
      "127.0.0.1"
    );
  } catch {
    return "127.0.0.1";
  }
}
