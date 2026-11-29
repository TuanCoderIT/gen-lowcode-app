"use server";

import { revalidatePath } from "next/cache";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { getReferencingFields } from "@/lib/relations/relationUtils";
import { triggerAppWebhook } from "@/server/services/triggerWebhook";
import { checkPublicFormRateLimit } from "@/server/security/rateLimiter";
import { getClientIp } from "@/server/security/clientIp";
import { logger } from "@/server/services/logger";
import { requireAppRole } from "@/server/security/rbac";
import {
  getPublicFields,
  isPublicFormEnabled,
  isPublicFormExpired,
  validatePublicSubmission,
} from "@/lib/public-form/publicForm";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  MAX_UPLOAD_BYTES,
  allowsPublicFileUpload,
  resolveUploadType,
} from "@/lib/uploads/allowedFiles";

export type RecordItem = {
  id: string;
  appId: string;
  entityName: string;
  data: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
};

export type AuditLogItem = {
  id: string;
  createdAt: Date;
  action: string;
  targetEntity: string;
  summary: string;
  details?: string;
  actorRole?: string;
};

export interface GetRecordsOptions {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export type GetRecordsResult = {
  success: boolean;
  data?: RecordItem[];
  totalCount?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
  error?: string;
};

// Thực thể bắt đầu bằng "__" (nhật ký, lịch sử spec) chỉ được ghi từ mã phía máy chủ.
const isSystemEntity = (entityName: string) => entityName.startsWith("__");

// Giới hạn bảo vệ bộ nhớ máy chủ khi một entity có quá nhiều bản ghi.
const MAX_RECORDS_PER_QUERY = 5000;
const MAX_PUBLIC_LOOKUP_RECORDS = 1000;
const MAX_PAGE_SIZE = 200;
const SYSTEM_ENTITY_ERROR = "Không được thao tác trực tiếp trên dữ liệu hệ thống.";

/**
 * Người không phải thành viên chỉ được đọc id và cột hiển thị của thực thể đích,
 * khi biểu mẫu công khai đang mở và có trường liên kết công khai trỏ tới nó.
 */
async function getPublicLookupField(appId: string, entityName: string) {
  const app = await prisma.appDefinition.findUnique({ where: { appId }, select: { spec: true } });
  const parsed = AppSpecSchema.safeParse(app?.spec);
  if (!parsed.success || !isPublicFormEnabled(parsed.data) || isPublicFormExpired(parsed.data)) {
    return null;
  }
  const relation = parsed.data.entities
    .flatMap(getPublicFields)
    .find((field) => field.relation?.targetEntity === entityName)?.relation;
  return relation?.displayField ?? null;
}

/**
 * Lấy danh sách bản ghi theo entity.
 * Hỗ trợ Server-side Pagination và Indexing khi truyền `page` và `pageSize`.
 * Hoàn toàn tương thích ngược với caller cũ khi không truyền options.
 */
export async function getRecords(
  appId: string,
  entityName: string,
  options?: GetRecordsOptions
): Promise<GetRecordsResult> {
  try {
    if (isSystemEntity(entityName)) {
      return { success: false, error: SYSTEM_ENTITY_ERROR };
    }

    const authCheck = await requireAppRole(appId, "VIEWER");
    if (!authCheck.authorized) {
      const displayField = await getPublicLookupField(appId, entityName);
      if (!displayField) return { success: false, error: authCheck.error };

      const rows = await prisma.appDataRecord.findMany({
        where: { appId, entityName },
        orderBy: { createdAt: "desc" },
        take: MAX_PUBLIC_LOOKUP_RECORDS,
      });
      return {
        success: true,
        data: rows.map((r) => ({
          id: r.id,
          appId: r.appId,
          entityName: r.entityName,
          data: { [displayField]: (r.data as Record<string, unknown>)?.[displayField] },
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
        })),
      };
    }

    const isPaginated = typeof options?.pageSize === "number" && options.pageSize > 0;
    const page = Math.max(1, options?.page || 1);
    const pageSize = Math.min(options?.pageSize || 20, MAX_PAGE_SIZE);

    let totalCount: number | undefined;
    let records;

    if (isPaginated) {
      totalCount = await prisma.appDataRecord.count({
        where: { appId, entityName },
      });

      records = await prisma.appDataRecord.findMany({
        where: { appId, entityName },
        orderBy: { createdAt: options?.sortOrder || "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      });
    } else {
      records = await prisma.appDataRecord.findMany({
        where: { appId, entityName },
        orderBy: { createdAt: options?.sortOrder || "desc" },
        take: MAX_RECORDS_PER_QUERY,
      });
      if (records.length === MAX_RECORDS_PER_QUERY) {
        logger.warn("getRecords chạm giới hạn số bản ghi, dữ liệu cũ hơn không được tải", {
          appId,
          entityName,
          limit: MAX_RECORDS_PER_QUERY,
        });
      }
    }

    const parsed: RecordItem[] = records.map((r) => ({
      id: r.id,
      appId: r.appId,
      entityName: r.entityName,
      data: (r.data as Record<string, unknown>) || {},
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));

    return {
      success: true,
      data: parsed,
      totalCount: totalCount ?? parsed.length,
      page: isPaginated ? page : 1,
      pageSize: isPaginated ? pageSize : parsed.length,
      totalPages: isPaginated ? Math.ceil((totalCount || 0) / pageSize) : 1,
    };
  } catch (error: unknown) {
    logger.error("getRecords error", error, { appId, entityName, options });
    const message =
      error instanceof Error
        ? error.message
        : "Không thể tải danh sách bản ghi";
    return { success: false, error: message };
  }
}

export interface UploadFileResult {
  success: boolean;
  url?: string;
  name?: string;
  size?: number;
  type?: string;
  error?: string;
}

/**
 * Thành viên EDITOR trở lên được tải tệp. Người chưa đăng nhập chỉ được tải khi
 * biểu mẫu công khai của app đang mở và có trường tệp công khai.
 */
async function authorizeUpload(appId: string): Promise<{ allowed: boolean; isPublic: boolean; error?: string }> {
  const authCheck = await requireAppRole(appId, "EDITOR");
  if (authCheck.authorized) return { allowed: true, isPublic: false };

  const app = await prisma.appDefinition.findUnique({ where: { appId }, select: { spec: true } });
  const parsed = AppSpecSchema.safeParse(app?.spec);
  if (parsed.success && allowsPublicFileUpload(parsed.data)) {
    return { allowed: true, isPublic: true };
  }
  return { allowed: false, isPublic: false, error: authCheck.error || "Bạn không có quyền tải tệp lên ứng dụng này." };
}

/**
 * Server Action xử lý upload tệp an toàn:
 * - Yêu cầu `appId` trong formData và kiểm tra quyền (EDITOR hoặc biểu mẫu công khai có trường tệp)
 * - Giới hạn tần suất theo IP
 * - Chỉ nhận định dạng trong danh sách cho phép, Content-Type do máy chủ quyết định
 * - Upload lên Cloud Storage (nếu có cấu hình) hoặc lưu trữ trong public/uploads
 * - Trả về permanent public URL và metadata
 */
export async function uploadFileAction(formData: FormData): Promise<UploadFileResult> {
  try {
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return { success: false, error: "Không tìm thấy tệp để tải lên." };
    }

    // 0. Xác định ứng dụng và kiểm tra quyền
    const appIdValue = formData.get("appId");
    const appId = typeof appIdValue === "string" ? appIdValue.trim() : "";
    if (!appId) {
      return { success: false, error: "Thiếu thông tin ứng dụng để tải tệp lên." };
    }

    const access = await authorizeUpload(appId);
    if (!access.allowed) {
      return { success: false, error: access.error };
    }

    // Người dùng công khai: 5 tệp/phút; thành viên: 30 tệp/phút
    const clientIp = await getClientIp();
    const rateLimit = checkPublicFormRateLimit(
      `upload_${clientIp}_${appId}`,
      access.isPublic ? 5 : 30
    );
    if (!rateLimit.allowed) {
      logger.warn("Vượt quá giới hạn tần suất tải tệp", { appId, clientIp });
      return {
        success: false,
        error: `Bạn tải tệp quá nhanh. Vui lòng chờ ${rateLimit.retryAfterSeconds} giây rồi thử lại.`,
      };
    }

    // 1. Kiểm tra dung lượng
    if (file.size > MAX_UPLOAD_BYTES) {
      return {
        success: false,
        error: "Dung lượng tệp vượt quá giới hạn cho phép (tối đa 10MB).",
      };
    }

    if (file.size === 0) {
      return { success: false, error: "Tệp rỗng, vui lòng chọn tệp hợp lệ." };
    }

    // 2. Chỉ nhận định dạng trong danh sách cho phép
    const originalName = file.name || "upload.bin";
    const uploadType = resolveUploadType(originalName);
    if (!uploadType) {
      logger.warn("Từ chối tệp có định dạng không được phép", {
        appId,
        fileName: originalName,
        fileType: file.type,
      });
      return {
        success: false,
        error: `Định dạng tệp không được hỗ trợ. Chỉ chấp nhận: ${ALLOWED_UPLOAD_EXTENSIONS.join(", ")}.`,
      };
    }
    const { ext, contentType } = uploadType;

    // 3. Chuẩn bị buffer nhị phân
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 4. Nếu có cấu hình Supabase Storage Bucket bên ngoài
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const storageBucket = process.env.SUPABASE_STORAGE_BUCKET || "genlcdp-uploads";

    if (supabaseUrl && supabaseServiceKey) {
      try {
        const uniquePath = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}_${originalName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const uploadEndpoint = `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/${storageBucket}/${uniquePath}`;

        const uploadRes = await fetch(uploadEndpoint, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${supabaseServiceKey}`,
            "Content-Type": contentType,
          },
          body: buffer,
        });

        if (uploadRes.ok) {
          const publicUrl = `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${storageBucket}/${uniquePath}`;
          logger.info("Upload tệp lên Cloud Storage thành công", { url: publicUrl, size: file.size });
          return {
            success: true,
            url: publicUrl,
            name: originalName,
            size: file.size,
            type: contentType,
          };
        }
      } catch (cloudErr) {
        logger.warn("Không thể tải lên Cloud Storage, chuyển hướng sang bộ lưu trữ máy chủ", { error: String(cloudErr) });
      }
    }

    // 5. Lưu trữ tĩnh vào thư mục public/uploads
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });

    const safeBaseName = path
      .basename(originalName, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .substring(0, 50);
    const uniqueFileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}_${safeBaseName}${ext}`;
    const filePath = path.join(uploadDir, uniqueFileName);

    await writeFile(filePath, buffer);

    const publicUrl = `/uploads/${uniqueFileName}`;
    logger.info("Lưu trữ tệp cục bộ thành công", { url: publicUrl, size: file.size });

    return {
      success: true,
      url: publicUrl,
      name: originalName,
      size: file.size,
      type: contentType,
    };
  } catch (error: unknown) {
    logger.error("uploadFileAction error", error);
    const message =
      error instanceof Error ? error.message : "Không thể tải tệp lên máy chủ";
    return { success: false, error: message };
  }
}

async function validateRelationReferences(
  appId: string,
  entityName: string,
  data: Record<string, unknown>
): Promise<{ valid: boolean; error?: string }> {
  if (entityName === "__system_audit") return { valid: true };

  const appDef = await prisma.appDefinition.findUnique({
    where: { appId },
    select: { spec: true },
  });
  if (!appDef) return { valid: true };

  const parsedSpec = AppSpecSchema.safeParse(appDef.spec);
  if (!parsedSpec.success) return { valid: true };

  const entity = parsedSpec.data.entities.find(
    (item) => item.entityName === entityName
  );
  if (!entity) return { valid: true };

  for (const field of entity.fields) {
    if (!field.relation) continue;
    const rawValue = data[field.fieldName];
    if (rawValue === undefined || rawValue === null || rawValue === "") {
      continue;
    }

    const targetId = String(rawValue);
    const targetRecord = await prisma.appDataRecord.findFirst({
      where: {
        id: targetId,
        appId,
        entityName: field.relation.targetEntity,
      },
      select: { id: true },
    });

    if (!targetRecord) {
      return {
        valid: false,
        error: `Bản ghi liên kết cho "${field.label}" không tồn tại trong bảng ${field.relation.targetEntity}.`,
      };
    }
  }

  return { valid: true };
}

async function checkDeleteReferentialIntegrity(
  appId: string,
  entityName: string,
  recordId: string
): Promise<{ allowed: boolean; error?: string }> {
  if (entityName === "__system_audit") return { allowed: true };

  const appDef = await prisma.appDefinition.findUnique({
    where: { appId },
    select: { spec: true },
  });
  if (!appDef) return { allowed: true };

  const parsedSpec = AppSpecSchema.safeParse(appDef.spec);
  if (!parsedSpec.success) return { allowed: true };

  const referencingFields = getReferencingFields(parsedSpec.data, entityName);
  for (const ref of referencingFields) {
    const refCount = await prisma.appDataRecord.count({
      where: {
        appId,
        entityName: ref.entityName,
        data: {
          path: [ref.fieldName],
          equals: recordId,
        },
      },
    });

    if (refCount > 0) {
      return {
        allowed: false,
        error: `Không thể xóa bản ghi này vì đang có ${refCount} bản ghi ở bảng "${ref.displayName}" tham chiếu tới (${ref.fieldLabel}).`,
      };
    }
  }

  return { allowed: true };
}

export async function createRecord(
  appId: string,
  entityName: string,
  data: Record<string, unknown>,
  actorRole?: string
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    if (isSystemEntity(entityName)) {
      return { success: false, error: SYSTEM_ENTITY_ERROR };
    }

    let currentUserId: string | undefined;
    let effectiveRole = actorRole || "Admin";

    if (entityName !== "__system_audit") {
      const authCheck = await requireAppRole(appId, "EDITOR");
      if (!authCheck.authorized) {
        return { success: false, error: authCheck.error };
      }
      currentUserId = authCheck.userId;
      effectiveRole = authCheck.role || effectiveRole;

      const relationCheck = await validateRelationReferences(
        appId,
        entityName,
        data
      );
      if (!relationCheck.valid) {
        return { success: false, error: relationCheck.error };
      }
    }

    const newRecord = await prisma.appDataRecord.create({
      data: {
        appId,
        entityName,
        data: data as Prisma.InputJsonValue,
        createdBy: currentUserId || null,
        updatedBy: currentUserId || null,
      },
    });

    if (entityName !== "__system_audit") {
      await prisma.appDataRecord.create({
        data: {
          appId,
          entityName: "__system_audit",
          data: {
            action: "CREATE_RECORD",
            targetEntity: entityName,
            recordId: newRecord.id,
            details: JSON.stringify(data),
            summary: `Tạo bản ghi mới trong ${entityName}`,
            timestamp: new Date().toISOString(),
            actorRole: effectiveRole,
          },
        },
      });

      // Gửi webhook non-blocking nếu cấu hình webhookUrl
      triggerAppWebhook(appId, {
        event: "RECORD_CREATED",
        entityName,
        recordId: newRecord.id,
        data,
        actorRole: effectiveRole,
      });
    }

    revalidatePath(`/app/${appId}`);
    return { success: true, id: newRecord.id };
  } catch (error: unknown) {
    console.error("createRecord error:", error);
    const message =
      error instanceof Error ? error.message : "Không thể tạo bản ghi";
    return { success: false, error: message };
  }
}

export async function updateRecord(
  id: string,
  appId: string,
  entityName: string,
  data: Record<string, unknown>,
  actorRole?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (isSystemEntity(entityName)) {
      return { success: false, error: SYSTEM_ENTITY_ERROR };
    }

    let currentUserId: string | undefined;
    let effectiveRole = actorRole || "Admin";

    if (entityName !== "__system_audit") {
      const authCheck = await requireAppRole(appId, "EDITOR");
      if (!authCheck.authorized) {
        return { success: false, error: authCheck.error };
      }
      currentUserId = authCheck.userId;
      effectiveRole = authCheck.role || effectiveRole;

      const relationCheck = await validateRelationReferences(
        appId,
        entityName,
        data
      );
      if (!relationCheck.valid) {
        return { success: false, error: relationCheck.error };
      }
    }

    await prisma.appDataRecord.updateMany({
      where: { id, appId, entityName },
      data: {
        data: data as Prisma.InputJsonValue,
        updatedBy: currentUserId || null,
      },
    });

    if (entityName !== "__system_audit") {
      await prisma.appDataRecord.create({
        data: {
          appId,
          entityName: "__system_audit",
          data: {
            action: "UPDATE_RECORD",
            targetEntity: entityName,
            recordId: id,
            details: JSON.stringify(data),
            summary: `Cập nhật bản ghi trong ${entityName}`,
            timestamp: new Date().toISOString(),
            actorRole: effectiveRole,
          },
        },
      });

      // Gửi webhook non-blocking nếu cấu hình webhookUrl
      triggerAppWebhook(appId, {
        event: "RECORD_UPDATED",
        entityName,
        recordId: id,
        data,
        actorRole: effectiveRole,
      });
    }

    revalidatePath(`/app/${appId}`);
    return { success: true };
  } catch (error: unknown) {
    console.error("updateRecord error:", error);
    const message =
      error instanceof Error ? error.message : "Không thể cập nhật bản ghi";
    return { success: false, error: message };
  }
}

export async function deleteRecord(
  id: string,
  appId: string,
  entityName: string,
  actorRole?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (isSystemEntity(entityName)) {
      return { success: false, error: SYSTEM_ENTITY_ERROR };
    }

    let effectiveRole = actorRole || "Admin";

    if (entityName !== "__system_audit") {
      const authCheck = await requireAppRole(appId, "EDITOR");
      if (!authCheck.authorized) {
        return { success: false, error: authCheck.error };
      }
      effectiveRole = authCheck.role || effectiveRole;

      const integrityCheck = await checkDeleteReferentialIntegrity(
        appId,
        entityName,
        id
      );
      if (!integrityCheck.allowed) {
        return { success: false, error: integrityCheck.error };
      }
    }

    await prisma.appDataRecord.deleteMany({
      where: { id, appId, entityName },
    });

    if (entityName !== "__system_audit") {
      await prisma.appDataRecord.create({
        data: {
          appId,
          entityName: "__system_audit",
          data: {
            action: "DELETE_RECORD",
            targetEntity: entityName,
            recordId: id,
            summary: `Xóa bản ghi trong ${entityName}`,
            timestamp: new Date().toISOString(),
            actorRole: effectiveRole,
          },
        },
      });

      // Gửi webhook non-blocking nếu cấu hình webhookUrl
      triggerAppWebhook(appId, {
        event: "RECORD_DELETED",
        entityName,
        recordId: id,
        data: { id },
        actorRole: effectiveRole,
      });
    }

    revalidatePath(`/app/${appId}`);
    return { success: true };
  } catch (error: unknown) {
    console.error("deleteRecord error:", error);
    const message =
      error instanceof Error ? error.message : "Không thể xóa bản ghi";
    return { success: false, error: message };
  }
}

export async function bulkImportRecordsAction(
  appId: string,
  entityName: string,
  records: Record<string, unknown>[],
  actorRole?: string
): Promise<{ success: boolean; count?: number; error?: string }> {
  try {
    if (isSystemEntity(entityName)) {
      return { success: false, error: SYSTEM_ENTITY_ERROR };
    }

    const authCheck = await requireAppRole(appId, "EDITOR");
    if (!authCheck.authorized) {
      return { success: false, error: authCheck.error };
    }

    if (!records.length) {
      return { success: false, error: "Không có dữ liệu hợp lệ để nhập" };
    }

    await prisma.appDataRecord.createMany({
      data: records.map((r) => ({
        appId,
        entityName,
        data: r as Prisma.InputJsonValue,
        createdBy: authCheck.userId || null,
        updatedBy: authCheck.userId || null,
      })),
    });

    await prisma.appDataRecord.create({
      data: {
        appId,
        entityName: "__system_audit",
        data: {
          action: "IMPORT_RECORDS",
          targetEntity: entityName,
          details: `Nhập thành công ${records.length} bản ghi`,
          summary: `Nhập ${records.length} bản ghi từ file vào ${entityName}`,
          timestamp: new Date().toISOString(),
          actorRole: authCheck.role || actorRole || "Admin",
        },
      },
    });

    revalidatePath(`/app/${appId}`);
    return { success: true, count: records.length };
  } catch (error: unknown) {
    console.error("bulkImportRecordsAction error:", error);
    const message =
      error instanceof Error ? error.message : "Không thể nhập dữ liệu hàng loạt";
    return { success: false, error: message };
  }
}

export async function getAuditLogsAction(
  appId: string
): Promise<{ success: boolean; data?: AuditLogItem[]; error?: string }> {
  try {
    const authCheck = await requireAppRole(appId, "VIEWER");
    if (!authCheck.authorized) {
      return { success: false, error: authCheck.error };
    }

    const logs = await prisma.appDataRecord.findMany({
      where: {
        appId,
        entityName: "__system_audit",
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const parsed: AuditLogItem[] = logs.map((l) => {
      const data = (l.data as Record<string, unknown>) || {};
      return {
        id: l.id,
        createdAt: l.createdAt,
        action: String(data.action || "SYSTEM"),
        targetEntity: String(data.targetEntity || ""),
        summary: String(data.summary || "Thao tác hệ thống"),
        details: data.details ? String(data.details) : undefined,
        actorRole: data.actorRole ? String(data.actorRole) : "Admin",
      };
    });

    return { success: true, data: parsed };
  } catch (error: unknown) {
    console.error("getAuditLogsAction error:", error);
    const message =
      error instanceof Error ? error.message : "Không thể lấy nhật ký hệ thống";
    return { success: false, error: message };
  }
}

export interface SubmitPublicRecordOptions {
  honeypotValue?: string;
  clientMountedAt?: number;
}

/**
 * Server Action xử lý gửi dữ liệu từ Public Form an toàn:
 * - Kiểm tra Honeypot chống bot tự động
 * - Kiểm tra thời gian thao tác tối thiểu (> 800ms)
 * - Rate limiting theo IP người dùng (tối đa 5 lượt/phút)
 * - Kiểm tra trạng thái bật, thời hạn và thực thể nhận dữ liệu
 * - Chỉ nhận field công khai và kiểm tra bằng Zod phía máy chủ
 * - Chống trùng lặp trực tiếp trên CSDL
 * - Ghi nhận Audit Log và kích hoạt Webhook
 */
export async function submitPublicRecordAction(
  appId: string,
  entityName: string,
  data: Record<string, unknown>,
  options?: SubmitPublicRecordOptions
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    // 1. Kiểm tra Honeypot (bot điền trường ẩn)
    if (options?.honeypotValue && options.honeypotValue.trim().length > 0) {
      logger.warn("Phát hiện bot điền Honeypot trên Public Form", {
        appId,
        entityName,
      });
      return {
        success: false,
        error: "Yêu cầu bị từ chối do nghi vấn bot tự động.",
      };
    }

    // 2. Chống bot submit tự động tức thì (< 800ms)
    if (options?.clientMountedAt) {
      const duration = Date.now() - options.clientMountedAt;
      if (duration < 800) {
        logger.warn("Phát hiện form submit quá nhanh (nghi vấn bot tự động)", {
          appId,
          entityName,
          durationMs: duration,
        });
        return {
          success: false,
          error: "Hành động gửi quá nhanh, vui lòng thao tác lại bình thường.",
        };
      }
    }

    // 3. Giới hạn tần suất gửi theo IP (5 lần / 1 phút)
    const clientIp = await getClientIp();

    const rateLimit = checkPublicFormRateLimit(`public_form_${clientIp}_${appId}`);
    if (!rateLimit.allowed) {
      logger.warn("Vượt quá giới hạn tần suất gửi Public Form", {
        appId,
        clientIp,
        retryAfter: rateLimit.retryAfterSeconds,
      });
      return {
        success: false,
        error: `Bạn gửi biểu mẫu quá nhanh. Vui lòng chờ ${rateLimit.retryAfterSeconds} giây trước khi gửi tiếp.`,
      };
    }

    // 4. Lấy cấu hình AppSpec từ CSDL
    const appDef = await prisma.appDefinition.findUnique({
      where: { appId },
      select: { spec: true },
    });

    if (!appDef || !appDef.spec) {
      return { success: false, error: "Ứng dụng không tồn tại hoặc đã bị xóa." };
    }

    const parsedSpec = AppSpecSchema.safeParse(appDef.spec);
    if (!parsedSpec.success) {
      return { success: false, error: "Cấu hình ứng dụng không hợp lệ." };
    }
    const spec = parsedSpec.data;

    const checked = validatePublicSubmission(spec, entityName, data);
    if (!checked.success) {
      return { success: false, error: checked.error };
    }
    const sanitizedData = checked.data;

    // Kiểm tra chống trùng lặp trực tiếp trên CSDL
    const duplicateField = spec.publicForm?.preventDuplicateField;
    const candidate = duplicateField ? sanitizedData[duplicateField] : undefined;
    if (duplicateField && candidate !== undefined && candidate !== null && candidate !== "") {
      const existingRecords = await prisma.appDataRecord.findMany({
        where: { appId, entityName },
        select: { data: true },
      });
      const isDuplicate = existingRecords.some((rec) => {
        const itemData = (rec.data as Record<string, unknown>) || {};
        return String(itemData[duplicateField] ?? "") === String(candidate);
      });
      if (isDuplicate) {
        return {
          success: false,
          error: `Giá trị trường này (${duplicateField}) đã tồn tại trong hệ thống. Vui lòng kiểm tra lại.`,
        };
      }
    }

    // 5. Lưu bản ghi
    const newRecord = await prisma.appDataRecord.create({
      data: {
        appId,
        entityName,
        data: sanitizedData as Prisma.InputJsonValue,
      },
    });

    // 6. Ghi Audit Log
    await prisma.appDataRecord.create({
      data: {
        appId,
        entityName: "__system_audit",
        data: {
          action: "PUBLIC_FORM_SUBMIT",
          targetEntity: entityName,
          recordId: newRecord.id,
          details: JSON.stringify(sanitizedData),
          summary: `Khách gửi biểu mẫu công khai trong ${entityName}`,
          timestamp: new Date().toISOString(),
          actorRole: "Khách (Public Form)",
        },
      },
    });

    // 7. Trigger Webhook
    triggerAppWebhook(appId, {
      event: "RECORD_CREATED",
      entityName,
      recordId: newRecord.id,
      data: sanitizedData,
      actorRole: "Khách (Public Form)",
    });

    logger.info("Khách gửi Public Form thành công", {
      appId,
      entityName,
      recordId: newRecord.id,
    });

    revalidatePath(`/app/${appId}`);
    return { success: true, id: newRecord.id };
  } catch (error: unknown) {
    logger.error("submitPublicRecordAction error", error, { appId, entityName });
    const message =
      error instanceof Error ? error.message : "Không thể gửi biểu mẫu";
    return { success: false, error: message };
  }
}
