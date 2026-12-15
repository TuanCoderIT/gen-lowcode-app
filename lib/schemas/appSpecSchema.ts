import { z } from "zod";

export const FieldTypeSchema = z.enum([
  "string",
  "number",
  "boolean",
  "date",
  "textarea",
  "currency",
  "phone",
  "multiselect",
  "rating",
  "address",
  "file",
  "signature",
  "vietqr",
  "location",
]);

export const FieldSchema = z.object({
  fieldName: z
    .string()
    .regex(/^[a-z0-9_]+$/, "Field name must be snake_case")
    .describe("Unique snake_case identifier for the field, e.g. full_name, phone_number"),
  label: z.string().min(1).describe("Human-readable label for UI display"),
  dataType: FieldTypeSchema,
  component: z.enum([
    "TextInput",
    "NumberInput",
    "EmailInput",
    "Select",
    "DatePicker",
    "Checkbox",
    "Textarea",
    "CurrencyInput",
    "PhoneInput",
    "MultiSelect",
    "Rating",
    "AddressInput",
    "FileUpload",
    "SignaturePad",
    "VietQRInput",
    "LocationPicker",
  ]),
  required: z.boolean().default(false),
  placeholder: z.string().optional(),
  options: z
    .array(z.object({ label: z.string(), value: z.string() }))
    .optional()
    .describe("Select options if component is Select"),
  validation: z
    .object({
      min: z.number().optional(),
      max: z.number().optional(),
      minLength: z.number().optional(),
      maxLength: z.number().optional(),
      pattern: z.string().optional(),
    })
    .optional(),
  defaultValue: z.string().optional(),
  displayInTable: z.boolean().default(true),
  isPublic: z.boolean().default(true).optional(),
  isInternalOnly: z
    .boolean()
    .optional()
    .describe("True when this field is for internal staff only (e.g. cost, status, tuition fee, assignee)."),
  visibleWhen: z
    .object({
      fieldName: z.string(),
      operator: z.enum(["equals", "not_equals"]),
      value: z.unknown(),
    })
    .optional(),
  relation: z
    .object({
      targetEntity: z.string(),
      displayField: z.string(),
    })
    .optional()
    .describe("Only set when this field is a foreign-key lookup to another entity; otherwise omit completely."),
  vietqrConfig: z
    .object({
      bankId: z.string().optional(),
      accountNo: z.string().optional(),
      accountName: z.string().optional(),
      amountField: z.string().optional(),
      descriptionField: z.string().optional(),
    })
    .optional()
    .describe("Optional VietQR configuration when component is VietQRInput; otherwise omit."),
});

export const EntitySchema = z.object({
  entityName: z.string().describe("PascalCase entity name, e.g. Employee, Order"),
  tableName: z.string().describe("snake_case table name, e.g. employees, orders"),
  displayName: z.string().describe("Vietnamese display name, e.g. Nhân Viên, Đơn Hàng"),
  publicRole: z
    .enum(["intake", "internal"])
    .optional()
    .describe("Use 'intake' for entities accepting external submissions (orders, bookings, leads), 'internal' for back-office tables."),
  fields: z.array(FieldSchema),
});

export const ViewModeSchema = z.enum(["table", "dashboard", "kanban"]);

export const SavedViewSchema = z.object({
  viewId: z.string().min(1),
  name: z.string().min(1),
  entityName: z.string().min(1),
  filter: z.string().default(""),
  sort: z
    .array(z.object({ id: z.string(), desc: z.boolean() }))
    .default([]),
  viewMode: ViewModeSchema.default("table"),
});

export const SavedViewsConfigSchema = z.object({
  defaultView: ViewModeSchema.default("table"),
  items: z.array(SavedViewSchema).default([]),
});

export const NarrativeInsightSchema = z.object({
  summary: z.string(),
  trends: z.array(z.string()),
  anomalies: z.array(z.string()),
  recommendations: z.array(z.string()),
});

export const SchemaAdviceItemSchema = z.object({
  targetFieldName: z.string(),
  suggestionType: z.enum([
    "label",
    "validation",
    "field",
    "display",
    "layout",
  ]),
  title: z.string(),
  reason: z.string(),
  instructionPrompt: z.string(),
});

export const SchemaAdviceSchema = z.object({
  suggestions: z.array(SchemaAdviceItemSchema),
});

export const WorkflowTransitionSchema = z.object({
  from: z.string(),
  to: z.string(),
  assigneeRole: z.string().optional(),
  conditionNote: z.string().optional(),
});

export const WorkflowSchema = z.object({
  statusField: z.string(),
  transitions: z.array(WorkflowTransitionSchema),
});

export const LocaleSchema = z.object({
  language: z.enum(["vi", "en"]),
  currency: z.enum(["VND", "USD"]),
  timezone: z.string(),
  dateFormat: z.enum(["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]),
});

export const FormUxAdviceSchema = z.object({
  sections: z.array(
    z.object({
      title: z.string(),
      fieldNames: z.array(z.string()),
      description: z.string().optional(),
    })
  ),
  fieldOrder: z.array(z.string()),
  fieldUpdates: z.array(
    z.object({
      fieldName: z.string(),
      label: z.string().optional(),
      placeholder: z.string().optional(),
      validation: z
        .object({
          min: z.number().optional(),
          max: z.number().optional(),
          minLength: z.number().optional(),
          maxLength: z.number().optional(),
          pattern: z.string().optional(),
        })
        .optional(),
    })
  ),
});

export const PermissionsSchema = z.object({
  editorCanDelete: z.boolean().optional(),
  viewerCanExport: z.boolean().optional(),
});

export const AppSpecSchema = z.object({
  appId: z.string().describe("Unique slug starting with app_, e.g. app_hr_management"),
  appName: z.string().describe("Application name, e.g. Quản Lý Nhân Sự"),
  description: z.string().optional().default(""),
  version: z.string().default("1.0.0"),
  workspaceId: z.string().default("default"),
  permissions: PermissionsSchema.optional(),
  webhookUrl: z.string().optional(),
  theme: z
    .enum(["blue", "emerald", "violet", "amber", "rose"])
    .default("blue")
    .describe("Visual theme selected for the application based on its domain"),
  savedViews: SavedViewsConfigSchema.optional(),
  workflow: WorkflowSchema.optional(),
  locale: LocaleSchema.default({
    language: "vi",
    currency: "VND",
    timezone: "Asia/Ho_Chi_Minh",
    dateFormat: "DD/MM/YYYY",
  }),
  publicForm: z
    .object({
      // undefined = ứng dụng cũ, vẫn mở biểu mẫu như trước; false = chưa được quản trị viên bật.
      isEnabled: z.boolean().optional(),
      expiresAt: z.string().optional(),
      thankYouMessage: z.string().optional(),
      preventDuplicateField: z.string().optional(),
    })
    .optional(),
  entities: z.array(EntitySchema),
});

export type AppSpec = z.infer<typeof AppSpecSchema>;
export type AppTheme = AppSpec["theme"];
export type FieldType = z.infer<typeof FieldTypeSchema>;
export type FieldSpec = z.infer<typeof FieldSchema>;
export type EntitySpec = z.infer<typeof EntitySchema>;
export type ViewMode = z.infer<typeof ViewModeSchema>;
export type SavedView = z.infer<typeof SavedViewSchema>;
export type SavedViewsConfig = z.infer<typeof SavedViewsConfigSchema>;
export type NarrativeInsight = z.infer<typeof NarrativeInsightSchema>;
export type SchemaAdviceItem = z.infer<typeof SchemaAdviceItemSchema>;
export type SchemaAdvice = z.infer<typeof SchemaAdviceSchema>;
export type WorkflowTransition = z.infer<typeof WorkflowTransitionSchema>;
export type Workflow = z.infer<typeof WorkflowSchema>;
export type LocaleConfig = z.infer<typeof LocaleSchema>;
export type PermissionsConfig = z.infer<typeof PermissionsSchema>;
export type FormUxAdvice = z.infer<typeof FormUxAdviceSchema>;
 