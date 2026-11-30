import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/db/prisma", () => ({ prisma: {} }));

import { isInternalHostname, isPrivateIpAddress } from "@/lib/security/privateAddress";
import { isSafeWebhookUrl } from "@/server/services/triggerWebhook";

describe("isPrivateIpAddress", () => {
  it("chặn loopback, mạng riêng, link-local và metadata đám mây", () => {
    for (const ip of [
      "127.0.0.1",
      "10.1.2.3",
      "172.16.0.1",
      "172.31.255.255",
      "192.168.1.10",
      "169.254.169.254",
      "100.64.0.1",
      "0.0.0.0",
      "255.255.255.255",
      "::1",
      "::",
      "fd00::1",
      "fe80::1",
      "::ffff:10.0.0.1",
    ]) {
      expect(isPrivateIpAddress(ip), ip).toBe(true);
    }
  });
  it("cho phép địa chỉ công cộng", () => {
    for (const ip of ["8.8.8.8", "1.1.1.1", "172.32.0.1", "172.15.255.255", "2606:4700:4700::1111"]) {
      expect(isPrivateIpAddress(ip), ip).toBe(false);
    }
  });
  it("chuỗi không phải IP trả về false", () => {
    expect(isPrivateIpAddress("example.com")).toBe(false);
  });
});

describe("isInternalHostname", () => {
  it("nhận diện tên máy nội bộ", () => {
    for (const host of ["localhost", "api.localhost", "printer.local", "db.internal", "postgres"]) {
      expect(isInternalHostname(host), host).toBe(true);
    }
    expect(isInternalHostname("hooks.slack.com")).toBe(false);
  });
});

describe("isSafeWebhookUrl", () => {
  it("từ chối URL trỏ vào mạng nội bộ hoặc sai giao thức mà không cần phân giải DNS", async () => {
    for (const url of [
      "http://127.0.0.1:5432/",
      "http://169.254.169.254/latest/meta-data",
      "http://[::1]:3000/",
      "http://localhost:3000/api",
      "ftp://example.com/file",
      "https://user:pass@example.com/",
      "khong-phai-url",
    ]) {
      expect(await isSafeWebhookUrl(url), url).toBe(false);
    }
  });
  it("cho phép IP công cộng viết trực tiếp", async () => {
    expect(await isSafeWebhookUrl("https://8.8.8.8/hook")).toBe(true);
  });
});
