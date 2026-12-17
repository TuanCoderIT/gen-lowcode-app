import type { RoleAliasesConfig } from "@/lib/schemas/appSpecSchema";

export type AppRoleKey = "OWNER" | "ADMIN" | "EDITOR" | "VIEWER";

export const DEFAULT_APP_ROLE_LABELS: Record<AppRoleKey, string> = {
  OWNER: "Chủ sở hữu",
  ADMIN: "Quản trị viên",
  EDITOR: "Biên tập viên",
  VIEWER: "Người xem",
};

/**
 * Trả về tên vai trò hiển thị theo từng ứng dụng (Role Aliases).
 * Nếu ứng dụng chưa cấu hình alias cho vai trò tương ứng thì fallback về nhãn mặc định.
 */
export function getAppRoleLabel(
  role: AppRoleKey,
  roleAliases?: RoleAliasesConfig | null
): string {
  const custom = roleAliases?.[role]?.trim();
  return custom && custom.length > 0 ? custom : DEFAULT_APP_ROLE_LABELS[role];
}

/**
 * Chuẩn hóa dữ liệu Role Aliases trước khi lưu vào AppSpec:
 * cắt khoảng trắng thừa và loại bỏ các trường để trống.
 */
export function normalizeRoleAliases(input: RoleAliasesConfig): RoleAliasesConfig {
  const normalized: RoleAliasesConfig = {};
  const keys: AppRoleKey[] = ["OWNER", "ADMIN", "EDITOR", "VIEWER"];
  for (const key of keys) {
    const val = input[key]?.trim();
    if (val) {
      normalized[key] = val.slice(0, 50);
    }
  }
  return normalized;
}

