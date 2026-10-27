# TÀI LIỆU PHÂN TÍCH NGHIỆP VỤ & HƯỚNG DẪN TRIỂN KHAI KỸ THUẬT
## Dự án: Generative Low-code System (GenLCDP)

---

## 1. TỔNG QUAN DỰ ÁN & BÀI TOÁN NGHIỆP VỤ

### 1.1 Bối cảnh Nghiệp vụ (Business Context)
Các doanh nghiệp vừa và nhỏ (SME) hoặc các phòng ban nội bộ gặp rào cản lớn về chi phí và thời gian khi phát triển các phần mềm quản lý CRUD cơ bản (CRM, ERP mini, Quản lý kho, Quản lý tác vụ). Phương pháp lập trình truyền thống mất từ $4 - 12$ tuần, trong khi các giải pháp Low-code hiện tại vẫn đòi hỏi thao tác kéo-thả (drag-and-drop) phức tạp và kiến thức về logic dữ liệu.

**Generative Low-code System (GenLCDP)** ra đời nhằm giải quyết bài toán này bằng cách ứng dụng AI Generative: Chuyển đổi mô tả bằng ngôn ngữ tự nhiên (Prompt) thành ứng dụng quản trị hoàn chỉnh (UI Form, Dynamic Table, Data Model, Dynamic API) trong vòng vài giây.

### 1.2 Đối tượng sử dụng (Target Users)
- **Citizen Developer / Business User:** Nhân viên nghiệp vụ không có kiến thức lập trình, muốn khởi tạo nhanh công cụ quản lý dữ liệu.
- **System Admin / Power User:** Trưởng phòng ban cần tùy chỉnh chuyên sâu schema, phân quyền người dùng và quản lý quy trình.
- **Developer Core:** Kỹ sư hệ thống chịu trách nhiệm mở rộng Runtime Core và bảo trì các module AI Pipeline.

### 1.3 Giá trị mang lại (Value Proposition)
- **Giảm $90\%$ thời gian khởi tạo (Time-to-Market):** Tạo ứng dụng từ Prompt trong chưa đầy $30\text{ giây}$.
- **Tối ưu hóa chi phí phát triển (Zero-Code Overhead):** Không cần lập trình viên thiết kế giao diện hay viết API CRUD thủ công.
- **Khả năng mở rộng linh hoạt (Dynamic Scalability):** Hệ thống lưu trữ dữ liệu dạng `JSONB` cho phép thay đổi cấu trúc bảng linh hoạt mà không cần Migrate cơ sở dữ liệu vật lý.

---

## 2. PHẠM VI DỰ ÁN (PROJECT SCOPE)

| Hạng mục | Trong phạm vi (In-Scope) | Ngoài phạm vi (Out-of-Scope) |
| :--- | :--- | :--- |
| **Giao diện (UI/UX)** | Auto-generate Dynamic Form, Dynamic Table, Filter, Pagination, Layout cấu hình theo JSON Spec. | Tùy chỉnh CSS/JS tự do, kéo-thả canvas phức tạp như Figma. |
| **Xử lý AI** | Sinh App Spec JSON từ Prompt, hỗ trợ sửa đổi cấu trúc (Refine Prompt). | Tự động tạo Workflow Engine phức tạp (BPMN), tự động sinh mã nguồn (Code Gen). |
| **Quản lý Dữ liệu** | Lưu trữ schema động sử dụng PostgreSQL `JSONB`, sinh Dynamic CRUD API. | Quản lý đa cơ sở dữ liệu (Multi-database support như Oracle, SQL Server). |
| **Xác thực & Phân quyền** | Authenticate cơ bản (JWT), phân quyền mức App (Role-based: Admin, User). | Phân quyền chi tiết tới từng dòng dữ liệu (Row-Level Security phức tạp). |

---

## 3. THIẾT KẾ KIẾN TRÚC HỆ THỐNG

### 3.1 Mô hình Kiến trúc Chi tiết (Architecture Diagram)

```text
[ User Input (Prompt) ] ---> [ Frontend (Next.js 15 App Router) ]
                                      |
                                      v
                         [ Backend API Route Handlers ]
                                      |
             +------------------------+------------------------+
             |                                                 |
             v                                                 v
  [ AI Pipeline Engine ]                           [ Dynamic Runtime Engine ]
    - System Prompt Engineering                      - Dynamic Router Parser
    - Guardrails & Zod Validation                    - JSON Schema UI Renderer
    - Self-Correction Retry Loop                     - Generic JSONB CRUD Handler
             |                                                 |
             +------------------------+------------------------+
                                      |
                                      v
                         [ Database (PostgreSQL) ]
                           - App Definitions (app_definitions)
                           - Dynamic Records (app_data_records JSONB)
```

### 3.2 Luồng Dữ liệu (Data Flow)
1. **Bước 1 (Generation):** Người dùng nhập: *"Tạo app quản lý nhân sự gồm tên, email, lương, ngày vào làm"*.
2. **Bước 2 (AI Processing):** Backend nhận request $\rightarrow$ Gửi prompt qua AI Engine với Guardrails $\rightarrow$ AI trả về App Spec JSON.
3. **Bước 3 (Validation & Persist):** Backend validate JSON Schema qua Zod. Nếu hợp lệ, lưu App Spec vào bảng `app_definitions`.
4. **Bước 4 (Rendering):** Frontend nhận App Spec JSON $\rightarrow$ Dynamic UI Component render tương ứng (Form nhập liệu, Bảng hiển thị).
5. **Bước 5 (Execution):** Người dùng thao tác CRUD $\rightarrow$ Dynamic Router điều hướng tới Dynamic API Controller $\rightarrow$ Thực thi truy vấn trên cột `JSONB` của bảng `app_data_records`.

### 3.3 Bộ Công nghệ Sử dụng (Tech Stack)
- **Framework Full-stack:** Next.js 15 (App Router, Monorepo TypeScript).
- **UI & Styling:** Tailwind CSS + `shadcn/ui` + Lucide Icons.
- **Form & Dynamic Table:** React Hook Form, Zod, TanStack Table (React Table v8).
- **Database & ORM:** PostgreSQL (Supabase / Neon) + Prisma ORM / Drizzle ORM.
- **AI Integration:** Vercel AI SDK + Google Gemini 1.5 Flash / OpenAI GPT-4o-mini (Structured Outputs / JSON Mode).
- **Công cụ:** pnpm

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

## 5. QUY TRÌNH XỬ LÝ AI & GUARDRAILS

```text
[ Natural Language Prompt ]
            |
            v
[ System Prompt + Strict JSON Schema Definition ]
            |
            v
[ LLM Provider (Gemini / GPT-4o-mini with JSON Mode) ]
            |
            v
[ Response Parsing ] ---> [ Validation via Zod Schema ]
                                    |
                    +---------------+---------------+
                    | (Pass)                        | (Fail)
                    v                               v
         [ Save & Render App ]         [ Auto Self-Correction Loop ]
                                       (Max 3 retries with error trace)
```

### 5.1 System Prompt Standard
```text
You are an expert Enterprise Data Architect. Your task is to generate a structured JSON Application Specification based on user requirements.

STRICT RULES:
1. Return ONLY a valid JSON object matching the provided JSON Schema.
2. Field names must be snake_case (e.g., full_name, created_at, phone_number).
3. Do not include markdown code block formatting in non-JSON output.
4. Allowed dataTypes: "string", "number", "boolean", "date".
5. Allowed component types: "TextInput", "NumberInput", "EmailInput", "Select", "DatePicker", "Checkbox".
```

---

## 6. HƯỚNG DẪN TRIỂN KHAI CHI TIẾT DÀNH CHO DEVELOPER

### 6.1 Cấu trúc Thư mục Dự án (Next.js 15 Monorepo)

```text
gen-lowcode-app/
├── app/
│   ├── api/
│   │   ├── ai/
│   │   │   └── generate-app/
│   │   │       └── route.ts          # Endpoint gọi AI sinh App Spec Schema
│   │   └── v1/
│   │       └── runtime/
│   │           └── [appId]/
│   │               └── [entityName]/
│   │                   └── route.ts  # Generic CRUD API cho dữ liệu JSONB
│   ├── app/
│   │   └── [appId]/
│   │       └── page.tsx              # Page hiển thị Web App động
│   ├── layout.tsx
│   └── page.tsx                      # Landing page nhập Prompt
├── components/
│   ├── dynamic/
│   │   ├── DynamicForm.tsx           # Component render Form tự động
│   │   ├── DynamicTable.tsx          # Component render Table tự động
│   │   └── FieldRenderer.tsx         # Mapping component theo JSON Spec
│   └── ui/                           # các component của shadcn/ui
├── lib/
│   ├── ai.ts                         # Cấu hình Gemini/OpenAI SDK
│   ├── prisma.ts                     # Prisma Client instance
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
  fieldName: z.string().regex(/^[a-z0-9_]+$/, "Field name must be snake_case"),
  label: z.string().min(1),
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
  options: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
  validation: z.object({
    min: z.number().optional(),
    max: z.number().optional(),
    minLength: z.number().optional(),
    maxLength: z.number().optional(),
    pattern: z.string().optional(),
  }).optional(),
  defaultValue: z.any().optional(),
  displayInTable: z.boolean().default(true),
});

export const EntitySchema = z.object({
  entityName: z.string(),
  tableName: z.string(),
  displayName: z.string(),
  fields: z.array(FieldSchema),
});

export const AppSpecSchema = z.object({
  appId: z.string(),
  appName: z.string(),
  description: z.string().optional(),
  version: z.string().default("1.0.0"),
  entities: z.array(EntitySchema),
});

export type AppSpec = z.infer<typeof AppSpecSchema>;
export type FieldSpec = z.infer<typeof FieldSchema>;
```

---

### 6.4 API Endpoint Sinh Schema AI (`app/api/ai/generate-app/route.ts`)

```typescript
import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { AppSpecSchema } from "@/lib/schemas/appSpecSchema";
import { prisma } from "@/lib/prisma";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: Request) {
  try {
    const { prompt } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });

    const systemPrompt = `
      You are an expert Data Architect. Create an App Spec JSON based on this request: "${prompt}".
      Output must match this structure:
      {
        "appId": "app_<unique_slug>",
        "appName": "<App Name>",
        "description": "<Description>",
        "version": "1.0.0",
        "entities": [
          {
            "entityName": "<EntityName>",
            "tableName": "<table_name>",
            "displayName": "<Display Name>",
            "fields": [
              {
                "fieldName": "<snake_case>",
                "label": "<Label>",
                "dataType": "string|number|boolean|date",
                "component": "TextInput|NumberInput|EmailInput|Select|DatePicker|Checkbox",
                "required": true|false,
                "options": [{"label": "Text", "value": "VAL"}],
                "displayInTable": true|false
              }
            ]
          }
        ]
      }
    `;

    const result = await model.generateContent(systemPrompt);
    const rawJson = JSON.parse(result.response.text());

    // Validate JSON bằng Zod Guardrails
    const validatedSpec = AppSpecSchema.parse(rawJson);

    // Lưu Spec vào Database
    const savedApp = await prisma.appDefinition.create({
      data: {
        appId: validatedSpec.appId,
        appName: validatedSpec.appName,
        description: validatedSpec.description,
        spec: validatedSpec as any,
      },
    });

    return NextResponse.json({ success: true, app: savedApp });
  } catch (error: any) {
    console.error("AI Generation Error:", error);
    return NextResponse.json({ error: error.message || "Failed to generate app" }, { status: 500 });
  }
}
```

---

### 6.5 Dynamic Generic CRUD API (`app/api/v1/runtime/[appId]/[entityName]/route.ts`)

```typescript
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET: Lấy danh sách dữ liệu động
export async function GET(
  req: Request,
  { params }: { params: { appId: string; entityName: string } }
) {
  try {
    const { appId, entityName } = params;

    const records = await prisma.appDataRecord.findMany({
      where: { appId, entityName },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      data: records.map((r) => ({ id: r.id, ...((r.data as object) || {}) })),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Thêm bản ghi dữ liệu động
export async function POST(
  req: Request,
  { params }: { params: { appId: string; entityName: string } }
) {
  try {
    const { appId, entityName } = params;
    const body = await req.json();

    const newRecord = await prisma.appDataRecord.create({
      data: {
        appId,
        entityName,
        data: body,
      },
    });

    return NextResponse.json({ success: true, id: newRecord.id, data: newRecord.data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
```

---

### 6.6 Dynamic Form Component (`components/dynamic/DynamicForm.tsx`)

```tsx
"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { FieldSpec } from "@/lib/schemas/appSpecSchema";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface DynamicFormProps {
  fields: FieldSpec[];
  onSubmit: (data: any) => void;
  loading?: boolean;
}

export const DynamicForm: React.FC<DynamicFormProps> = ({ fields, onSubmit, loading }) => {
  const { register, handleSubmit, formState: { errors } } = useForm();

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 bg-white p-6 rounded-lg border">
      {fields.map((field) => (
        <div key={field.fieldName} className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">
            {field.label} {field.required && <span className="text-red-500">*</span>}
          </label>

          {field.component === "Select" ? (
            <select
              {...register(field.fieldName, { required: field.required })}
              className="border p-2 rounded-md"
            >
              <option value="">-- Chọn --</option>
              {field.options?.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ) : (
            <Input
              type={field.component === "NumberInput" ? "number" : field.component === "EmailInput" ? "email" : "text"}
              {...register(field.fieldName, { required: field.required })}
              placeholder={field.label}
            />
          )}

          {errors[field.fieldName] && (
            <span className="text-xs text-red-500">Trường này là bắt buộc</span>
          )}
        </div>
      ))}

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Đang lưu..." : "Thêm mới"}
      </Button>
    </form>
  );
};
```

---

## 7. KẾ HOẠCH LỘ TRÌNH 4 TUẦN (ACTIONABLE CHECKLIST)

```text
[T1: Core Architecture & Generic DB] ──> [T2: AI Generator & Guardrails] ──> [T3: Dynamic UI Engine] ──> [T4: Refine & Benchmark]
```

### Tuần 1: Dựng Core Engine & CSDL Generic
- [] Khởi tạo dự án Next.js 15 App Router với TypeScript + Tailwind CSS.
- [] Cấu hình Prisma ORM & PostgreSQL database schema (`app_definitions`, `app_data_records`).
- [] Viết Generic CRUD API Routes (`/api/v1/runtime/[appId]/[entityName]`).
- [] Test các lệnh `GET`, `POST`, `DELETE` thao tác trên cột `JSONB` qua Postman.

### Tuần 2: AI Engine & Structured Outputs Guardrail
- [] Định nghĩa Zod Schema cho `AppSpec` chuẩn hóa.
- [] Tích hợp Gemini 1.5 Flash API / OpenAI GPT-4o-mini với Structured Output JSON mode.
- [] Xây dựng màng lọc Validate bằng Zod; tự động retry nếu AI sinh sai JSON format.
- [] Tạo API `/api/ai/generate-app` nhận prompt và tạo bản ghi app thành công.

### Tuần 3: Frontend Dynamic Rendering
- [] Viết Component `<DynamicForm/>` sinh form tự động theo mảng `fields`.
- [] Viết Component `<DynamicTable/>` sinh bảng hiển thị danh sách tự động.
- [] Xây dựng trang `app/[appId]/page.tsx` đọc JSON Spec từ DB và ghép Dynamic UI với Dynamic CRUD API.

### Tuần 4: Iterative Edit, Optimization & Reporting
- [] Thêm tính năng "Refine Prompt": Nhập thêm câu lệnh để bổ sung trường thông tin vào App đã sinh.
- [] Thực hiện Benchmark đo thời gian phản hồi API và tỷ lệ sinh JSON chính xác.
- [] Hoàn thiện tài liệu báo cáo, Slide bảo vệ và Video Demo.

---

## 8. BỘ CHỈ SỐ BÁO CÁO NGHIỆM THU (METRICS & BENCHMARKS)

| Nhóm Chỉ số | Tên Chỉ số (Metric) | Target Benchmark | Phương pháp Đo lường |
| :--- | :--- | :--- | :--- |
| **AI Performance** | **JSON Schema Accuracy Rate** | $\ge 95\%$ | Tỷ lệ JSON trả về từ AI hợp lệ ngay lần đầu tiên không cần Retry. |
| **AI Performance** | **Generation Latency** | $< 8\text{ seconds}$ | Thời gian trung bình từ khi gửi Prompt đến khi render xong UI. |
| **System Runtime** | **API Response Time** | $< 200\text{ ms}$ | Latency cho các thao tác CRUD trên dữ liệu JSONB với $100{,}000\text{ records}$. |
| **User Experience** | **Task Completion Rate** | $> 90\%$ | Người dùng tạo thành công app mong muốn mà không cần can thiệp thủ công. |
| **System Stability** | **Retry Loop Exhaustion** | $< 1\%$ | Tỷ lệ AI thất bại hoàn toàn sau 3 lần retry sửa lỗi JSON. |