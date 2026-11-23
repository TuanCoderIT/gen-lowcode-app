# TÀI LIỆU PHÂN TÍCH NGHIỆP VỤ & HƯỚNG DẪN TRIỂN KHAI KỸ THUẬT
## Dự án: Generative Low-code System (GenLCDP) - Kiến trúc Server Actions & AutoForm

---

## 1. TỔNG QUAN DỰ ÁN & BÀI TOÁN NGHIỆP VỤ

### 1.1 Bối cảnh Nghiệp vụ (Business Context)
Các doanh nghiệp vừa và nhỏ (SME) hoặc các phòng ban nội bộ gặp rào cản lớn về chi phí và thời gian khi phát triển các phần mềm quản lý CRUD cơ bản (CRM, ERP mini, Quản lý kho, Quản lý tác vụ). Phương pháp lập trình truyền thống mất từ $4 - 12$ tuần, trong khi các giải pháp Low-code hiện tại vẫn đòi hỏi thao tác kéo-thả (drag-and-drop) phức tạp và kiến thức về logic dữ liệu.

**Generative Low-code System (GenLCDP)** ra đời nhằm giải quyết bài toán này bằng cách ứng dụng AI Generative: Chuyển đổi mô tả bằng ngôn ngữ tự nhiên (Prompt) thành ứng dụng quản trị hoàn chỉnh (UI Form qua AutoForm, Dynamic Table qua TanStack Table, Data Model, Type-safe Server Actions) trong vòng vài giây.

### 1.2 Đối tượng sử dụng (Target Users)
- **Citizen Developer / Business User:** Nhân viên nghiệp vụ không có kiến thức lập trình, muốn khởi tạo nhanh công cụ quản lý dữ liệu.
- **System Admin / Power User:** Trưởng phòng ban cần tùy chỉnh chuyên sâu schema, phân quyền người dùng và quản lý quy trình.
- **Developer Core:** Kỹ sư hệ thống chịu trách nhiệm mở rộng Runtime Core và bảo trì các module AI Pipeline.

### 1.3 Giá trị mang lại (Value Proposition)
- **Giảm $90\%$ thời gian khởi tạo (Time-to-Market):** Tạo ứng dụng từ Prompt trong chưa đầy $30\text{ giây}$.
- **Tối ưu hóa chi phí phát triển (Zero-Code Overhead):** Không cần viết thủ công REST API routes hay tự build Form Renderer phức tạp nhờ Next.js 15 Server Actions và AutoForm.
- **Type-safe 100% End-to-End:** Kết hợp Vercel AI SDK (`generateObject`), Zod Schema, Prisma ORM và AutoForm đảm bảo kiểm soát kiểu dữ liệu tĩnh từ AI đến UI.
- **Khả năng mở rộng linh hoạt (Dynamic Scalability):** Hệ thống lưu trữ dữ liệu dạng `JSONB` cho phép thay đổi cấu trúc bảng linh hoạt mà không cần Migrate cơ sở dữ liệu vật lý.

---

## 2. PHẠM VI DỰ ÁN (PROJECT SCOPE)

| Hạng mục | Trong phạm vi (In-Scope) | Ngoài phạm vi (Out-of-Scope) |
| :--- | :--- | :--- |
| **Giao diện (UI/UX)** | Auto-generate Form bằng `@autoform/shadcn`, Dynamic Table qua TanStack Table, Filter, Pagination. | Tùy chỉnh CSS/JS tự do, kéo-thả canvas phức tạp như Figma. |
| **Xử lý AI** | Sinh App Spec JSON từ Prompt bằng Vercel AI SDK `generateObject`, hỗ trợ chỉnh sửa (Refine Prompt) giữ nguyên cấu trúc cũ. | Tự động tạo Workflow Engine phức tạp (BPMN), tự động sinh mã nguồn (Code Gen). |
| **Quản lý Dữ liệu** | Lưu trữ schema động PostgreSQL `JSONB`, thao tác trực tiếp qua Server Actions (`actions/runtimeActions.ts`). | Quản lý đa cơ sở dữ liệu (Multi-database support như Oracle, SQL Server). |
| **Xác thực & Phân quyền** | Authenticate cơ bản (JWT/Session), phân quyền mức App (Role-based: Admin, User). | Phân quyền chi tiết tới từng dòng dữ liệu (Row-Level Security phức tạp). |

---

## 3. THIẾT KẾ KIẾN TRÚC HỆ THỐNG

### 3.1 Mô hình Kiến trúc Chi tiết (Architecture Diagram)

```text
[ User Input (Prompt / Refine) ] ---> [ Frontend (Next.js 15 App Router) ]
                                                |
                                                v
                              [ Next.js 15 Server Actions (Type-safe) ]
                                                |
               +--------------------------------+--------------------------------+
               |                                                                 |
               v                                                                 v
     [ AI Pipeline Engine ]                                           [ Dynamic Runtime Engine ]
  - Vercel AI SDK (`ai` + `@ai-sdk/google`)                          - Server Action: `actions/runtimeActions.ts`
  - Model: Gemini 2.5 Flash (`google("gemini-2.5-flash")`)           - Generic JSONB CRUD Handler (Prisma)
  - Native Structured Outputs (`generateObject` + Zod)               - AutoForm (`@autoform/shadcn`) Form Renderer
  - Action: `generateAppAction` & `refineAppAction`                  - TanStack Table (React Table v8)
               |                                                                 |
               +--------------------------------+--------------------------------+
                                                |
                                                v
                                   [ Database (PostgreSQL) ]
                                     - App Definitions (app_definitions)
                                     - Dynamic Records (app_data_records JSONB)
```

### 3.2 Luồng Dữ liệu (Data Flow)
1. **Bước 1 (Generation):** Người dùng nhập Prompt: *"Tạo app quản lý nhân sự gồm tên, email, lương, ngày vào làm"*.
2. **Bước 2 (AI Processing với Vercel AI SDK):** Gọi Server Action `generateAppAction(prompt)` $\rightarrow$ Chạy `generateObject` với model Gemini 2.5 Flash và Zod Schema `AppSpecSchema` $\rightarrow$ Trả về object đã được validate type-safe 100%.
3. **Bước 3 (Persist):** Server Action lưu App Spec vào bảng `app_definitions` thông qua Prisma.
4. **Bước 4 (Rendering):** Frontend nhận App Spec JSON $\rightarrow$ Render Form tự động qua `@autoform/shadcn` và Bảng dữ liệu qua TanStack Table.
5. **Bước 5 (Execution & CRUD):** Thao tác dữ liệu gọi trực tiếp Server Actions trong `actions/runtimeActions.ts` (`createRecord`, `getRecords`, `updateRecord`, `deleteRecord`) $\rightarrow$ Lưu trữ cột `JSONB` của bảng `app_data_records` $\rightarrow$ Tự động `revalidatePath`.
6. **Bước 6 (Refinement):** Người dùng yêu cầu chỉnh sửa prompt $\rightarrow$ Gọi `refineAppAction(appId, refinePrompt)` $\rightarrow$ Cập nhật schema mà vẫn giữ nguyên các `fieldName` cũ.

### 3.3 Bộ Công nghệ Sử dụng (Tech Stack)
- **Framework Full-stack:** Next.js 15 (App Router, Server Actions, TypeScript).
- **UI & Styling:** Tailwind CSS v4 + `shadcn/ui` + Lucide Icons.
- **Form & Dynamic Table:** `@autoform/shadcn` (`@autoform/react`, `@autoform/zod`), TanStack Table (React Table v8), React Hook Form, Zod.
- **Database & ORM:** PostgreSQL (Supabase / Neon / Local) + Prisma ORM.
- **AI Integration:** Vercel AI SDK (`ai` + `@ai-sdk/google`) với `generateObject` và model `gemini-2.5-flash`.
- **Package Manager:** pnpm.

---

## 4. DATA CONTRACT & SCHEMA SPECIFICATION

Mọi ứng dụng tạo bởi hệ thống được định nghĩa bằng một khung cấu trúc JSON Schema chuẩn hóa (App Spec Document).

### 4.1 Schema Mẫu (App Spec JSON)

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "appId": "app_hr_management_001",
  "appName": "Quản Lý Nhân Sự",
  "description": "Ứng dụng quản lý danh sách nhân sự và thông tin hợp đồng",
  "version": "1.0.0",
  "entities": [
    {
      "entityName": "Employee",
      "tableName": "employees",
      "displayName": "Nhân Viên",
      "fields": [
        {
          "fieldName": "full_name",
          "label": "Họ và Tên",
          "dataType": "string",
          "component": "TextInput",
          "required": true,
          "validation": { "minLength": 2, "maxLength": 100 },
          "displayInTable": true
        },
        {
          "fieldName": "email",
          "label": "Email Công Ty",
          "dataType": "string",
          "component": "EmailInput",
          "required": true,
          "validation": { "pattern": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$" },
          "displayInTable": true
        },
        {
          "fieldName": "salary",
          "label": "Mức Lương (VNĐ)",
          "dataType": "number",
          "component": "NumberInput",
          "required": false,
          "validation": { "min": 0 },
          "displayInTable": true
        },
        {
          "fieldName": "status",
          "label": "Trạng Thái",
          "dataType": "string",
          "component": "Select",
          "options": [
            { "label": "Chính thức", "value": "ACTIVE" },
            { "label": "Thử việc", "value": "PROBATION" },
            { "label": "Đã nghỉ việc", "value": "RESIGNED" }
          ],
          "required": true,
          "defaultValue": "PROBATION",
          "displayInTable": true
        },
        {
          "fieldName": "start_date",
          "label": "Ngày Bắt Đầu",
          "dataType": "date",
          "component": "DatePicker",
          "required": true,
          "displayInTable": false
        }
      ]
    }
  ]
}
```

---

## 5. QUY TRÌNH XỬ LÝ AI & VERCEL AI SDK

```text
[ Natural Language Prompt ]
            |
            v
[ Server Action: `generateAppAction` / `refineAppAction` ]
            |
            v
[ Vercel AI SDK: `generateObject` + `@ai-sdk/google` ]
  (Model: Gemini 2.5 Flash, Schema: AppSpecSchema)
            |
            v
[ 100% Type-Safe Structured Output (Zod Guardrails) ]
            |
            v
[ Save to Prisma Database & Revalidate UI ]
```

### 5.1 System Prompt & Validation Rules
- Sử dụng trực tiếp `AppSpecSchema` (Zod) làm schema cho `generateObject`.
- Tên trường (`fieldName`) luôn tuân thủ chuẩn `snake_case`.
- Các kiểu dữ liệu (`dataType`): `"string"`, `"number"`, `"boolean"`, `"date"`.
- Các component hỗ trợ: `"TextInput"`, `"NumberInput"`, `"EmailInput"`, `"Select"`, `"DatePicker"`, `"Checkbox"`.
- Trong hàm `refineAppAction`: Bắt buộc AI giữ nguyên các `fieldName` hiện hữu để đảm bảo tính toàn vẹn của dữ liệu đã lưu trong CSDL.

---

## 6. HƯỚNG DẪN TRIỂN KHAI CHI TIẾT DÀNH CHO DEVELOPER

### 6.1 Cấu trúc Thư mục Dự án (Next.js 15 Server Actions)

```text
gen-lowcode-app/
├── actions/
│   ├── aiActions.ts                  # Server Actions: sinh & chỉnh sửa App Spec qua Vercel AI SDK
│   └── runtimeActions.ts             # Server Actions: Generic CRUD cho dữ liệu JSONB
├── app/
│   ├── app/
│   │   └── [appId]/
│   │       └── page.tsx              # Page hiển thị Web App động
│   ├── layout.tsx
│   └── page.tsx                      # Landing page nhập Prompt
├── components/
│   ├── dynamic/
│   │   ├── DynamicForm.tsx           # Form tự động tích hợp @autoform/shadcn
│   │   └── DynamicTable.tsx          # Bảng dữ liệu TanStack Table
│   └── ui/                           # Các component UI của shadcn/ui
├── lib/
│   ├── prisma.ts                     # Prisma Client singleton instance
│   └── schemas/
│       └── appSpecSchema.ts          # Zod validation schema cho App Spec
├── prisma/
│   └── schema.prisma                 # CSDL PostgreSQL Schema
├── public/
├── package.json
└── tailwind.config.js
```

---

### 6.2 Cấu hình CSDL & Prisma Schema (`prisma/schema.prisma`)

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// Bảng lưu trữ bản thiết kế ứng dụng (Meta Schema)
model AppDefinition {
  id          String   @id @default(uuid())
  appId       String   @unique @map("app_id")
  appName     String   @map("app_name")
  description String?
  spec        Json     // Lưu toàn bộ App Spec JSON
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  records     AppDataRecord[]

  @@map("app_definitions")
}

// Bảng lưu trữ toàn bộ dữ liệu thực tế dạng JSONB
model AppDataRecord {
  id          String   @id @default(uuid())
  appId       String   @map("app_id")
  entityName  String   @map("entity_name")
  data        Json     // Dữ liệu linh hoạt của từng bản ghi
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  appDefinition AppDefinition @relation(fields: [appId], references: [appId], onDelete: Cascade)

  @@index([appId, entityName], name: "idx_app_entity")
  @@map("app_data_records")
}
```

---

### 6.3 Zod Schema Validation (`lib/schemas/appSpecSchema.ts`)

```typescript
import { z } from "zod";

export const FieldSchema = z.object({
  fieldName: z
    .string()
    .regex(/^[a-z0-9_]+$/, "Field name must be snake_case")
    .describe("Unique snake_case identifier for the field, e.g. full_name, phone_number"),
  label: z.string().min(1).describe("Human-readable label for UI display"),
  dataType: z.enum(["string", "number", "boolean", "date"]),
  component: z.enum([
    "TextInput",
    "NumberInput",
    "EmailInput",
    "Select",
    "DatePicker",
    "Checkbox",
  ]),
  required: z.boolean().default(false),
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
  defaultValue: z.union([z.string(), z.number(), z.boolean()]).optional(),
  displayInTable: z.boolean().default(true),
});

export const EntitySchema = z.object({
  entityName: z.string().describe("PascalCase entity name, e.g. Employee, Order"),
  tableName: z.string().describe("snake_case table name, e.g. employees, orders"),
  displayName: z.string().describe("Vietnamese display name, e.g. Nhân Viên, Đơn Hàng"),
  fields: z.array(FieldSchema),
});

export const AppSpecSchema = z.object({
  appId: z.string().describe("Unique slug starting with app_, e.g. app_hr_management"),
  appName: z.string().describe("Application name, e.g. Quản Lý Nhân Sự"),
  description: z.string().optional().default(""),
  version: z.string().default("1.0.0"),
  entities: z.array(EntitySchema),
});

export type AppSpec = z.infer<typeof AppSpecSchema>;
export type FieldSpec = z.infer<typeof FieldSchema>;
export type EntitySpec = z.infer<typeof EntitySchema>;
```

---

### 6.4 Server Actions Xử lý AI (`actions/aiActions.ts`)

```typescript
"use server";

import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { Prisma } from "@prisma/client";
import { AppSpecSchema, AppSpec } from "@/lib/schemas/appSpecSchema";
import { prisma } from "@/server/db/prisma";

export async function generateAppAction(prompt: string) {
  try {
    if (!prompt || !prompt.trim()) {
      return { success: false, error: "Prompt is required" };
    }

    const { object: appSpec } = await generateObject({
      model: google("gemini-2.5-flash"),
      schema: AppSpecSchema,
      prompt: `You are an expert Enterprise Data Architect.
Create a structured JSON Application Specification based on user requirements:
"${prompt}"

STRICT RULES:
1. Field names must be snake_case (e.g., full_name, created_at, phone_number).
2. Data types allowed: "string", "number", "boolean", "date".
3. Components allowed: "TextInput", "NumberInput", "EmailInput", "Select", "DatePicker", "Checkbox".
4. If component is "Select", provide options array with { label, value }.
5. Provide a realistic appId starting with app_ (e.g., app_customer_crm).
`,
    });

    let targetAppId = appSpec.appId;
    const existing = await prisma.appDefinition.findUnique({ where: { appId: targetAppId } });
    if (existing) {
      targetAppId = `${targetAppId}_${Date.now().toString(36)}`;
      appSpec.appId = targetAppId;
    }

    const savedApp = await prisma.appDefinition.create({
      data: {
        appId: targetAppId,
        appName: appSpec.appName,
        description: appSpec.description || null,
        spec: appSpec as unknown as Prisma.InputJsonValue,
      },
    });

    return { success: true, app: savedApp };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to generate app";
    return { success: false, error: message };
  }
}

export async function refineAppAction(appId: string, refinePrompt: string) {
  try {
    if (!appId) return { success: false, error: "App ID is required" };
    if (!refinePrompt || !refinePrompt.trim()) return { success: false, error: "Refine prompt is required" };

    const currentApp = await prisma.appDefinition.findUnique({ where: { appId } });
    if (!currentApp) return { success: false, error: `App with ID ${appId} not found` };

    const currentSpec = currentApp.spec as unknown as AppSpec;

    const { object: updatedSpec } = await generateObject({
      model: google("gemini-2.5-flash"),
      schema: AppSpecSchema,
      prompt: `You are an expert Enterprise Data Architect.
You need to update an existing Application Specification based on a user's refinement request.

Current Application Specification:
${JSON.stringify(currentSpec, null, 2)}

User Refinement Request:
"${refinePrompt}"

CRITICAL RULES:
1. PRESERVE all existing field names (fieldName) and entities so existing database records are not broken.
2. Only add new fields or entities, or update labels/components/validation as requested.
3. Keep the original appId (${appId}).
4. Ensure all field names follow snake_case.
`,
    });

    updatedSpec.appId = appId;

    const updatedApp = await prisma.appDefinition.update({
      where: { appId },
      data: {
        appName: updatedSpec.appName,
        description: updatedSpec.description || null,
        spec: updatedSpec as unknown as Prisma.InputJsonValue,
      },
    });

    return { success: true, app: updatedApp };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to refine app";
    return { success: false, error: message };
  }
}
```

---

### 6.5 Server Actions Quản lý Dữ liệu Động (`actions/runtimeActions.ts`)

```typescript
"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";

export type RecordItem = {
  id: string;
  appId: string;
  entityName: string;
  data: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
};

export async function getRecords(appId: string, entityName: string) {
  try {
    const records = await prisma.appDataRecord.findMany({
      where: { appId, entityName },
      orderBy: { createdAt: "desc" },
    });

    const parsed: RecordItem[] = records.map((r) => ({
      id: r.id,
      appId: r.appId,
      entityName: r.entityName,
      data: (r.data as Record<string, unknown>) || {},
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));

    return { success: true, data: parsed };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to get records";
    return { success: false, error: message };
  }
}

export async function createRecord(appId: string, entityName: string, data: Record<string, unknown>) {
  try {
    const newRecord = await prisma.appDataRecord.create({
      data: {
        appId,
        entityName,
        data: data as Prisma.InputJsonValue,
      },
    });

    revalidatePath(`/app/${appId}`);
    return { success: true, id: newRecord.id };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create record";
    return { success: false, error: message };
  }
}

export async function updateRecord(id: string, appId: string, entityName: string, data: Record<string, unknown>) {
  try {
    await prisma.appDataRecord.updateMany({
      where: { id, appId, entityName },
      data: { data: data as Prisma.InputJsonValue },
    });

    revalidatePath(`/app/${appId}`);
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update record";
    return { success: false, error: message };
  }
}

export async function deleteRecord(id: string, appId: string, entityName: string) {
  try {
    await prisma.appDataRecord.deleteMany({
      where: { id, appId, entityName },
    });

    revalidatePath(`/app/${appId}`);
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete record";
    return { success: false, error: message };
  }
}
```

---

## 7. KẾ HOẠCH LỘ TRÌNH THỰC TẾ & MỞ RỘNG ĐATN

```text
[GĐ1: Core Engine & CSDL Generic] ──> [GĐ2: AI Pipeline & Dynamic CRUD] ──> [GĐ3: Mở rộng Visual & Multi-View] ──> [GĐ4: Nghiệm thu]
```

### Giai đoạn 1: Core Engine, CSDL Generic & Server Actions (Hoàn thành 100%)
- [x] Khởi tạo dự án Next.js 15 App Router với TypeScript + Tailwind CSS v4.
- [x] Cấu hình Prisma ORM & PostgreSQL database schema (`app_definitions`, `app_data_records`).
- [x] Khởi tạo Singleton Prisma Client tại `lib/prisma.ts`.
- [x] Viết Server Actions quản lý dữ liệu động (`actions/runtimeActions.ts`: `getRecords`, `createRecord`, `updateRecord`, `deleteRecord`).
- [x] Tích hợp `revalidatePath` tự động làm mới UI và kiểm tra thao tác CRUD trực tiếp trên cột `JSONB`.

### Giai đoạn 2: AI Pipeline & Dynamic UI Engine (Hoàn thành 100%)
- [x] Định nghĩa Zod Schema cho `AppSpec` chuẩn hóa tại `lib/schemas/appSpecSchema.ts`.
- [x] Tích hợp Vercel AI SDK (`ai` + `@ai-sdk/google`) dùng `generateObject` với Gemini 3.5 Flash (`actions/aiActions.ts`).
- [x] Cài đặt và cấu hình đầy đủ bộ UI components Shadcn (`button`, `input`, `select`, `checkbox`, `dialog`, `calendar`, `table`...).
- [x] Xây dựng Dynamic Form bằng React Hook Form + Zod Runtime (`components/dynamic/DynamicForm.tsx`).
- [x] Xây dựng Dynamic Table hiển thị dữ liệu qua `TanStack Table` (`components/dynamic/DynamicTable.tsx`).
- [x] Xây dựng trang Web App động `app/app/[appId]/page.tsx` và `components/dynamic/AppClientView.tsx`.
- [x] Xây dựng Landing Page nhập prompt và hiển thị danh sách ứng dụng tại `app/page.tsx`.
- [x] Tích hợp Server Action `refineAppAction` hỗ trợ sửa đổi cấu trúc app qua prompt mà vẫn giữ nguyên schema và dữ liệu cũ.

### Giai đoạn 3: Tính năng Mở rộng Demo ĐATN (Lộ trình A đến Z)
- [x] **Bước 1: Smart Theming** - AI tự động gắn tông màu (`theme: blue | emerald | violet | amber | rose`) theo ngữ cảnh prompt, render theme màu động trên toàn bộ ứng dụng.
- [x] **Bước 2: AI Mock Data Generator** - Server Action `generateMockDataAction` sinh nhanh 5–10 bản ghi mẫu thực tế nạp thẳng vào cột `JSONB` qua Prisma.
- [x] **Bước 3: Dashboard & Analytics View** - Component `DynamicDashboard.tsx` tự động tính 3-4 KPI Cards và vẽ biểu đồ Bar/Pie Chart (Recharts) từ dữ liệu hiện có.
- [x] **Bước 4: Kanban Board View** - Component `DynamicKanban.tsx` kéo-thả card cập nhật trạng thái trực tiếp bằng `@hello-pangea/dnd`.
- [x] **Bước 5: Public Form Sharing** - Route công khai `app/share/[appId]/page.tsx` cho phép người ngoài gửi dữ liệu vào bảng quản trị, có kiểm soát `isPublic`, copy link và QR code.

### Giai đoạn 4: Phân tích dữ liệu & Năng suất quản trị
- [x] **Bước 6: Data Quality Center** - Quét JSONB theo `AppSpec`, tính điểm hoàn thiện và phát hiện lỗi dữ liệu/trùng lặp.
- [x] **Bước 7: AI Narrative Insights** - AI nhận aggregate đã tính sẵn để trả về summary, xu hướng, bất thường và khuyến nghị theo Zod.
- [x] **Bước 8: Saved Views và Export** - Lưu filter/sort/view mode trong `AppDefinition.spec`, export CSV/JSON phía client.
- [x] **Bước 9: AI Schema Advisor** - Đề xuất cải tiến schema và truyền `instructionPrompt` vào `refineAppAction`.

### Giai đoạn 5: Benchmark, Tối ưu & Báo cáo Nghiệm thu
- [ ] Thực hiện Benchmark: đo thời gian phản hồi AI, độ chính xác của JSON schema và độ trễ Server Actions.
- [ ] Hoàn thiện tài liệu báo cáo ĐATN, Slide thuyết trình và Video Demo kịch bản thực chiến.

---

## 8. BỘ CHỈ SỐ BÁO CÁO NGHIỆM THU (METRICS & BENCHMARKS)

| Nhóm Chỉ số | Tên Chỉ số (Metric) | Target Benchmark | Phương pháp Đo lường |
| :--- | :--- | :--- | :--- |
| **AI Performance** | **JSON Schema Accuracy Rate** | $\ge 98\%$ | Tỷ lệ JSON trả về từ Vercel AI SDK hợp lệ ngay lập tức qua `generateObject`. |
| **AI Performance** | **Generation Latency** | $< 5\text{ seconds}$ | Thời gian trung bình từ khi gửi Prompt đến khi hoàn thành `generateAppAction`. |
| **System Runtime** | **Server Action Latency** | $< 100\text{ ms}$ | Latency cho các Server Action CRUD trên dữ liệu JSONB. |
| **User Experience** | **Task Completion Rate** | $> 95\%$ | Người dùng tạo và tinh chỉnh thành công app mong muốn qua giao diện tự sinh. |
| **Code Quality** | **Type Safety Coverage** | $100\%$ | Toàn bộ luồng từ AI Structured Output đến Database và UI đạt chuẩn TypeScript không dùng `any`. |
