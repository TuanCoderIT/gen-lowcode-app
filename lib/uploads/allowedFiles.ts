import type { AppSpec } from "@/lib/schemas/appSpecSchema";
import { getPublicFields, isPublicFormEnabled, isPublicFormExpired } from "@/lib/public-form/publicForm";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB

/**
 * Danh sách định dạng được phép tải lên, kèm Content-Type do máy chủ quyết định.
 * Không tin `file.type` của trình duyệt: tệp .png khai báo text/html vẫn được phục vụ là image/png.
 * Cố ý không có .html/.htm/.svg/.xml vì trình duyệt có thể chạy script trong các tệp đó.
 */
const ALLOWED_UPLOAD_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".zip": "application/zip",
};

export const ALLOWED_UPLOAD_EXTENSIONS = Object.keys(ALLOWED_UPLOAD_TYPES);

/** Trả về phần mở rộng (chữ thường) và Content-Type nếu tệp được phép, ngược lại trả về null. */
export function resolveUploadType(fileName: string): { ext: string; contentType: string } | null {
  const match = /\.[^./\\]+$/.exec(fileName.trim());
  if (!match) return null;
  const ext = match[0].toLowerCase();
  const contentType = ALLOWED_UPLOAD_TYPES[ext];
  return contentType ? { ext, contentType } : null;
}

/** Biểu mẫu công khai đang mở và có ít nhất một trường tệp công khai. */
export function allowsPublicFileUpload(spec: AppSpec, now = Date.now()): boolean {
  if (!isPublicFormEnabled(spec) || isPublicFormExpired(spec, now)) return false;
  return spec.entities
    .flatMap(getPublicFields)
    .some((field) => field.component === "FileUpload" || field.dataType === "file");
}
