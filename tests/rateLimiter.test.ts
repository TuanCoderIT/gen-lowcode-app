import { describe, expect, it } from "vitest";
import { checkAiRateLimit, checkRateLimit } from "@/server/security/rateLimiter";

describe("checkRateLimit", () => {
  it("cho phép đủ số lượt rồi chặn lượt tiếp theo", () => {
    const key = `test_${Math.random()}`;
    for (let i = 0; i < 3; i += 1) {
      expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimit(key, 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
  it("mỗi khóa có bộ đếm riêng", () => {
    const a = `test_a_${Math.random()}`;
    const b = `test_b_${Math.random()}`;
    expect(checkRateLimit(a, 1, 60_000).allowed).toBe(true);
    expect(checkRateLimit(a, 1, 60_000).allowed).toBe(false);
    expect(checkRateLimit(b, 1, 60_000).allowed).toBe(true);
  });
});

describe("checkAiRateLimit", () => {
  it("trả về thông báo tiếng Việt khi vượt giới hạn", () => {
    const userId = `user_${Math.random()}`;
    expect(checkAiRateLimit(userId, 2)).toBeNull();
    expect(checkAiRateLimit(userId, 2)).toBeNull();
    expect(checkAiRateLimit(userId, 2)).toMatch(/Vui lòng chờ \d+ giây/);
  });
});
