/**
 * In-memory sliding window rate limiter
 * Thích hợp cho môi trường Node.js / Serverless instance để chống spam flood.
 */

interface RateLimitRecord {
  timestamps: number[];
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// Định kỳ dọn dẹp các IP không còn hoạt động mỗi 5 phút để tránh rò rỉ bộ nhớ
if (typeof setInterval !== "undefined") {
  const CLEANUP_INTERVAL = 5 * 60 * 1000;
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of rateLimitStore.entries()) {
      record.timestamps = record.timestamps.filter((ts) => now - ts < 10 * 60 * 1000);
      if (record.timestamps.length === 0) {
        rateLimitStore.delete(key);
      }
    }
  }, CLEANUP_INTERVAL).unref?.();
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Giới hạn số lượt gọi AI của mỗi người dùng (chung cho mọi tính năng AI) để bảo vệ quota Gemini.
 * Trả về thông báo lỗi tiếng Việt khi vượt giới hạn, ngược lại trả về null.
 */
export function checkAiRateLimit(userId: string, maxRequests = 10, windowMs = 60000): string | null {
  const result = checkRateLimit(`ai_${userId}`, maxRequests, windowMs);
  return result.allowed
    ? null
    : `Bạn đã dùng tính năng AI quá nhiều trong thời gian ngắn. Vui lòng chờ ${result.retryAfterSeconds} giây rồi thử lại.`;
}

/**
 * Kiểm tra giới hạn tần suất theo khóa (IP, người dùng...). Khung thời gian tối đa 10 phút
 * vì bộ dọn dẹp định kỳ xóa mốc thời gian cũ hơn 10 phút.
 * Lưu trong bộ nhớ tiến trình: mỗi instance serverless có bộ đếm riêng.
 * @param identifier IP hoặc client key
 * @param maxRequests Số lượt tối đa cho phép trong khung thời gian (mặc định 5 lượt)
 * @param windowMs Khung thời gian tính bằng ms (mặc định 60.000ms = 1 phút)
 */
export function checkPublicFormRateLimit(
  identifier: string,
  maxRequests = 5,
  windowMs = 60000
): RateLimitResult {
  return checkRateLimit(identifier, maxRequests, windowMs);
}

export function checkRateLimit(
  identifier: string,
  maxRequests = 5,
  windowMs = 60000
): RateLimitResult {
  const now = Date.now();
  const safeKey = identifier.trim() || "anonymous";

  let record = rateLimitStore.get(safeKey);
  if (!record) {
    record = { timestamps: [] };
    rateLimitStore.set(safeKey, record);
  }

  // Lọc bỏ các timestamp nằm ngoài khung thời gian trượt
  record.timestamps = record.timestamps.filter((ts) => now - ts < windowMs);

  if (record.timestamps.length >= maxRequests) {
    const oldest = record.timestamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  // Thêm lần gửi hiện tại
  record.timestamps.push(now);

  return {
    allowed: true,
    remaining: maxRequests - record.timestamps.length,
    retryAfterSeconds: 0,
  };
}

