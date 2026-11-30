import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { logger } from "@/server/services/logger";

/**
 * Môi trường serverless (Vercel) có ổ đĩa chỉ đọc và không giữ tệp giữa các lần chạy,
 * nên chỉ cho phép lưu vào public/uploads khi chạy trên máy chủ thường hoặc localhost.
 */
function canUseLocalStorage(): boolean {
  return !process.env.VERCEL;
}

function getSupabaseConfig() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "genlcdp-uploads";
  return url && serviceKey ? { url, serviceKey, bucket } : null;
}

export class FileStorageError extends Error {}

/**
 * Lưu tệp vào Supabase Storage nếu đã cấu hình, ngược lại lưu vào public/uploads (chỉ ngoài serverless).
 * @param objectPath đường dẫn tương đối đã được làm sạch, ví dụ "avatars/a.png" hoặc "123_file.pdf"
 * @returns URL công khai của tệp
 */
export async function storeFile(buffer: Buffer, objectPath: string, contentType: string): Promise<string> {
  const supabase = getSupabaseConfig();

  if (supabase) {
    try {
      const res = await fetch(`${supabase.url}/storage/v1/object/${supabase.bucket}/${objectPath}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${supabase.serviceKey}`,
          "Content-Type": contentType,
        },
        body: new Uint8Array(buffer),
        signal: AbortSignal.timeout(20_000),
      });
      if (res.ok) {
        return `${supabase.url}/storage/v1/object/public/${supabase.bucket}/${objectPath}`;
      }
      logger.warn("Supabase Storage từ chối tệp tải lên", { status: res.status, objectPath });
    } catch (error) {
      logger.warn("Không kết nối được Supabase Storage", { error: String(error) });
    }
  }

  if (!canUseLocalStorage()) {
    throw new FileStorageError(
      supabase
        ? "Không thể lưu tệp lên kho lưu trữ đám mây. Vui lòng thử lại sau."
        : "Máy chủ chưa cấu hình kho lưu trữ tệp. Vui lòng liên hệ quản trị viên."
    );
  }

  const filePath = path.join(process.cwd(), "public", "uploads", ...objectPath.split("/"));
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, buffer);
  return `/uploads/${objectPath}`;
}
