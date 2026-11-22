# 🛠️ TÀI LIỆU KỸ THUẬT & KIẾN TRÚC DÀNH CHO DEVELOPER (DEVELOPER GUIDE)
> **Dự án:** GenLCDP (Generative Low-Code Development Platform)  
> **Kiến trúc cốt lõi:** Schema-Driven Metadata • Generic JSONB Persistence • Type-Safe End-to-End • Server Actions

---

## 📌 MỤC LỤC
1. [Triết lý thiết kế & So sánh kiến trúc](#1-triết-lý-thiết-kế--so-sánh-kiến-trúc)
2. [Mô hình CSDL & Lưu trữ Generic JSONB](#2-mô-hình-csdl--lưu-trữ-generic-jsonb)
3. [AI Pipeline & Runtime Validation Engine](#3-ai-pipeline--runtime-validation-engine)
4. [Kiến trúc phân tầng & Luồng dữ liệu (Data Flow)](#4-kiến-trúc-phân-tầng--luồng-dữ-liệu-data-flow)
5. [Cấu trúc thư mục & Bản đồ Codebase](#5-cấu-trúc-thư-mục--bản-đồ-codebase)
6. [Phân tích chi tiết các Module nâng cao](#6-phân-tích-chi-tiết-các-module-nâng-cao)
   - [6.1. Dynamic Runtime UI Engine](#61-dynamic-runtime-ui-engine)
   - [6.2. Thuật toán Data Quality Analyzer](#62-thuật-toán-data-quality-analyzer)
   - [6.3. AI Narrative Insights không qua Text-to-SQL](#63-ai-narrative-insights-không-qua-text-to-sql)
   - [6.4. Relation & Foreign Key giả lập trên JSONB](#64-relation--foreign-key-giả-lập-trên-jsonb)
   - [6.5. Batch Excel Import & Zod Runtime Verification](#65-batch-excel-import--zod-runtime-verification)
7. [Hướng dẫn cài đặt & Quy trình mở rộng tính năng mới](#7-hướng-dẫn-cài-đặt--quy-trình-mở-rộng-tính-năng-mới)

---

## 1. Triết lý thiết kế & So sánh kiến trúc

### 1.1. Vấn đề của AI Code Generation truyền thống
Hầu hết các giải pháp "AI tạo phần mềm" hiện nay (v0, bolt.new, Lovable...) đi theo hướng **sinh mã nguồn trực tiếp (.tsx, .ts, .sql)**:
* 🔴 **Rủi ro cú pháp & Runtime Crash:** Mô hình ngôn ngữ lớn (LLM) có xác suất sinh sai import, sai component prop hoặc cú pháp SQL không hợp lệ.
* 🔴 **Vấn đề bảo mật (Security Risks):** Rủi ro SQL Injection, Remote Code Execution (RCE) hoặc Cross-Site Scripting (XSS) khi nạp mã do AI sinh ra vào môi trường production.
* 🔴 **Khó bảo trì & Tiến hóa schema:** Khi người dùng muốn sửa 1 trường, AI có thể viết lại toàn bộ file code dẫn đến mất code cũ hoặc làm hỏng logic hiện hữu.

### 1.2. Hướng tiếp cận của GenLCDP: Schema-Driven Architecture
GenLCDP tách biệt tuyệt đối giữa **Metadata (Cấu hình ứng dụng)** và **Runtime Engine (Mã nguồn thực thi)**:

```
[User Prompt] 
      │
      ▼
[Vercel AI SDK + Gemini Flash] 
      │ (Ép kiểu nghiêm ngặt bằng Zod)
      ▼
[JSON Application Specification (AppSpec)]
      │ (Lưu vào cột spec của app_definitions)
      ▼
[Generic Runtime Engine (Cố định, biên dịch sẵn)]
      ├── DynamicForm (React Hook Form + Runtime Zod)
      ├── DynamicTable (TanStack Table v8)
      ├── DynamicKanban (@hello-pangea/dnd)
      └── DynamicDashboard (Recharts)
```

* 🟢 **Độ tin cậy 100%:** AI **không sinh một dòng code nào**. AI chỉ sinh dữ liệu JSON tuân theo `AppSpecSchema`.
* 🟢 **Bảo toàn dữ liệu (Data Preservation):** Thao tác sửa app (`refineAppAction`) bảo đảm giữ nguyên `fieldName` cũ, ngăn chặn việc phá vỡ dữ liệu đã lưu.
* 🟢 **Zero-deployment:** Tạo và sửa app tức thì trong bộ nhớ, không cần chạy `npm run build`, không cần deploy lại server.

---

## 2. Mô hình CSDL & Lưu trữ Generic JSONB

Hệ thống hoạt động trên nguyên tắc bất biến: **Chỉ duy trì đúng 2 model nghiệp vụ trong toàn bộ vòng đời ứng dụng**.

```prisma
// prisma/schema.prisma

model AppDefinition {
  id          String   @id @default(uuid())
  appId       String   @unique
  appName     String
  description String?
  spec        Json     // Chứa toàn bộ AppSpec (entities, fields, views, theme, workflow...)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  records     AppDataRecord[]

  @@map("app_definitions")
}

model AppDataRecord {
  id         String        @id @default(uuid())
  appId      String
  entityName String
  data       Json          // Chứa toàn bộ dữ liệu nghiệp vụ dạng Key-Value phẳng
  createdAt  DateTime      @default(now())
  updatedAt  DateTime      @updatedAt

  app        AppDefinition @relation(fields: [appId], references: [appId], onDelete: Cascade)

  @@index([appId, entityName])
  @@index([appId, entityName, createdAt(sort: Desc)])
  @@index([data(ops: JsonbOps)], type: Gin, name: "idx_records_data_gin")
  @@map("app_data_records")
}
```

### Chiến lược tối ưu hiệu năng JSONB:
1. **PostgreSQL GIN Indexing (`JsonbOps`):** Cho phép truy vấn sâu vào bên trong các key của trường `data JSONB` với độ phức tạp $O(\log N)$ thay vì quét toàn bảng (Full Table Scan).
2. **Composite B-Tree Index:** `[appId, entityName, createdAt(sort: Desc)]` phục vụ phân trang tức thì.
3. **Server-Side Pagination:** Hàm `getRecords` trong `actions/runtimeActions.ts` hỗ trợ phân trang ở cấp độ Database:
   ```ts
   const [records, total] = await Promise.all([
     prisma.appDataRecord.findMany({
       where: { appId, entityName },
       orderBy: { createdAt: "desc" },
       skip: (page - 1) * pageSize,
       take: pageSize,
     }),
     prisma.appDataRecord.count({ where: { appId, entityName } }),
   ]);
   ```

---

## 3. AI Pipeline & Runtime Validation Engine

### 3.1. Ép cấu trúc đầu ra với `generateObject`
Hệ thống sử dụng **Vercel AI SDK** kết hợp Google Gemini Flash (`gemini-3.5-flash` hoặc `gemini-2.5-flash`) thông qua phương thức `generateObject`:

```ts
// actions/aiActions.ts
const { object: appSpec } = await generateObject({
  model: google("gemini-3.5-flash"),
  schema: AppSpecSchema, // Zod Schema định nghĩa cấu trúc ứng dụng
  prompt: `You are an expert Enterprise Data Architect...`,
});
```

### 3.2. Dynamic Zod Builder (`lib/validation/buildRuntimeZod.ts`)
Một thách thức lớn của kiến trúc Schema-driven là: **Làm sao để validate dữ liệu form khi cấu trúc trường không cố định lúc code?**

Giải pháp là một compiler nhỏ chuyển đổi từ metadata `FieldSpec[]` sang `z.ZodObject` tại thời điểm chạy:

```ts
export function buildRuntimeZodSchema(fields: FieldSpec[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    let validator: z.ZodTypeAny;

    switch (field.type) {
      case "number":
      case "currency":
        validator = z.coerce.number();
        break;
      case "date":
        validator = z.coerce.date();
        break;
      case "boolean":
        validator = z.boolean();
        break;
      case "multiselect":
        validator = z.array(z.string());
        break;
      default:
        validator = z.string();
    }

    if (!field.required) {
      validator = validator.optional().or(z.literal(""));
    }

    shape[field.name] = validator;
  }

  return z.object(shape);
}
```
Schema này được truyền trực tiếp vào `useForm({ resolver: zodResolver(runtimeSchema) })` của **React Hook Form**, bảo đảm form validation hoạt động mượt mà và chuẩn xác như code tĩnh.

---

## 4. Kiến trúc phân tầng & Luồng dữ liệu (Data Flow)

```mermaid
sequenceDiagram
    autonumber
    actor Dev as User / Citizen Dev
    participant Client as Next.js Client (AppClientView)
    participant Action as Server Actions (Next.js 15)
    participant AI as Vercel AI SDK (Gemini)
    participant DB as PostgreSQL (Prisma JSONB)

    Dev->>Client: Nhập Prompt ý tưởng
    Client->>Action: generateAppAction(prompt)
    Action->>AI: generateObject({ schema: AppSpecSchema })
    AI-->>Action: JSON AppSpec (Hợp lệ 100%)
    Action->>DB: INSERT into app_definitions (spec)
    Action-->>Client: Trả về AppDefinition
    Client->>Client: Biên dịch AppSpec thành UI (Form, Table, Kanban, Dashboard)
    
    Dev->>Client: Bấm "🎲 Sinh Mock Data"
    Client->>Action: generateMockDataAction(appId, entityName, count=5)
    Action->>AI: generateObject({ schema: z.array(RecordSchema) })
    AI-->>Action: 5 bản ghi mẫu JSON
    Action->>DB: INSERT MANY into app_data_records (data)
    Action-->>Client: Nạp dữ liệu vào TanStack Table & Recharts
```

---

## 5. Cấu trúc thư mục & Bản đồ Codebase

```
d:/DATN/gen-lowcode-app/
├── actions/                         # Server Actions (Business Logic & AI Engine)
│   ├── aiActions.ts                 # generateApp, refineApp, generateMockData
│   ├── runtimeActions.ts            # Generic JSONB CRUD (get, create, update, delete)
│   ├── scenarioActions.ts           # 1-Click AI Demo Scenario Generator
│   ├── insightActions.ts            # Phân tích dữ liệu tổng hợp (Narrative AI)
│   ├── advisorActions.ts            # AI Schema Advisor
│   ├── uxAdvisorActions.ts          # AI Form UX Advisor
│   └── workflowActions.ts           # Lưu cấu hình Workflow Transition
│
├── lib/                             # Core Utilities & Schemas
│   ├── schemas/
│   │   └── appSpecSchema.ts         # Contract trung tâm: Định nghĩa toàn bộ AppSpec
│   ├── validation/
│   │   └── buildRuntimeZod.ts       # Runtime Schema Compiler từ Metadata sang Zod
│   ├── analytics/
│   │   └── checkDataQuality.ts      # Pure Data Quality Analyzer
│   ├── workflow/
│   │   └── validateTransition.ts    # Bộ kiểm tra trạng thái chuyển bước (State Machine)
│   ├── security/
│   │   └── rateLimiter.ts           # In-memory Token Bucket Rate Limiter
│   ├── notifications/
│   │   └── triggerWebhook.ts        # Non-blocking HTTP POST Webhook
│   └── prisma.ts                    # Prisma Client Singleton
│
├── components/dynamic/              # Dynamic UI Components Engine
│   ├── AppClientView.tsx            # Orchestrator Client Shell chính của ứng dụng
│   ├── DynamicForm.tsx              # Form động React Hook Form + Runtime Zod
│   ├── DynamicTable.tsx             # Bảng dữ liệu TanStack Table v8
│   ├── DynamicKanban.tsx            # Bảng kéo-thả trạng thái @hello-pangea/dnd
│   ├── DynamicDashboard.tsx         # Dashboard tự động tính KPI + Recharts
│   ├── DataQualityCenter.tsx        # Giao diện giám sát & soát lỗi dữ liệu
│   ├── AiNarrativePanel.tsx         # Panel hiển thị nhận định xu hướng từ AI
│   ├── PublicFormClient.tsx         # Form công khai độc lập cho người ngoài
│   ├── ImportDataWizard.tsx         # Wizard đọc & kiểm duyệt file Excel trước khi nạp
│   └── fields/                      # Các thành phần nhập liệu nâng cao
│       ├── CurrencyInput.tsx
│       ├── PhoneInput.tsx
│       ├── MultiSelect.tsx
│       ├── RatingField.tsx
│       └── FileUploadField.tsx
│
├── app/                             # Next.js 15 App Router
│   ├── page.tsx                     # Landing Page & Danh sách ứng dụng
│   ├── app/[appId]/page.tsx         # Dynamic App Shell (SSR nạp Spec + Records)
│   ├── share/[appId]/page.tsx       # Public Form Route (Honeypot, No-auth)
│   └── embed/[appId]/page.tsx       # Route nhúng Iframe an toàn
│
└── prisma/
    └── schema.prisma                # Chỉ chứa 2 model cố định: AppDefinition & AppDataRecord
```

---

## 6. Phân tích chi tiết các Module nâng cao

### 6.1. Dynamic Runtime UI Engine
Component `AppClientView.tsx` đóng vai trò là một **Virtual Operating System** thu nhỏ trên trình duyệt:
* Nhận `AppDefinition` và `initialRecords` từ Server Component qua SSR.
* Quản lý trạng thái tập trung (`records`, `activeTab`, `activeEntity`, `userRole`, `workspaceId`).
* Điều phối hiển thị 3 view chính:
  * **DynamicTable:** Render các cột dựa trên `entity.fields`. Tự động format hiển thị theo locale (ví dụ: trường `currency` hiển thị `1.000.000 ₫`, `date` hiển thị `DD/MM/YYYY`).
  * **DynamicKanban:** Tự động tìm trường kiểu `Select` mang ngữ nghĩa trạng thái (hoặc cấu hình trong `AppSpec.workflow`) để chia cột và xử lý sự kiện `onDragEnd`.
  * **DynamicDashboard:** Tự động quét các trường `number`/`currency` để tính thẻ KPI (`Sum`, `Average`), quét các trường `Select` để vẽ `PieChart` phân bố tỉ lệ.

### 6.2. Thuật toán Data Quality Analyzer (`lib/analytics/checkDataQuality.ts`)
Đây là một **Pure Function** không phụ thuộc vào database hay I/O:
1. **Completeness Check:** Duyệt qua mọi bản ghi, đối chiếu với các trường có `required: true`. Tính điểm phần trăm hoàn thiện.
2. **Type Validity Check:** Kiểm tra tính hợp lệ của kiểu dữ liệu (ví dụ: trường `number` nhưng giá trị là `NaN`, hoặc trường `date` không thể parse).
3. **Enum Consistency:** Kiểm tra các trường `Select` xem giá trị lưu trong JSONB có nằm trong danh sách `options` được định nghĩa trong schema hay không.
4. **Duplicate Detection:** Băm (Hash) các trường định danh để tìm ra các dòng bị nhập trùng lặp.
5. **Actionable Result:** Trả về danh sách lỗi có kèm `recordId` để UI có thể kích hoạt modal sửa lỗi ngay tức thì.

### 6.3. AI Narrative Insights không qua Text-to-SQL
Nhiều hệ thống gặp sự cố khi để AI tự viết SQL query (nguy cơ sai cú pháp, bảo mật kém). GenLCDP xử lý theo mô hình **Structured Aggregation**:
1. Server Action tính toán trước các chỉ số thống kê tổng hợp (tổng số record, phân phối trạng thái, giá trị trung bình/lớn nhất/nhỏ nhất).
2. Đóng gói các chỉ số này vào một JSON Context nhỏ gọn (~500 tokens).
3. Gửi context này cho Gemini kèm prompt yêu cầu tóm tắt bằng tiếng Việt dưới dạng cấu trúc Zod (`NarrativeInsightSchema`):
   - `summary`: Tóm tắt tổng quan.
   - `trends`: Mảng các xu hướng quan sát được.
   - `anomalies`: Các điểm dị biệt, bất thường.
   - `actionableRecommendations`: Đề xuất hành động nghiệp vụ.

### 6.4. Relation & Foreign Key giả lập trên JSONB
Mặc dù dùng schema phẳng JSONB, GenLCDP vẫn hỗ trợ liên kết dữ liệu giữa các Entity:
* Khi một trường có cấu hình `relation: { targetEntity: "customers", targetField: "id", displayField: "name" }`.
* Component `RelationSelect.tsx` sẽ truy vấn các bản ghi của entity `customers` từ bảng `app_data_records`.
* Giá trị lưu trong bản ghi hiện tại là ID của bản ghi đích, nhưng trên bảng dữ liệu (Table) sẽ tự động Lookup và hiển thị trường `name`.

### 6.5. Batch Excel Import & Zod Runtime Verification
Module `ImportDataWizard.tsx` giải quyết bài toán nhập dữ liệu bẩn:
1. Sử dụng thư viện `xlsx` để phân tích file tại Client.
2. Tự động so khớp tiêu đề cột trong Excel với `FieldSpec.label` hoặc `FieldSpec.name` (Fuzzy matching).
3. Cho phép người dùng chỉnh sửa ánh xạ cột trực tiếp trên UI.
4. Chạy từng dòng qua `buildRuntimeZodSchema(fields).safeParse(row)`.
5. Tách biệt kết quả thành **Bảng bản ghi hợp lệ** và **Bảng bản ghi lỗi** (kèm lý do chi tiết).
6. Chỉ các bản ghi hợp lệ mới được gửi qua Server Action `bulkImportRecordsAction` để ghi đồng thời vào CSDL.

---

## 7. Hướng dẫn cài đặt & Quy trình mở rộng tính năng mới

### 7.1. Cài đặt môi trường phát triển (Local Dev)

```bash
# 1. Clone repository & chuyển vào thư mục dự án
cd d:/DATN/gen-lowcode-app

# 2. Cài đặt dependencies bằng pnpm
pnpm install

# 3. Cấu hình biến môi trường trong file .env
# DATABASE_URL="postgresql://user:password@localhost:5432/gen_lowcode?schema=public"
# GEMINI_API_KEY="your-google-ai-studio-api-key"

# 4. Sinh Prisma Client & Đồng bộ CSDL
pnpm prisma generate
pnpm prisma db push

# 5. Kiểm tra tính toàn vẹn kiểu dữ liệu
pnpm tsc --noEmit

# 6. Khởi động Development Server
pnpm dev
```

### 7.2. Quy trình thêm một Kiểu trường (Field Type) mới vào hệ thống
Để bổ sung một kiểu trường mới (ví dụ: `ColorPicker`), tuân theo quy tắc **Contract-First**:

1. **Bước 1 (Contract):** Mở `lib/schemas/appSpecSchema.ts`:
   - Thêm `"color"` vào `FieldTypeSchema = z.enum([...])`.
   - Thêm `"ColorPicker"` vào `ComponentTypeSchema = z.enum([...])`.
2. **Bước 2 (Runtime Validator):** Mở `lib/validation/buildRuntimeZod.ts`:
   - Bổ sung nhánh validate regex mã màu hex:
     ```ts
     case "color":
       validator = z.string().regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, "Mã màu không hợp lệ");
       break;
     ```
3. **Bước 3 (UI Component):** Tạo component hiển thị trong `components/dynamic/fields/ColorPickerField.tsx`.
4. **Bước 4 (Form Mapping):** Mở `components/dynamic/DynamicForm.tsx`, thêm nhánh render component mới theo `field.component`.
5. **Bước 5 (System Prompt):** Bổ sung hướng dẫn vào Prompt trong `actions/aiActions.ts` để AI nhận diện khi nào người dùng cần dùng kiểu `color`.
6. **Bước 6 (Verification):** Chạy `pnpm tsc --noEmit` để đảm bảo 100% Type-safety.

---

*Tài liệu này được duy trì làm kim chỉ nam kiến trúc cho đội ngũ kỹ sư và sinh viên nghiên cứu phát triển nền tảng GenLCDP.*

