"use server";

import { revalidatePath } from "next/cache";
import path from "path";
import { FileStorageError, storeFile } from "@/server/services/fileStorage";
import { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { businessRecordScope, prepareBusinessRecord, prepareDocumentRecord } from "@/server/services/businessRecords";
import { hasDocumentFields } from "@/lib/validation/documentFields";
import { assertGroupRecordWrite, recordAccessScope } from "@/server/services/groupAccess";
import { isGroupPrivate } from "@/lib/security/groupAccess";
import type { EntitySpec } from "@/lib/schemas/appSpecSchema";
import { assertBookingAvailable, assertPublicBookingSlot, createManyBookingAware, withBookingTransaction } from "@/server/services/bookingRecords";
import { getStockFields } from "@/lib/workflow/businessRules";
import { findStockPosting } from "@/server/services/stockPosting";
import { getReferencingFields } from "@/lib/relations/relationUtils";
import { triggerAppWebhook } from "@/server/services/triggerWebhook";
import { checkPublicFormRateLimit } from "@/server/security/rateLimiter";
import { getClientIp } from "@/server/security/clientIp";
import { logger } from "@/server/services/logger";
import { requireAppRole } from "@/server/security/rbac";
import {
  getPublicFields,
  allowsPublicRelationLookup,
  isPublicFormEnabled,
  isPublicFormExpired,
  pickPublicEntity,
  validatePublicSubmission,
} from "@/lib/public-form/publicForm";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_MB,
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

async function getRecordSpec(appId: string) {
  const app = await prisma.appDefinition.findUnique({ where: { appId }, select: { spec: true } });
  return AppSpecSchema.safeParse(app?.spec).data;
}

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
  if (!allowsPublicRelationLookup(parsed.data, entityName)) return null;
  const relation = parsed.data.entities
    .flatMap(getPublicFields)
    .flatMap((field) => [field.relation, ...(field.lineItems?.columns.map((column) => column.relation) ?? [])])
    .find((link) => link?.targetEntity === entityName);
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

    const spec = await getRecordSpec(appId);
    const whereClause = { appId, entityName, ...(spec && await recordAccessScope(spec, appId, entityName, authCheck, "read")) };

    const isPaginated = typeof options?.pageSize === "number" && options.pageSize > 0;
    const page = Math.max(1, options?.page || 1);
    const pageSize = Math.min(options?.pageSize || 20, MAX_PAGE_SIZE);

    let totalCount: number | undefined;
    let records;

    if (isPaginated) {
      totalCount = await prisma.appDataRecord.count({
        where: whereClause,
      });

      records = await prisma.appDataRecord.findMany({
        where: whereClause,
        orderBy: { createdAt: options?.sortOrder || "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      });
    } else {
      records = await prisma.appDataRecord.findMany({
        where: whereClause,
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
        error: `Dung lượng tệp vượt quá giới hạn cho phép (tối đa ${MAX_UPLOAD_MB}MB).`,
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

    // 3. Lưu tệp (Supabase Storage hoặc public/uploads ngoài serverless)
    const buffer = Buffer.from(await file.arrayBuffer());
    const safeBaseName = path
      .basename(originalName, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .substring(0, 50);
    const uniqueFileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}_${safeBaseName}${ext}`;
    const publicUrl = await storeFile(buffer, uniqueFileName, contentType);
    logger.info("Tải tệp lên thành công", { appId, url: publicUrl, size: file.size });

    return {
      success: true,
      url: publicUrl,
      name: originalName,
      size: file.size,
      type: contentType,
    };
  } catch (error: unknown) {
    logger.error("uploadFileAction error", error);
    // Không trả lỗi nội bộ (đường dẫn, chi tiết hệ thống) cho người dùng
    const message =
      error instanceof FileStorageError ? error.message : "Không thể tải tệp lên máy chủ. Vui lòng thử lại.";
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
  for (const entity of parsedSpec.data.entities) {
    for (const field of entity.fields) {
      for (const column of field.lineItems?.columns ?? []) {
        if (column.relation?.targetEntity !== entityName) continue;
        const count = await prisma.appDataRecord.count({
          where: { appId, entityName: entity.entityName, data: { path: [field.fieldName], array_contains: [{ [column.fieldName]: recordId }] } },
        });
        if (count) return { allowed: false, error: `Bản ghi đang được dùng trong "${field.label}" của bảng "${entity.displayName}".` };
      }
    }
  }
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
    let entity: EntitySpec | undefined;

    if (entityName !== "__system_audit") {
      const authCheck = await requireAppRole(appId, "EDITOR");
      if (!authCheck.authorized) {
        return { success: false, error: authCheck.error };
      }
      currentUserId = authCheck.userId;
      effectiveRole = authCheck.role || effectiveRole;
      const spec = await getRecordSpec(appId);
      entity = spec?.entities.find((item) => item.entityName === entityName);
      if (entity?.booking?.status && data[entity.booking.status.field] == null) {
        data = { ...data, [entity.booking.status.field]: entity.booking.status.initial };
      }
      if (entity && (entity.business || hasDocumentFields(entity.fields))) {
        data = await prepareBusinessRecord(prisma, appId, entity, data, authCheck, { spec });
      }
      await assertGroupRecordWrite(prisma, spec, appId, entityName, authCheck, data);

      const relationCheck = await validateRelationReferences(
        appId,
        entityName,
        data
      );
      if (!relationCheck.valid) {
        return { success: false, error: relationCheck.error };
      }
    }

    const newRecord = await withBookingTransaction(entity, async (db) => {
      await assertBookingAvailable(db, appId, entity, data);
      return db.appDataRecord.create({
      data: {
        appId,
        entityName,
        data: data as Prisma.InputJsonValue,
        createdBy: currentUserId || null,
        updatedBy: currentUserId || null,
      },
      });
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
    let businessWhere: Prisma.AppDataRecordWhereInput | undefined;
    let entity: EntitySpec | undefined;

    if (entityName !== "__system_audit") {
      const authCheck = await requireAppRole(appId, "EDITOR");
      if (!authCheck.authorized) {
        return { success: false, error: authCheck.error };
      }
      currentUserId = authCheck.userId;
      effectiveRole = authCheck.role || effectiveRole;

      const spec = await getRecordSpec(appId);
      await assertGroupRecordWrite(prisma, spec, appId, entityName, authCheck);
      const policy = spec ? await recordAccessScope(spec, appId, entityName, authCheck, "write") : {};
      if (policy.createdBy) {
        const existingRecord = await prisma.appDataRecord.findFirst({
          where: { id, appId, entityName },
          select: { createdBy: true },
        });
        if (!existingRecord || existingRecord.createdBy !== policy.createdBy) {
          return {
            success: false,
            error: "Bạn chỉ có quyền chỉnh sửa bản ghi do chính mình tạo.",
          };
        }
      }

      if (policy.createdBy) businessWhere = { id, appId, entityName, ...policy };
      entity = spec?.entities.find((item) => item.entityName === entityName);
      const stockFields = spec ? getStockFields(spec, entityName) : new Set<string>();
      if (entity && (entity.groupAccess || entity.booking || entity.business || hasDocumentFields(entity.fields) || stockFields.size)) {
        const scope = { id, appId, entityName, ...policy };
        const record = await prisma.appDataRecord.findFirst({ where: scope });
        if (!record) return { success: false, error: "Bạn không có quyền sửa bản ghi này." };
        if (entity.fields.some((field) => field.lineItems) && await findStockPosting(prisma, appId, entityName, id)) {
          return { success: false, error: "Chứng từ đã chốt tồn kho, không thể sửa." };
        }
        const existing = record.data as Record<string, unknown>;
        const merged = { ...existing, ...data };
        for (const field of stockFields) {
          if (Object.hasOwn(data, field) && data[field] !== existing[field]) {
            return { success: false, error: "Để thay đổi tồn kho, hãy chốt một chứng từ nhập hoặc xuất." };
          }
          merged[field] = existing[field];
        }
        data = entity.business || hasDocumentFields(entity.fields) || stockFields.size
          ? await prepareBusinessRecord(prisma, appId, entity, merged, authCheck, { existing, spec }) : merged;
        await assertGroupRecordWrite(prisma, spec, appId, entityName, authCheck, data);
        businessWhere = { ...scope, updatedAt: record.updatedAt };
      }
      const relationCheck = await validateRelationReferences(
        appId,
        entityName,
        data
      );
      if (!relationCheck.valid) {
        return { success: false, error: relationCheck.error };
      }
    }

    const changed = await withBookingTransaction(entity, async (db) => {
      await assertBookingAvailable(db, appId, entity, data, id);
      return db.appDataRecord.updateMany({
      where: businessWhere ?? { id, appId, entityName },
      data: {
        data: data as Prisma.InputJsonValue,
        updatedBy: currentUserId || null,
      },
      });
    });
    if (businessWhere && changed.count !== 1) return { success: false, error: "Bản ghi đã thay đổi. Vui lòng tải lại." };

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
    let businessWhere: Prisma.AppDataRecordWhereInput | undefined;

    if (entityName !== "__system_audit") {
      const authCheck = await requireAppRole(appId, "EDITOR");
      if (!authCheck.authorized) {
        return { success: false, error: authCheck.error };
      }
      effectiveRole = authCheck.role || effectiveRole;

      const spec = await getRecordSpec(appId);
      if (authCheck.role === "EDITOR" && spec?.permissions?.editorCanDelete === false) {
        return { success: false, error: "Biên tập viên không có quyền xóa bản ghi trong ứng dụng này." };
      }
      await assertGroupRecordWrite(prisma, spec, appId, entityName, authCheck);
      const policy = spec ? await recordAccessScope(spec, appId, entityName, authCheck, "write") : {};
      if (policy.createdBy) {
        const existingRecord = await prisma.appDataRecord.findFirst({
          where: { id, appId, entityName },
          select: { createdBy: true },
        });
        if (!existingRecord || existingRecord.createdBy !== policy.createdBy) {
          return {
            success: false,
            error: "Bạn chỉ có quyền xóa bản ghi do chính mình tạo.",
          };
        }
      }

      const entity = spec?.entities.find((item) => item.entityName === entityName);
      if (Object.keys(policy).length || entity?.business) {
        businessWhere = { id, appId, entityName, ...policy };
      }
      if (entity?.fields.some((field) => field.lineItems)) {
        const scope = { id, appId, entityName, ...policy };
        const record = await prisma.appDataRecord.findFirst({ where: scope, select: { updatedAt: true } });
        if (!record) return { success: false, error: "Bạn không có quyền xóa bản ghi này." };
        if (await findStockPosting(prisma, appId, entityName, id)) {
          return { success: false, error: "Chứng từ đã chốt tồn kho, không thể xóa." };
        }
        businessWhere = { ...scope, updatedAt: record.updatedAt };
      }
      const integrityCheck = await checkDeleteReferentialIntegrity(
        appId,
        entityName,
        id
      );
      if (!integrityCheck.allowed) {
        return { success: false, error: integrityCheck.error };
      }
    }

    const removed = await prisma.appDataRecord.deleteMany({
      where: businessWhere ?? { id, appId, entityName },
    });
    if (businessWhere && removed.count !== 1) return { success: false, error: "Bạn không có quyền xóa bản ghi này." };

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
    const spec = await getRecordSpec(appId);
    const entity = spec?.entities.find((item) => item.entityName === entityName);
    if (entity && (entity.business || hasDocumentFields(entity.fields))) {
      const validated = [];
      for (const record of records) validated.push(await prepareBusinessRecord(prisma, appId, entity, record, authCheck, { spec }));
      records = validated;
    }
    await assertGroupRecordWrite(prisma, spec, appId, entityName, authCheck);
    if (entity?.groupAccess?.restrictEditors && authCheck.role === "EDITOR") {
      for (const record of records) await assertGroupRecordWrite(prisma, spec, appId, entityName, authCheck, record);
    }

    await createManyBookingAware(appId, entity, records.map((r) => ({
        appId,
        entityName,
        data: r as Prisma.InputJsonValue,
        createdBy: authCheck.userId || null,
        updatedBy: authCheck.userId || null,
    })));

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
    const spec = await getRecordSpec(appId);
    if (authCheck.role !== "ADMIN" && authCheck.role !== "OWNER" && spec
      && spec.entities.some((entity) => isGroupPrivate(spec, entity.entityName)
        || Object.keys(businessRecordScope(spec, entity.entityName, authCheck, "read")).length)) {
      return { success: true, data: [] };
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
    const entity = spec.entities.find((item) => item.entityName === entityName);
    if (entity?.booking && pickPublicEntity(spec)?.entityName !== entityName) {
      return { success: false, error: "Biểu mẫu này không nhận lịch hẹn." };
    }
    if (entity?.booking?.status) checked.data[entity.booking.status.field] = entity.booking.status.initial;
    const sanitizedData = entity?.business
      ? await prepareBusinessRecord(prisma, appId, entity, checked.data, {})
      : entity && hasDocumentFields(entity.fields)
        ? await prepareDocumentRecord(prisma, appId, entity, checked.data)
        : checked.data;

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
    const newRecord = await withBookingTransaction(entity, async (db) => {
      assertPublicBookingSlot(entity, spec.locale.timezone, sanitizedData);
      await assertBookingAvailable(db, appId, entity, sanitizedData, undefined, spec);
      const record = await db.appDataRecord.create({ data: { appId, entityName, data: sanitizedData as Prisma.InputJsonValue } });
      await db.appDataRecord.create({
        data: {
          appId,
          entityName: "__system_audit",
          data: {
            action: "PUBLIC_FORM_SUBMIT",
            targetEntity: entityName,
            recordId: record.id,
            details: JSON.stringify(sanitizedData),
            summary: `Khách gửi biểu mẫu công khai trong ${entityName}`,
            timestamp: new Date().toISOString(),
            actorRole: "Khách (Public Form)",
          },
        },
      });
      return record;
    });

    // 6. Trigger Webhook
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
