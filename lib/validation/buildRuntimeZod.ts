import { z } from "zod";
import { FieldSpec } from "@/lib/schemas/appSpecSchema";

const isEmptyValue = (value: unknown) =>
  value === undefined || value === null || value === "";

function parseCurrency(value: unknown) {
  if (isEmptyValue(value)) return undefined;
  if (typeof value === "number") return value;

  const normalized = String(value)
    .replace(/[^\d,.-]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : value;
}

function applyStringValidation(schema: z.ZodString, field: FieldSpec) {
  let result = schema;

  if (field.validation?.minLength !== undefined) {
    result = result.min(
      field.validation.minLength,
      `${field.label} tối thiểu ${field.validation.minLength} ký tự`
    );
  }
  if (field.validation?.maxLength !== undefined) {
    result = result.max(
      field.validation.maxLength,
      `${field.label} tối đa ${field.validation.maxLength} ký tự`
    );
  }
  if (field.validation?.pattern) {
    try {
      result = result.regex(
        new RegExp(field.validation.pattern),
        `${field.label} không đúng định dạng`
      );
    } catch {
      // Bỏ qua pattern không hợp lệ để không làm hỏng toàn bộ form.
    }
  }

  return result;
}

function makeOptional(schema: z.ZodTypeAny, field: FieldSpec) {
  return field.required ? schema : schema.optional().nullable();
}

function buildStringSchema(field: FieldSpec) {
  const schema = applyStringValidation(z.string(), field);
  return makeOptional(
    field.required ? schema.min(1, `${field.label} là bắt buộc`) : schema,
    field
  );
}

function buildNumberSchema(field: FieldSpec, currency = false) {
  let schema: z.ZodTypeAny = z.preprocess(
    currency ? parseCurrency : (value) => (isEmptyValue(value) ? undefined : value),
    z.coerce.number({ message: `${field.label} phải là một giá trị số hợp lệ` })
  );

  if (field.validation?.min !== undefined) {
    schema = schema.pipe(
      z.number().min(
        field.validation.min,
        `${field.label} phải lớn hơn hoặc bằng ${field.validation.min}`
      )
    );
  }
  if (field.validation?.max !== undefined) {
    schema = schema.pipe(
      z.number().max(
        field.validation.max,
        `${field.label} phải nhỏ hơn hoặc bằng ${field.validation.max}`
      )
    );
  }

  return makeOptional(schema, field);
}

function buildSelectSchema(field: FieldSpec, multiple = false) {
  const values = field.options?.map((option) => option.value) ?? [];
  const optionMessage = `${field.label} có giá trị không nằm trong danh sách lựa chọn`;

  if (multiple) {
    let schema = z.array(z.string());
    if (values.length > 0) {
      schema = schema.superRefine((items, context) => {
        items.forEach((item, index) => {
          if (!values.includes(item)) {
            context.addIssue({
              code: "custom",
              path: [index],
              message: optionMessage,
            });
          }
        });
      });
    }
    return makeOptional(schema, field);
  }

  let schema = z.string();
  if (values.length > 0) {
    schema = schema.refine((value) => values.includes(value), optionMessage);
  }
  return makeOptional(field.required ? schema : schema.or(z.literal("")), field);
}

function buildRatingSchema(field: FieldSpec) {
  const schema = z.preprocess(
    (value) => (isEmptyValue(value) ? undefined : value),
    z.coerce
    .number({ message: `${field.label} phải là số sao hợp lệ` })
    .int(`${field.label} phải là số nguyên`)
    .min(1, `${field.label} tối thiểu là 1 sao`)
    .max(5, `${field.label} tối đa là 5 sao`)
  );
  return makeOptional(schema, field);
}

function buildPhoneSchema(field: FieldSpec) {
  const schema = applyStringValidation(
    z
      .string()
      .regex(
        /^(?:\+84|0)(?:3|5|7|8|9)\d{8}$/,
        `${field.label} không đúng định dạng số điện thoại Việt Nam`
      ),
    field
  );
  return makeOptional(
    field.required
      ? schema.min(1, `${field.label} là bắt buộc`)
      : schema.or(z.literal("")),
    field
  );
}

function buildFileSchema(field: FieldSpec) {
  const schema = z.string().refine(
    (value) => {
      if (!value.trim()) return !field.required;
      try {
        const parsed = JSON.parse(value) as unknown;
        return typeof parsed === "object" && parsed !== null;
      } catch {
        return /^https?:\/\//.test(value);
      }
    },
    `${field.label} cần là URL hoặc metadata file hợp lệ`
  );
  return makeOptional(schema, field);
}

function buildSignatureSchema(field: FieldSpec) {
  const schema = z.string().refine(
    (value) => {
      if (!value.trim()) return !field.required;
      return value.startsWith("data:image/");
    },
    `${field.label} cần là chữ ký hợp lệ`
  );
  return makeOptional(field.required ? schema.min(1, `${field.label} là bắt buộc`) : schema, field);
}

const LocationObjectSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  address: z.string().optional(),
});

function buildLocationSchema(field: FieldSpec) {
  const schema = z.union([
    LocationObjectSchema,
    z.string().refine(
      (value) => {
        if (!value.trim()) return !field.required;
        return true;
      },
      `${field.label} là bắt buộc`
    ),
  ]);
  return makeOptional(schema, field);
}

function buildVietQRSchema(field: FieldSpec) {
  const schema = z.union([
    z.string(),
    z.record(z.string(), z.unknown()),
  ]);
  return makeOptional(schema, field);
}

/** Dựng schema Zod runtime từ metadata FieldSpec của ứng dụng. */
export function buildRuntimeZodSchema(fields: FieldSpec[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    const runtimeField = field.visibleWhen
      ? { ...field, required: false }
      : field;
    let schema: z.ZodTypeAny;

    if (
      runtimeField.component === "NumberInput" ||
      runtimeField.dataType === "number"
    ) {
      schema = buildNumberSchema(runtimeField);
    } else if (
      runtimeField.component === "CurrencyInput" ||
      runtimeField.dataType === "currency"
    ) {
      schema = buildNumberSchema(runtimeField, true);
    } else if (
      runtimeField.component === "Rating" ||
      runtimeField.dataType === "rating"
    ) {
      schema = buildRatingSchema(runtimeField);
    } else if (
      runtimeField.component === "DatePicker" ||
      runtimeField.dataType === "date"
    ) {
      const dateSchema = z.preprocess(
        (value) => (isEmptyValue(value) ? undefined : value),
        z.coerce.date({
          message: `${runtimeField.label} phải là ngày hợp lệ`,
        })
      );
      schema = makeOptional(dateSchema, runtimeField);
    } else if (
      runtimeField.component === "Checkbox" ||
      runtimeField.dataType === "boolean"
    ) {
      schema = z.coerce.boolean().default(false);
    } else if (runtimeField.component === "Select") {
      schema = buildSelectSchema(runtimeField);
    } else if (
      runtimeField.component === "MultiSelect" ||
      runtimeField.dataType === "multiselect"
    ) {
      schema = buildSelectSchema(runtimeField, true);
    } else if (
      runtimeField.component === "PhoneInput" ||
      runtimeField.dataType === "phone"
    ) {
      schema = buildPhoneSchema(runtimeField);
    } else if (
      runtimeField.component === "FileUpload" ||
      runtimeField.dataType === "file"
    ) {
      schema = buildFileSchema(runtimeField);
    } else if (
      runtimeField.component === "SignaturePad" ||
      runtimeField.dataType === "signature"
    ) {
      schema = buildSignatureSchema(runtimeField);
    } else if (
      runtimeField.component === "LocationPicker" ||
      runtimeField.dataType === "location"
    ) {
      schema = buildLocationSchema(runtimeField);
    } else if (
      runtimeField.component === "VietQRInput" ||
      runtimeField.dataType === "vietqr"
    ) {
      schema = buildVietQRSchema(runtimeField);
    } else if (runtimeField.component === "EmailInput") {
      const emailSchema = applyStringValidation(
        z.string().email(`${runtimeField.label} không đúng định dạng email`),
        runtimeField
      );
      schema = makeOptional(
        runtimeField.required
          ? emailSchema.min(1, `${runtimeField.label} là bắt buộc`)
          : emailSchema.or(z.literal("")),
        runtimeField
      );
    } else {
      schema = buildStringSchema(runtimeField);
    }

    shape[field.fieldName] = schema.describe(field.label);
  }

  return z.object(shape).superRefine((values, context) => {
    for (const field of fields) {
      const condition = field.visibleWhen;
      if (!condition || !field.required) continue;

      const actualValue = values[condition.fieldName];
      const expectedValue = condition.value;
      const matches =
        actualValue === expectedValue ||
        String(actualValue ?? "") === String(expectedValue ?? "");
      const isVisible =
        condition.operator === "equals" ? matches : !matches;

      if (isVisible && isEmptyValue(values[field.fieldName])) {
        context.addIssue({
          code: "custom",
          path: [field.fieldName],
          message: `${field.label} là bắt buộc`,
        });
      }
    }
  });
}
