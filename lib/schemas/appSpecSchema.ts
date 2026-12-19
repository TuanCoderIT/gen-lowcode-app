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
  "line_items",
]);

const DocumentKeySchema = z.string().regex(/^[a-z0-9][a-z0-9_]*$/).max(100);
const FormulaOperandSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("number"), value: z.number() }),
  z.object({ kind: z.literal("field"), field: DocumentKeySchema }),
  z.object({ kind: z.literal("sum"), items: DocumentKeySchema, column: DocumentKeySchema }),
]);
const FormulaSchema = z.object({
  operation: z.enum(["value", "add", "subtract", "multiply", "divide"]),
  operands: z.array(FormulaOperandSchema).min(1).max(2),
  decimals: z.number().int().min(0).max(6).optional(),
});
const LineItemColumnSchema = z.object({
  fieldName: DocumentKeySchema,
  label: z.string().trim().min(1).max(100),
  dataType: z.enum(["string", "number", "currency"]),
  required: z.boolean().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  relation: z.object({ targetEntity: z.string().min(1), displayField: DocumentKeySchema }).optional(),
  formula: FormulaSchema.optional(),
  valueFrom: z.object({
    relationColumn: DocumentKeySchema,
    sourceField: DocumentKeySchema,
  }).optional().describe("Internal numeric column only. Copy a number from the record selected in another relation column on this row, and store it on the document."),
});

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
    "LineItems",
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
  formula: FormulaSchema.optional(),
  lineItems: z.object({
    columns: z.array(LineItemColumnSchema).min(1).max(12),
    maxRows: z.number().int().min(1).max(200).optional(),
  }).optional(),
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

const BusinessScalarSchema = z.union([z.string().max(4000), z.number(), z.boolean(), z.null()]);
const BusinessFieldNameSchema = z.string().regex(/^[a-z0-9_]+$/).max(100);
const BusinessValueSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("literal"), value: BusinessScalarSchema }),
  z.object({ kind: z.literal("field"), field: BusinessFieldNameSchema }),
  z.object({ kind: z.literal("recordId") }),
  z.object({ kind: z.literal("userId") }),
  z.object({
    kind: z.literal("calculate"),
    field: BusinessFieldNameSchema,
    operator: z.enum(["add", "subtract", "multiply"]),
    operand: z.number(),
  }),
]);
const BusinessAssignmentSchema = z.object({
  field: BusinessFieldNameSchema,
  value: BusinessValueSchema,
});

export const BusinessActionSchema = z.object({
  id: BusinessFieldNameSchema,
  label: z.string().trim().min(1).max(100),
  minimumRole: z.enum(["EDITOR", "ADMIN", "OWNER"]),
  allowBatch: z.boolean().optional(),
  conditions: z.array(z.object({
    field: BusinessFieldNameSchema,
    operator: z.enum(["eq", "ne", "gt", "gte", "lt", "lte"]),
    value: BusinessScalarSchema,
  })).max(12),
  updates: z.array(BusinessAssignmentSchema).max(20),
  stockAdjustment: z.object({
    itemsField: BusinessFieldNameSchema,
    productColumn: DocumentKeySchema,
    quantityColumn: DocumentKeySchema,
    stockField: BusinessFieldNameSchema,
    direction: z.enum(["decrease", "increase"]),
  }).optional().describe("Post all rows of a line-items field once. The product column must link to records with a numeric stock field."),
  related: z.discriminatedUnion("kind", [
    z.object({
      kind: z.literal("create"),
      entityName: z.string().min(1).max(100),
      values: z.array(BusinessAssignmentSchema).min(1).max(30),
    }),
    z.object({
      kind: z.literal("update"),
      relationField: BusinessFieldNameSchema,
      values: z.array(BusinessAssignmentSchema).min(1).max(30),
    }),
  ]).optional(),
});

export const BusinessRulesSchema = z.object({
  actions: z.array(BusinessActionSchema).max(20),
  managedFields: z.array(z.object({
    field: BusinessFieldNameSchema,
    initialValue: BusinessScalarSchema,
  })).max(20),
  access: z.object({
    assignmentField: BusinessFieldNameSchema,
    editors: z.enum(["all", "assigned"]),
    viewers: z.enum(["all", "assigned"]),
  }).optional(),
}).describe("Optional server-enforced business actions and direct user assignment for an entity. Omit when unnecessary.");

export const PrintTemplateSchema = z.object({
  enabled: z.boolean().default(true),
  title: z.string().trim().min(1).max(100),
  paper: z.enum(["a4", "receipt80"]).default("a4"),
  headerFields: z.array(BusinessFieldNameSchema).max(16),
  lineItems: z.object({
    field: BusinessFieldNameSchema,
    columns: z.array(DocumentKeySchema).min(1).max(12),
  }).optional(),
  totalFields: z.array(BusinessFieldNameSchema).max(8),
  footer: z.string().trim().max(500).optional(),
});

export const BookingSchema = z.object({
  resourceField: BusinessFieldNameSchema,
  startField: BusinessFieldNameSchema,
  endField: BusinessFieldNameSchema,
  titleField: BusinessFieldNameSchema.optional(),
  publicSlots: z.object({
    weekdays: z.array(z.number().int().min(1).max(7)).min(1).max(7),
    opensAt: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
    closesAt: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
    durationMinutes: z.number().int().min(5).max(720),
    bookingDays: z.number().int().min(1).max(60),
  }).optional(),
  status: z.object({
    field: BusinessFieldNameSchema,
    initial: z.string().min(1),
    blocking: z.array(z.string().min(1)).min(1).max(20),
  }).optional(),
});

export const GroupAccessSchema = z.object({
  groupField: BusinessFieldNameSchema,
  membershipEntity: z.string().min(1).max(100),
  membershipGroupField: BusinessFieldNameSchema,
  membershipUserField: BusinessFieldNameSchema,
  restrictEditors: z.boolean().default(false),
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
  business: BusinessRulesSchema.optional(),
  printTemplate: PrintTemplateSchema.optional(),
  booking: BookingSchema.optional(),
  groupAccess: GroupAccessSchema.optional(),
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

export const RowLevelSecuritySchema = z.object({
  enabled: z.boolean().default(false),
  editorScope: z.enum(["all", "own"]).default("all"),
  viewerScope: z.enum(["all", "own"]).default("own"),
  publicReadEntities: z.array(z.string()).optional(),
});

export const RoleAliasesSchema = z.object({
  OWNER: z.string().optional(),
  ADMIN: z.string().optional(),
  EDITOR: z.string().optional(),
  VIEWER: z.string().optional(),
});

export const EndUserPortalSchema = z.object({
  enabled: z.boolean().default(false),
  defaultRole: z.enum(["VIEWER", "EDITOR"]).default("VIEWER"),
  allowedEmailDomains: z.array(z.string()).optional(),
  inviteCode: z.string().optional(),
  welcomeTitle: z.string().optional(),
  welcomeDescription: z.string().optional(),
});

export const PermissionsSchema = z.object({
  editorCanDelete: z.boolean().optional(),
  viewerCanExport: z.boolean().optional(),
  rowLevelSecurity: RowLevelSecuritySchema.optional(),
  roleAliases: RoleAliasesSchema.optional(),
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
  endUserPortal: EndUserPortalSchema.optional(),
  entities: z.array(EntitySchema),
});

export type AppSpec = z.infer<typeof AppSpecSchema>;
export type AppTheme = AppSpec["theme"];
export type FieldType = z.infer<typeof FieldTypeSchema>;
export type FieldSpec = z.infer<typeof FieldSchema>;
export type LineItemColumn = z.infer<typeof LineItemColumnSchema>;
export type FieldFormula = z.infer<typeof FormulaSchema>;
export type EntitySpec = z.infer<typeof EntitySchema>;
export type BookingConfig = z.infer<typeof BookingSchema>;
export type GroupAccess = z.infer<typeof GroupAccessSchema>;
export type PublicSlotConfig = NonNullable<BookingConfig["publicSlots"]>;
export type PrintTemplate = z.infer<typeof PrintTemplateSchema>;
export type BusinessAction = z.infer<typeof BusinessActionSchema>;
export type BusinessRules = z.infer<typeof BusinessRulesSchema>;
export type ViewMode = z.infer<typeof ViewModeSchema>;
export type SavedView = z.infer<typeof SavedViewSchema>;
export type SavedViewsConfig = z.infer<typeof SavedViewsConfigSchema>;
export type NarrativeInsight = z.infer<typeof NarrativeInsightSchema>;
export type SchemaAdviceItem = z.infer<typeof SchemaAdviceItemSchema>;
export type SchemaAdvice = z.infer<typeof SchemaAdviceSchema>;
export type WorkflowTransition = z.infer<typeof WorkflowTransitionSchema>;
export type Workflow = z.infer<typeof WorkflowSchema>;
export type LocaleConfig = z.infer<typeof LocaleSchema>;
export type RowLevelSecurityConfig = z.infer<typeof RowLevelSecuritySchema>;
export type RoleAliasesConfig = z.infer<typeof RoleAliasesSchema>;
export type EndUserPortalConfig = z.infer<typeof EndUserPortalSchema>;
export type PermissionsConfig = z.infer<typeof PermissionsSchema>;
export type FormUxAdvice = z.infer<typeof FormUxAdviceSchema>;
