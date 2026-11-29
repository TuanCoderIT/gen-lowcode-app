import type { AppSpec, EntitySpec, FieldSpec } from "@/lib/schemas/appSpecSchema";

export interface ReferencingFieldInfo {
  entityName: string;
  displayName: string;
  fieldName: string;
  fieldLabel: string;
}

function findMatchingEntity(
  entities: EntitySpec[],
  rawTarget: string
): EntitySpec | undefined {
  const target = rawTarget.trim();
  if (!target) return undefined;

  const exact = entities.find((e) => e.entityName === target);
  if (exact) return exact;

  const lower = target.toLowerCase();
  const caseInsensitive = entities.find(
    (e) =>
      e.entityName.toLowerCase() === lower ||
      e.tableName.toLowerCase() === lower
  );
  if (caseInsensitive) return caseInsensitive;

  // Fallback số ít/số nhiều đơn giản (vd Classes -> Class, Students -> Student)
  const singular = lower.endsWith("ies")
    ? `${lower.slice(0, -3)}y`
    : lower.endsWith("es")
    ? lower.slice(0, -2)
    : lower.endsWith("s")
    ? lower.slice(0, -1)
    : lower;

  return entities.find(
    (e) =>
      e.entityName.toLowerCase() === singular ||
      e.tableName.toLowerCase() === singular
  );
}

function resolveDisplayField(entity: EntitySpec, rawDisplayField: string): string {
  const trimmed = rawDisplayField.trim();
  if (entity.fields.some((f) => f.fieldName === trimmed)) {
    return trimmed;
  }

  const lower = trimmed.toLowerCase();
  const caseMatch = entity.fields.find((f) => f.fieldName.toLowerCase() === lower);
  if (caseMatch) return caseMatch.fieldName;

  const preferred = entity.fields.find(
    (f) =>
      !f.relation &&
      (f.dataType === "string" || f.component === "TextInput")
  );
  return preferred?.fieldName || entity.fields[0]?.fieldName || trimmed;
}

function isMisplacedStatusRelation(field: FieldSpec): boolean {
  if (!field.relation) return false;
  if (
    (field.component === "Select" || field.component === "MultiSelect") &&
    Array.isArray(field.options) &&
    field.options.length > 0
  ) {
    return true;
  }
  const lowerName = field.fieldName.toLowerCase();
  if (lowerName.endsWith("_id") || lowerName === "id") return false;
  return /(^|_)status$|trạng thái|trang_thai/i.test(
    `${field.fieldName} ${field.label || ""}`
  );
}

/**
 * Chuẩn hóa toàn bộ AppSpec để chống trùng entityName/fieldName và tránh lỗi
 * Select/MultiSelect rỗng hoặc option value="" gây crash React/Zod.
 */
export function sanitizeAppSpecStructure(spec: AppSpec): AppSpec {
  const seenEntities = new Set<string>();
  const uniqueEntities: EntitySpec[] = [];

  for (const entity of spec.entities || []) {
    if (!entity?.entityName || seenEntities.has(entity.entityName)) continue;
    seenEntities.add(entity.entityName);

    const seenFields = new Set<string>();
    const uniqueFields: FieldSpec[] = [];

    for (const field of entity.fields || []) {
      if (!field?.fieldName || seenFields.has(field.fieldName)) continue;
      seenFields.add(field.fieldName);

      const cleanedField: FieldSpec = { ...field };

      if (isMisplacedStatusRelation(cleanedField)) {
        delete cleanedField.relation;
      }

      if (
        (cleanedField.component === "Select" ||
          cleanedField.component === "MultiSelect") &&
        !cleanedField.relation
      ) {
        const seenOptionValues = new Set<string>();
        const validOptions = (cleanedField.options || []).filter((opt) => {
          const val = opt?.value?.trim();
          if (!val || seenOptionValues.has(val)) return false;
          seenOptionValues.add(val);
          return true;
        });

        cleanedField.options =
          validOptions.length > 0
            ? validOptions
            : [
                { label: "Mới tạo", value: "Mới tạo" },
                { label: "Đang xử lý", value: "Đang xử lý" },
                { label: "Hoàn thành", value: "Hoàn thành" },
              ];
      }

      uniqueFields.push(cleanedField);
    }

    uniqueEntities.push({
      ...entity,
      fields: uniqueFields,
    });
  }

  return sanitizeAppSpecRelations({
    ...spec,
    entities: uniqueEntities,
  });
}

/**
 * Chuẩn hóa metadata relation trong AppSpec để targetEntity và displayField
 * luôn khớp chính xác với danh sách entities hiện có.
 */
export function sanitizeAppSpecRelations(spec: AppSpec): AppSpec {
  return {
    ...spec,
    entities: spec.entities.map((entity) => ({
      ...entity,
      fields: entity.fields.map((field) => {
        const cleanedField: FieldSpec = { ...field };

        if (cleanedField.relation) {
          const targetEntity = findMatchingEntity(
            spec.entities,
            cleanedField.relation.targetEntity || ""
          );

          if (!targetEntity || targetEntity.entityName === entity.entityName) {
            delete cleanedField.relation;
          } else {
            cleanedField.relation = {
              targetEntity: targetEntity.entityName,
              displayField: resolveDisplayField(
                targetEntity,
                cleanedField.relation.displayField || ""
              ),
            };
          }
        }

        if (
          cleanedField.visibleWhen &&
          !cleanedField.visibleWhen.fieldName?.trim()
        ) {
          delete cleanedField.visibleWhen;
        }

        return cleanedField;
      }),
    })),
  };
}

/**
 * Sắp xếp các entity theo thứ tự Topo (bảng cha đứng trước bảng con).
 * An toàn với trường hợp có chu trình tham chiếu.
 */
export function sortEntitiesByDependency(entities: EntitySpec[]): EntitySpec[] {
  const entityMap = new Map(entities.map((e) => [e.entityName, e]));
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const result: EntitySpec[] = [];

  const visit = (entity: EntitySpec) => {
    if (visited.has(entity.entityName) || visiting.has(entity.entityName)) {
      return;
    }
    visiting.add(entity.entityName);

    for (const field of entity.fields) {
      const targetName = field.relation?.targetEntity;
      if (!targetName || targetName === entity.entityName) continue;
      const targetEntity = entityMap.get(targetName);
      if (targetEntity) {
        visit(targetEntity);
      }
    }

    visiting.delete(entity.entityName);
    visited.add(entity.entityName);
    result.push(entity);
  };

  for (const entity of entities) {
    visit(entity);
  }

  return result;
}

/**
 * Tìm tất cả các trường ở những bảng khác đang tham chiếu tới targetEntityName.
 */
export function getReferencingFields(
  spec: AppSpec,
  targetEntityName: string
): ReferencingFieldInfo[] {
  const refs: ReferencingFieldInfo[] = [];

  for (const entity of spec.entities) {
    for (const field of entity.fields) {
      if (field.relation?.targetEntity === targetEntityName) {
        refs.push({
          entityName: entity.entityName,
          displayName: entity.displayName || entity.entityName,
          fieldName: field.fieldName,
          fieldLabel: field.label,
        });
      }
    }
  }

  return refs;
}

