# 🛠️ TÀI LIỆU KỸ THUẬT & KIẾN TRÚC DÀNH CHO DEVELOPER (DEVELOPER GUIDE)
> **Dự án:** GenLCDP (Generative Low-Code Development Platform)  
> **Kiến trúc cốt lõi:** Schema-Driven Metadata • Generic JSONB Persistence • Multi-tier RBAC • Type-Safe End-to-End • Server Actions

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
   - [6.6. Hệ thống Xác thực & Phân quyền Đa tầng (Multi-tier RBAC & NextAuth v5)](#66-hệ-thống-xác-thực--phân-quyền-đa-tầng-multi-tier-rbac--nextauth-v5)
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

Hệ thống thiết kế CSDL tối giản, mở rộng theo chuẩn SaaS Multi-tenant với mô hình Người dùng và Quyền hạn:

```prisma
// prisma/schema.prisma

enum PlatformRole {
  SUPER_ADMIN
  USER
}

enum AppRole {
  OWNER
  ADMIN
  EDITOR
  VIEWER
}

// 1. Quản lý Người dùng hệ thống
model User {
  id           String       @id @default(uuid())
  name         String?
  email        String       @unique
  passwordHash String?      @map("password_hash")
  image        String?      // URL ảnh đại diện / avatar
  platformRole PlatformRole @default(USER) @map("platform_role")
  createdAt    DateTime     @default(now()) @map("created_at")
  updatedAt    DateTime     @updatedAt @map("updated_at")

  ownedApps    AppDefinition[] @relation("AppOwner")
  memberships  AppMember[]

  @@map("users")
}

// 2. Phân quyền thành viên theo từng App (Bảng nối n - n)
model AppMember {
  id        String   @id @default(uuid())
  appId     String   @map("app_id")
  userId    String   @map("user_id")
  role      AppRole  @default(VIEWER)
  createdAt DateTime @default(now()) @map("created_at")

  app       AppDefinition @relation(fields: [appId], references: [appId], onDelete: Cascade)
  user      User          @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([appId, userId], name: "app_user_unique")
  @@index([userId])
  @@map("app_members")
}

// 3. Bảng lưu trữ bản thiết kế ứng dụng (Meta Schema)
model AppDefinition {
  id          String   @id @default(uuid())
  appId       String   @unique @map("app_id")
  appName     String   @map("app_name")
  description String?
  spec        Json     // Chứa toàn bộ AppSpec (entities, fields, views, theme, workflow...)
  ownerId     String?  @map("owner_id")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  owner       User?           @relation("AppOwner", fields: [ownerId], references: [id], onDelete: SetNull)
  members     AppMember[]
  records     AppDataRecord[]

  @@map("app_definitions")
}

// 4. Bảng lưu trữ toàn bộ dữ liệu thực tế dạng JSONB
model AppDataRecord {
  id          String   @id @default(uuid())
  appId       String   @map("app_id")
  entityName  String   @map("entity_name")
  data        Json     // Dữ liệu linh hoạt của từng bản ghi (Flat Key-Value)
  createdBy   String?  @map("created_by")
  updatedBy   String?  @map("updated_by")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  appDefinition AppDefinition @relation(fields: [appId], references: [appId], onDelete: Cascade)

  @@index([appId, entityName], name: "idx_app_entity")
  @@index([appId, entityName, createdAt(sort: Desc)], name: "idx_app_entity_created")
  @@index([data(ops: JsonbOps)], type: Gin, name: "idx_records_data_gin")
  @@map("app_data_records")
}
```

### Chiến lược tối ưu hiệu năng JSONB:
1. **PostgreSQL GIN Indexing (`JsonbOps`):** Cho phép truy vấn sâu vào bên trong các key của trường `data JSONB` với độ phức tạp $O(\log N)$ thay vì quét toàn bảng (Full Table Scan).
2. **Composite B-Tree Index:** `[appId, entityName, createdAt(sort: Desc)]` phục vụ phân trang tức thì.
3. **Server-Side Pagination:** Hàm `getRecords` trong `server/actions/runtimeActions.ts` hỗ trợ phân trang ở cấp độ Database:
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
Hệ thống sử dụng **Vercel AI SDK** kết hợp Google Gemini Flash (`gemini-3.8-flash`) thông qua phương thức `generateObject`:

```ts
// server/actions/aiActions.ts
const google = createGoogleGenerativeAI({ apiKey });
const { object: appSpec } = await generateObject({
  model: google("gemini-3.8-flash"),
  schema: AppSpecSchema, // Zod Schema định nghĩa cấu trúc ứng dụng
  prompt: `You are an expert Enterprise Data Architect...`,
});
```

### 3.2. Dynamic Zod Builder (`lib/validation/buildRuntimeZod.ts`)
Một thách thức lớn của kiến trúc Schema-driven là: **Làm sao để validate dữ liệu form khi cấu trúc trường không cố định lúc code?**

Giải pháp là hàm `buildRuntimeZodSchema(fields: FieldSpec[])` chuyển đổi từ metadata `FieldSpec[]` sang `z.ZodObject` tại thời điểm chạy, đồng thời xử lý điều kiện `visibleWhen` qua `.superRefine(...)`:

```ts
export function buildRuntimeZodSchema(fields: FieldSpec[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    // Khớp theo field.component & field.dataType:
    // string, number, currency, date, boolean, select, multiselect,
    // phone, file, signature, location, vietqr, email...
    shape[field.fieldName] = schema.describe(field.label);
  }

  return z.object(shape).superRefine((values, context) => {
    // Kiểm tra required động khi field có visibleWhen thỏa mãn
  });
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
    participant Auth as NextAuth v5 & RBAC
    participant AI as Vercel AI SDK (Gemini)
    participant DB as PostgreSQL (Prisma JSONB)

    Dev->>Client: Nhập Prompt ý tưởng
    Client->>Action: generateAppAction(prompt)
    Action->>Auth: Lấy session.user.id
    Action->>AI: generateObject({ schema: AppSpecSchema })
    AI-->>Action: JSON AppSpec (Hợp lệ 100%)
    Action->>DB: INSERT into app_definitions (spec, owner_id)
    Action->>DB: INSERT into app_members (role="OWNER")
    Action-->>Client: Trả về AppDefinition
    Client->>Client: Biên dịch AppSpec thành UI (Form, Table, Kanban, Dashboard)
    
    Dev->>Client: Bấm "🎲 Sinh Mock Data"
    Client->>Action: generateMockDataAction(appId, entityName, count=5)
    Action->>AI: generateObject({ schema: z.array(RecordSchema) })
    AI-->>Action: 5 bản ghi mẫu JSON
    Action->>DB: INSERT MANY into app_data_records (data, created_by)
    Action-->>Client: Nạp dữ liệu vào TanStack Table & Recharts
```

---

## 5. Cấu trúc thư mục & Bản đồ Codebase

```
d:/DATN/gen-lowcode-app/
├── middleware.ts                    # Edge Router Guarding (Chặn /app/*, /admin/* chưa login)
│
├── server/                          # Server Layer (Actions, DB, Security, Services)
│   ├── actions/                     # Next.js Server Actions (Business Logic & AI)
│   │   ├── adminActions.ts          # Super Admin: Overview, Users, App Catalog, AI Usage
│   │   ├── advisorActions.ts        # AI Schema Advisor
│   │   ├── aiActions.ts             # generateApp, refineApp, generateMockData
│   │   ├── authActions.ts           # registerUserAction, logoutAction
│   │   ├── insightActions.ts        # Phân tích dữ liệu tổng hợp (Narrative AI)
│   │   ├── memberActions.ts         # getAppMembers, inviteAppMember, updateRole, remove
│   │   ├── requirementChatActions.ts# AI Business Analyst Co-pilot (hội thoại đa lượt)
│   │   ├── runtimeActions.ts        # Generic JSONB CRUD (get, create, update, delete, bulk)
│   │   ├── savedViewActions.ts      # Lưu bộ lọc & cấu hình Saved Views
│   │   ├── scenarioActions.ts       # 1-Click AI Demo Scenario Generator
│   │   ├── uxAdvisorActions.ts      # AI Form UX Advisor
│   │   └── workflowActions.ts       # Cấu hình Workflow transitions
│   ├── db/
│   │   └── prisma.ts                # Prisma Client Singleton
│   ├── security/
│   │   ├── auth.ts                  # NextAuth v5 Configuration (Credentials & JWT)
│   │   ├── rateLimiter.ts           # Rate Limiter cho Public Form
│   │   └── rbac.ts                  # Server-Side Role Enforcement (requireAppRole)
│   └── services/
│       ├── logger.ts                # Audit Log service (__system_audit)
│       └── triggerWebhook.ts        # Outbound Webhook non-blocking
│
├── lib/                             # Pure Utilities, Schemas & Validators
│   ├── schemas/
│   │   └── appSpecSchema.ts         # Contract trung tâm: Định nghĩa toàn bộ AppSpec
│   ├── validation/
│   │   └── buildRuntimeZod.ts       # Runtime Schema Compiler từ Metadata sang Zod
│   ├── relations/
│   │   └── relationUtils.ts         # Sanitize relation & sắp xếp thứ tự phụ thuộc entity
│   ├── analytics/
│   │   └── checkDataQuality.ts      # Pure Data Quality Analyzer
│   ├── templates/
│   │   └── appTemplates.ts          # 7 AppSpec template chuẩn tiếng Việt
│   ├── utils/
│   │   ├── exportRecords.ts         # Export CSV/JSON phía client
│   │   └── formatLocale.ts          # Định dạng tiền tệ, số, ngày theo locale
│   └── workflow/
│       └── validateTransition.ts    # Bộ kiểm tra trạng thái chuyển bước (State Machine)
│
├── types/                           # TypeScript types dùng chung (appSpec, auth, index)
│
├── components/
│   ├── admin/                       # UI cho Super Admin Portal (/admin)
│   │   ├── SystemOverviewTab.tsx
│   │   ├── UserManagementTab.tsx
│   │   ├── AppCatalogTab.tsx
│   │   └── UsageMonitoringTab.tsx
│   └── dynamic/                     # Dynamic UI Components Engine
│       ├── AppClientView.tsx        # Orchestrator Client Shell chính của ứng dụng
│       ├── AiRequirementChatModal.tsx # Modal hội thoại AI Business Analyst Co-pilot
│       ├── UserProfileMenu.tsx      # Dropdown Profile Avatar & Đăng xuất trên Header
│       ├── AppMembersModal.tsx      # Modal quản lý và phân quyền thành viên App
│       ├── DynamicForm.tsx          # Form động React Hook Form + Runtime Zod
│       ├── DynamicTable.tsx         # Bảng dữ liệu TanStack Table v8
│       ├── DynamicKanban.tsx        # Bảng kéo-thả trạng thái @hello-pangea/dnd
│       ├── DynamicDashboard.tsx     # Dashboard tự động tính KPI + Recharts
│       ├── DataQualityCenter.tsx    # Giao diện giám sát & soát lỗi dữ liệu
│       ├── AiNarrativePanel.tsx     # Panel hiển thị nhận định xu hướng từ AI
│       ├── PublicFormGuard.tsx      # Guard chống bot, hết hạn & duplicate cho Public Form
│       ├── ShareModal.tsx           # Chia sẻ Link công khai, QR Code & mã Iframe
│       ├── ImportDataWizard.tsx     # Wizard đọc & kiểm duyệt file Excel trước khi nạp
│       └── fields/                  # Rich Field Components (SignaturePad, VietQRInput,
│                                    # LocationPicker, RelationSelect, CurrencyInput, FileUpload...)
│
├── app/                             # Next.js 15 App Router
│   ├── page.tsx                     # Landing Page, Workspace Hub & Template Gallery
│   ├── login/page.tsx               # Trang Đăng nhập bằng Email & Mật khẩu
│   ├── register/page.tsx            # Trang Đăng ký tài khoản Citizen Developer
│   ├── app/[appId]/page.tsx         # Dynamic App Shell (SSR nạp Spec + Records + Role)
│   ├── share/[appId]/page.tsx       # Public Form Route (Honeypot, Rate Limit, No-auth)
│   ├── embed/[appId]/page.tsx       # Route nhúng Iframe an toàn
│   └── admin/                       # Super Admin Portal (SUPER_ADMIN only)
│       ├── page.tsx                 # Tổng quan hệ thống
│       ├── users/page.tsx           # Quản lý người dùng & PlatformRole
│       ├── apps/page.tsx            # Danh mục ứng dụng toàn sàn & AppSpec Inspector
│       └── usage/page.tsx           # Giám sát AI Usage, JSONB & Quota
│
├── scripts/                         # Maintenance & Database Scripts
│   ├── seedAuth.ts                  # Seed tài khoản Super Admin & Citizen Dev mẫu
│   └── migrateAuth.ts               # Migration SQL DDL trực tiếp cho Auth & RBAC
│
└── prisma/
    └── schema.prisma                # CSDL: User, AppMember, AppDefinition, AppDataRecord
```

---

## 6. Phân tích chi tiết các Module nâng cao

### 6.1. Dynamic Runtime UI Engine
Component `AppClientView.tsx` đóng vai trò là một **Virtual Operating System** thu nhỏ trên trình duyệt:
* Nhận `AppDefinition`, `initialRecords`, `currentUser` và `appRole` từ Server Component qua SSR.
* Quản lý trạng thái tập trung (`records`, `activeTab`, `activeEntity`, `currentRole`, `workspaceId`).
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
* Khi một trường có cấu hình `relation: { targetEntity: "customers", displayField: "name" }`.
* `lib/relations/relationUtils.ts` giúp làm sạch relation không hợp lệ và sắp xếp thứ tự phụ thuộc giữa các entity khi sinh mock data.
* Component `RelationSelect.tsx` truy vấn các bản ghi của entity đích từ bảng `app_data_records`.
* Giá trị lưu trong bản ghi hiện tại là ID của bản ghi đích, nhưng trên bảng dữ liệu (Table) sẽ tự động Lookup và hiển thị trường `displayField`.

### 6.5. Batch Excel Import & Zod Runtime Verification
Module `ImportDataWizard.tsx` giải quyết bài toán nhập dữ liệu bẩn:
1. Sử dụng thư viện `xlsx` để phân tích file tại Client.
2. Tự động so khớp tiêu đề cột trong Excel với `FieldSpec.label` hoặc `FieldSpec.name` (Fuzzy matching).
3. Cho phép người dùng chỉnh sửa ánh xạ cột trực tiếp trên UI.
4. Chạy từng dòng qua `buildRuntimeZodSchema(fields).safeParse(row)`.
5. Tách biệt kết quả thành **Bảng bản ghi hợp lệ** và **Bảng bản ghi lỗi** (kèm lý do chi tiết).
6. Chỉ các bản ghi hợp lệ mới được gửi qua Server Action `bulkImportRecordsAction` để ghi đồng thời vào CSDL.

### 6.6. Hệ thống Xác thực & Phân quyền Đa tầng (Multi-tier RBAC & NextAuth v5)
Đây là kiến trúc bảo mật trung tâm đưa dự án đạt chuẩn **Production SaaS**:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        KIẾN TRÚC PHÂN QUYỀN RBAC                       │
├────────────────────────────────┬───────────────────────────────────────┤
│ 🛡️ NỀN TẢNG (PLATFORM)         │ 📱 ỨNG DỤNG (APP-LEVEL)               │
│ • SUPER_ADMIN: Quản lý toàn sàn│ • OWNER: Chủ sở hữu app (toàn quyền)  │
│ • USER: Citizen Developer      │ • ADMIN: Sửa Schema, AI Refine, CRUD  │
│                                │ • EDITOR: Thêm/Sửa/Xóa dữ liệu        │
│                                │ • VIEWER: Chỉ xem Bảng & Dashboard    │
│                                │ • GUEST: Điền Public Form không login │
└────────────────────────────────┴───────────────────────────────────────┘
```

1. **Phiên đăng nhập JWT an toàn qua HttpOnly Cookie (`server/security/auth.ts`):**
   - Sử dụng `next-auth@5.0.0-beta.32` với Credentials Provider và mã hóa mật khẩu `bcryptjs`.
   - Token JWT lưu trữ `id` và `platformRole` của người dùng, được bảo vệ bằng `AUTH_SECRET`.
2. **Kiểm tra quyền hạn máy chủ (`server/security/rbac.ts`):**
   - Tuyệt đối không kiểm tra quyền ở Client vì dễ bị giả mạo qua DevTools.
   - Hàm `requireAppRole(appId, minimumRole)` tính toán trọng số:
     $$\text{OWNER (4)} > \text{ADMIN (3)} > \text{EDITOR (2)} > \text{VIEWER (1)}$$
   - Mọi Server Action (`createRecord`, `updateRecord`, `deleteRecord`, `bulkImportRecordsAction`) bắt buộc role $\ge$ `EDITOR`.
   - Server Action `refineAppAction` bắt buộc role $\ge$ `ADMIN`.
   - Tự động gắn `createdBy: session.user.id` và `updatedBy: session.user.id` cho mỗi bản ghi dữ liệu.
3. **Bảo vệ tuyến đường Router (`middleware.ts`):**
   - Tự động chặn mọi truy cập chưa đăng nhập vào `/app/:path*` và chuyển hướng về `/login?callbackUrl=...`.
   - Vẫn mở công khai an toàn cho `/share/:path*` (Public Form), `/embed/:path*` (Iframe), `/` và `/api/auth/*`.

---

## 7. Hướng dẫn cài đặt & Quy trình mở rộng tính năng mới

### 7.1. Cài đặt môi trường phát triển (Local Dev)

```bash
# 1. Clone repository & chuyển vào thư mục dự án
cd d:/DATN/gen-lowcode-app

# 2. Cài đặt dependencies bằng pnpm
pnpm install

# 3. Cấu hình biến môi trường trong file .env
# DATABASE_URL="postgresql://user:password@localhost:6543/postgres?pgbouncer=true"
# DIRECT_URL="postgresql://user:password@localhost:5432/postgres"
# AUTH_SECRET="your-32-byte-random-secret"
# AUTH_TRUST_HOST=true
# GOOGLE_GENERATIVE_AI_API_KEY="your-google-ai-studio-api-key"

# 4. Sinh Prisma Client & Đồng bộ CSDL
pnpm prisma generate
npx tsx scripts/migrateAuth.ts

# 5. Nạp sẵn tài khoản mẫu cho Demo
npx tsx scripts/seedAuth.ts
# Super Admin: admin@genlcdp.dev / Admin@123456
# Citizen Dev: user@genlcdp.dev / User@123456

# 6. Kiểm tra tính toàn vẹn kiểu dữ liệu (Type-safety)
pnpm tsc --noEmit

# 7. Khởi động Development Server
pnpm dev
```

### 7.2. Quy trình thêm một Kiểu trường (Field Type) mới vào hệ thống
Để bổ sung một kiểu trường mới (ví dụ: `ColorPicker`), tuân theo quy tắc **Contract-First**:

1. **Bước 1 (Contract):** Mở `lib/schemas/appSpecSchema.ts`:
   - Thêm `"color"` vào `FieldTypeSchema = z.enum([...])`.
   - Thêm `"ColorPicker"` vào `FieldSchema.shape.component` (`z.enum([...])`).
2. **Bước 2 (Runtime Validator):** Mở `lib/validation/buildRuntimeZod.ts`:
   - Bổ sung nhánh validate regex mã màu hex:
     ```ts
     } else if (runtimeField.component === "ColorPicker" || runtimeField.dataType === "color") {
       schema = makeOptional(
         z.string().regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, "Mã màu không hợp lệ"),
         runtimeField
       );
     ```
3. **Bước 3 (UI Component):** Tạo component hiển thị trong `components/dynamic/fields/ColorPickerField.tsx`.
4. **Bước 4 (Form Mapping):** Mở `components/dynamic/DynamicForm.tsx`, thêm nhánh render component mới theo `field.component`.
5. **Bước 5 (System Prompt):** Bổ sung hướng dẫn vào Prompt trong `server/actions/aiActions.ts` (và `server/actions/requirementChatActions.ts` nếu cần) để AI nhận diện khi nào người dùng cần dùng kiểu `color`.
6. **Bước 6 (Verification):** Chạy `pnpm tsc --noEmit` để đảm bảo 100% Type-safety.

---

*Tài liệu này được duy trì làm kim chỉ nam kiến trúc cho đội ngũ kỹ sư và sinh viên nghiên cứu phát triển nền tảng GenLCDP.*
