# TIẾN ĐỘ DỰ ÁN GENERATIVE LOW-CODE (GenLCDP)
> **Kiến trúc lõi:** Schema-driven (Metadata) • Next.js 15 App Router • Server Actions • Vercel AI SDK (Gemini 3.5 Flash) • AutoForm • TanStack Table • Recharts • Prisma ORM (PostgreSQL JSONB)

---

## 1. TỔNG QUAN TIẾN ĐỘ THỰC HIỆN

| Giai đoạn | Trạng thái | Tiến độ | Ghi chú |
| :--- | :---: | :---: | :--- |
| **Giai đoạn 1: Core Engine, CSDL & Server Actions** | ✅ Hoàn thành | 100% | Prisma ORM, Generic CRUD trên JSONB, Server Actions |
| **Giai đoạn 2: AI Pipeline & Dynamic UI Engine** | ✅ Hoàn thành | 100% | AI generateObject, Zod Spec, DynamicForm, DynamicTable, AppClientView |
| **Giai đoạn 3: Tính năng Mở rộng Demo ĐATN (Visual & UX)** | ✅ Hoàn thành | 100% | Smart Theming, Mock Data, Dashboard, Kanban và Public Form |
| **Giai đoạn 4: Phân tích dữ liệu & Năng suất quản trị** | ✅ Hoàn thành | 100% | Data Quality, AI Insights, Saved Views/Export và Schema Advisor |
| **Giai đoạn Mở rộng (P0 - P1 - P2): Toàn diện nền tảng** | ✅ Hoàn thành | 100% | Template Preview, Audit Trail, Import Excel/CSV, Webhook, PWA Mobile |
| **Giai đoạn Triển khai Production Auth & Multi-tier RBAC** | ⏳ Sẵn sàng thực hiện | 0% | NextAuth v5, CSDL User/AppMember, Server-side RBAC, UI Login/Register |
| **Giai đoạn 5: Đánh giá Benchmark & Báo cáo Nghiệm thu** | ⏳ Chờ triển khai | 0% | Đo lường độ trễ AI, Type safety 100%, Slide & Video demo |
| **Roadmap Vận hành Thực tế (Production SaaS)** | ⏳ Lộ trình sau ĐATN | 0% | Auth Server-side, AI Rate Limit, Cloud Storage, Server-side Pagination |

---

## 2. KẾ HOẠCH MỞ RỘNG DEMO ĐATN (CHIẾN LƯỢC TỐI ƯU HOÁ)

Dựa trên nguyên tắc: **Khả thi cao nhất • Thời gian ngắn nhất • Giữ nguyên 2 bảng CSDL (`app_definitions`, `app_data_records`) • Visual cực mạnh để bảo vệ ĐATN.**

### 📌 Phân loại Tính năng (Giữ vs Cắt bỏ)
- **GIỮ ĐỂ CODE:**
  1. `Smart Theming`: AI tự chọn palette màu theo ngữ cảnh ứng dụng (Emerald, Violet, Amber, Rose, Blue).
  2. `Mock Data Generator`: AI tự sinh 5–10 bản ghi mẫu thực tế nạp thẳng vào CSDL để có dữ liệu demo ngay lập tức.
  3. `Dashboard & Analytics View`: Tự động tính toán 3-4 KPI Cards và vẽ biểu đồ Bar/Pie Chart (Recharts) từ dữ liệu JSONB.
  4. `Kanban Board View`: Chế độ xem kéo-thả card theo trường trạng thái (`Select`).
  5. `Public Form Link (/share/[appId])`: Mở trang điền form công khai (Google Forms clone) cho người dùng bên ngoài.
- **CẮT BỎ (Đưa vào Hướng phát triển trong Luận văn):**
  - *AI Data Chatbot (Text-to-SQL trên JSONB)*: Tránh lỗi sai cú pháp SQL / timeout khi demo.
  - *Import Excel / CSV*: Tránh bẫy xử lý dữ liệu bẩn (dirty data) mất thời gian.
  - *Full Calendar View*: Kén chọn loại dữ liệu, dễ vỡ giao diện responsive.
  - *Multi-page Navigation phức tạp*: Thay bằng **View Switcher (Tabs)** trên một trang duy nhất mượt mà hơn.

---

## 3. CHECKLIST CHI TIẾT THEO TỪNG HẠNG MỤC

### Giai đoạn 1: Core Engine & CSDL Generic
- [x] **Khởi tạo dự án:** Next.js 15 App Router, TypeScript, Tailwind CSS v4, pnpm.
- [x] **Cơ sở dữ liệu & Prisma ORM:**
  - File: [`prisma/schema.prisma`](file:///d:/DATN/gen-lowcode-app/prisma/schema.prisma)
  - Bảng `app_definitions` (Meta Schema lưu cấu hình ứng dụng).
  - Bảng `app_data_records` (Cột `data` dạng `JSONB` lưu dữ liệu linh hoạt, có index `[appId, entityName]`).
- [x] **Singleton Prisma Client:**
  - File: [`lib/prisma.ts`](file:///d:/DATN/gen-lowcode-app/lib/prisma.ts) (tránh connection leak khi Hot Reload).
- [x] **Runtime Server Actions (Type-safe CRUD):**
  - File: [`actions/runtimeActions.ts`](file:///d:/DATN/gen-lowcode-app/actions/runtimeActions.ts) (`getRecords`, `createRecord`, `updateRecord`, `deleteRecord`).

### Giai đoạn 2: AI Pipeline & Dynamic UI Engine (Đã chạy ổn định)
- [x] **Zod Validation Schema & Runtime Builder:**
  - File: [`lib/schemas/appSpecSchema.ts`](file:///d:/DATN/gen-lowcode-app/lib/schemas/appSpecSchema.ts) (`defaultValue: z.string().optional()`).
  - File: [`lib/buildRuntimeZod.ts`](file:///d:/DATN/gen-lowcode-app/lib/buildRuntimeZod.ts) (Ép kiểu DatePicker sang Date, NumberInput sang number).
- [x] **AI Engine với Vercel AI SDK:**
  - File: [`actions/aiActions.ts`](file:///d:/DATN/gen-lowcode-app/actions/aiActions.ts) (`generateAppAction`, `refineAppAction` với Gemini 3.5 Flash).
- [x] **Bộ UI Components Shadcn:**
  - `button`, `input`, `label`, `checkbox`, `select`, `popover`, `calendar`, `dialog`, `table`.
- [x] **Dynamic Form & Table:**
  - File: [`components/dynamic/DynamicForm.tsx`](file:///d:/DATN/gen-lowcode-app/components/dynamic/DynamicForm.tsx) (React Hook Form + Zod Runtime).
  - File: [`components/dynamic/DynamicTable.tsx`](file:///d:/DATN/gen-lowcode-app/components/dynamic/DynamicTable.tsx) (TanStack Table v8: Search, Sort, Pagination).
- [x] **Trang Web App Động:**
  - File: [`app/app/[appId]/page.tsx`](file:///d:/DATN/gen-lowcode-app/app/app/[appId]/page.tsx) & [`components/dynamic/AppClientView.tsx`](file:///d:/DATN/gen-lowcode-app/components/dynamic/AppClientView.tsx).
- [x] **Landing Page Khởi tạo:**
  - File: [`app/page.tsx`](file:///d:/DATN/gen-lowcode-app/app/page.tsx) & [`components/dynamic/LandingPromptForm.tsx`](file:///d:/DATN/gen-lowcode-app/components/dynamic/LandingPromptForm.tsx).

---

### Giai đoạn 3: Tính năng Mở rộng Demo ĐATN (Lộ trình A đến Z)
- [x] **Bước 1: Smart Theming**
  - Thêm `theme: z.enum(["blue", "emerald", "violet", "amber", "rose"]).default("blue")` vào `AppSpecSchema`.
  - Cập nhật palette màu động trên toàn bộ giao diện `AppClientView.tsx`.
- [x] **Bước 2: AI Mock Data Generator**
  - Tạo Server Action `generateMockDataAction(appId, entityName, count)` trong `actions/aiActions.ts`.
  - Thêm nút **"🎲 Sinh 5 dữ liệu mẫu"** trên thanh công cụ App.
- [x] **Bước 3: Dashboard & Analytics View**
  - Cài đặt `recharts`.
  - Tạo component `components/dynamic/DynamicDashboard.tsx` (KPI Cards + Bar Chart cho trường số + Pie Chart cho trường Select).
  - Thêm thanh chuyển đổi chế độ xem (View Switcher: Table / Dashboard).
- [x] **Bước 4: Kanban Board View**
  - Cài đặt `@hello-pangea/dnd`.
  - Tạo component `components/dynamic/DynamicKanban.tsx` cho phép kéo thả card cập nhật trạng thái ngay lập tức.
  - Tích hợp vào View Switcher (`[ 📋 Bảng dữ liệu | 📊 Thống kê | 📌 Kanban ]`).
- [x] **Bước 5: Public Form Sharing**
  - Tạo route `app/share/[appId]/page.tsx` render form độc lập cho phép khách thu thập dữ liệu về CSDL admin.
  - Thêm `FieldSchema.isPublic` để kiểm soát field được hiển thị trên form công khai.
  - Bổ sung nút sao chép link và mã QR chia sẻ, chỉ hiển thị các field được phép public.

### Giai đoạn 4: Phân tích dữ liệu & Năng suất quản trị

Các hạng mục dưới đây vẫn dùng `AppSpec` và dữ liệu JSONB hiện có, không tạo thêm bảng SQL và không sinh SQL động.

- [x] **Bước 6: Data Quality Center**
  - Tính điểm hoàn thiện dữ liệu theo entity.
  - Phát hiện field bắt buộc bị thiếu, sai kiểu, giá trị Select không hợp lệ và bản ghi trùng lặp.
  - Hiển thị danh sách lỗi có thể bấm để mở đúng bản ghi cần sửa.
- [x] **Bước 7: AI Narrative Insights**
  - Tạo Server Action nhận các aggregate đã tính sẵn và trả về summary có cấu trúc bằng Zod.
  - Hiển thị câu chuyện dữ liệu bằng tiếng Việt, xu hướng, điểm bất thường và gợi ý hành động.
  - Không cho AI tự viết truy vấn SQL hoặc tự truy cập database.
- [x] **Bước 8: Saved Views và Export**
  - Lưu bộ lọc, sắp xếp và entity mặc định trong metadata app.
  - Export JSON/CSV phía client từ records đã tải, không thêm bảng lưu trữ.
- [x] **Bước 9: AI Schema Advisor**
  - Đề xuất label, validation, field layout và kiểu hiển thị dựa trên schema hiện tại.
  - Áp dụng thay đổi qua `refineAppAction` và vẫn bảo toàn toàn bộ `fieldName` cũ.

### Kết quả triển khai Giai đoạn 4

1. Data Quality quét records JSONB theo `AppSpec`, không cần bảng mới.
2. AI Narrative chỉ nhận aggregate đã tính sẵn và chỉ chạy khi người dùng bấm nút.
3. Saved Views lưu trong `AppDefinition.spec`, còn CSV/JSON được export ở client.
4. Schema Advisor truyền `instructionPrompt` vào `refineAppAction` và giữ nguyên `fieldName` cũ.

### P0: Nền tảng mở rộng field, template và public form

- [x] Mở rộng `FieldType`, runtime validation và conditional form.
- [x] Thư viện 7 template AppSpec tiếng Việt, tạo app và sinh mock data trực tiếp.
- [x] Relation & Lookup qua `app_data_records` JSONB, không thêm bảng mới.
- [x] Public Form nâng cao với hạn sử dụng, chống trùng, thank-you message và mã iframe.

### Kịch bản demo Giai đoạn 3–4

`Prompt tự nhiên` → `AI chọn theme` → `Sinh mock data` → `Dashboard KPI/biểu đồ` → `Kanban cập nhật trạng thái` → `Public Form + QR` → `Data Quality` → `AI Narrative Insights` → `Saved View/Export` → `Schema Advisor`.

---

### Giai đoạn 5: Benchmark, Tối ưu & Báo cáo Nghiệm thu
- [ ] Benchmark: Đo thời gian phản hồi AI trung bình (< 5s), tính toàn vẹn dữ liệu JSONB và độ trễ Server Action (< 100ms).
- [ ] Hoàn thiện Slide báo cáo thuyết trình ĐATN, Video Demo kịch bản tương tác thực tế.

---

## 6. ROADMAP NÂNG CẤP SẢN PHẨM

Các hạng mục dưới đây mở rộng khả năng ứng dụng thực tế, vẫn tuân thủ Schema-driven, sử dụng `AppSpec` và hai bảng JSONB hiện có.

### P0 — Tăng độ đa dạng và hiệu quả demo

- [x] **Template Gallery**
  - Cung cấp template CRM, nhân sự, kho hàng, ticket hỗ trợ, phòng khám, giáo dục và sự kiện.
  - Mỗi template có prompt mẫu, schema mẫu và nút sinh mock data.
- [x] **Bộ field nâng cao**
  - Bổ sung `Textarea`, `CurrencyInput`, `PhoneInput`, `MultiSelect`, `Rating`, `AddressInput` và `FileUpload`.
  - Mỗi component phải có runtime validation tương ứng trong `lib/validation/buildRuntimeZod.ts`.
- [x] **Conditional Form**
  - Hiển thị hoặc ẩn field theo giá trị của field khác.
  - Ví dụ hiển thị ngày giao hàng khi trạng thái là `Đã giao`.
- [x] **Relation và Lookup**
  - Cho phép record tham chiếu entity khác bằng ID trong JSONB.
  - Hỗ trợ các luồng đơn hàng–khách hàng, ticket–nhân viên và phiếu nhập–nhà cung cấp.
- [x] **Public Form nâng cao**
  - Bổ sung link hết hạn, trang cảm ơn tùy chỉnh, giới hạn gửi trùng và khả năng embed form.

### P1 — Tạo khác biệt cho sản phẩm

- [x] **Workflow Builder**
  - Khai báo các trạng thái và bước chuyển trong metadata.
  - Ví dụ `Mới tạo → Đang xử lý → Chờ duyệt → Hoàn tất`.
  - Hỗ trợ người phụ trách, điều kiện chuyển bước và thông báo trạng thái.
- [x] **AI Demo Scenario Generator**
  - Tạo trọn kịch bản `Schema → Theme → Mock Data → Dashboard → Kanban → Public Form` bằng một thao tác.
- [x] **AI Form UX Advisor**
  - Đề xuất nhóm field, label, validation và thứ tự nhập liệu phù hợp với nghiệp vụ.
  - Áp dụng qua `refineAppAction` và giữ nguyên `fieldName` hiện có.
- [x] **Embed và chia sẻ view**
  - Cho phép nhúng Dashboard hoặc Public Form vào website khác bằng iframe an toàn.
- [x] **Đa ngôn ngữ và định dạng địa phương**
  - Bổ sung cấu hình ngôn ngữ, tiền tệ, múi giờ và định dạng ngày trong `AppSpec`.

### P2 — Nền tảng vận hành thực tế

- [x] **Authentication và Role-based Access Control**
  - Phân quyền nhanh theo vai trò: `Admin` (Toàn quyền), `Biên tập` (Thêm/sửa/xóa record), `Chỉ xem` (Chỉ đọc).
  - Tích hợp kiểm tra quyền trực tiếp trên UI và Server Actions.
- [x] **Workspace và Multi-tenant**
  - Hỗ trợ chuyển đổi Workspace (`default`, `kinh_doanh`, `nhan_su`, `kho_hang`) lưu qua localStorage.
  - Phân tách cấu hình `workspaceId` trong `AppSpec`.
- [x] **Audit Log và Versioning**
  - Lưu lịch sử thao tác (Tạo, Sửa, Xóa bản ghi, Sửa Schema AI, Nhập file) vào `app_data_records` (`entityName: "__system_audit"`).
  - Giao diện `AuditLogDrawer` hiển thị chi tiết payload, thời gian và vai trò thực hiện.
- [x] **Import CSV/Excel có kiểm tra trước**
  - Thành phần `ImportDataWizard`: Đọc file bằng `xlsx`, tự động ánh xạ cột, xác thực từng dòng qua Zod runtime (`buildRuntimeZodSchema`).
  - Hiển thị bảng Preview (Dòng hợp lệ vs Dòng lỗi) và thực hiện nạp dữ liệu hàng loạt qua `bulkImportRecordsAction`.
- [x] **Notification và Webhook**
  - Tạo `lib/notifications/triggerWebhook.ts` gửi HTTP POST non-blocking với `AbortSignal.timeout(3000)` khi tạo, sửa hoặc xóa bản ghi theo `webhookUrl`.
  - Tích hợp `NotificationBell` gắn trên header ứng dụng, tự động cập nhật thông báo biến động dữ liệu gần nhất.
- [x] **PWA và trải nghiệm mobile**
  - Cấu hình `public/manifest.json`, viewport và `appleWebApp` trong `app/layout.tsx`.
  - Tối ưu giao diện cho màn hình nhỏ (`< 640px`): thanh công cụ co giãn tự động, vuốt Kanban ngang mượt mà (`overflow-x-auto touch-pan-x`), biểu mẫu một cột và nút bấm cảm ứng lớn trên `DynamicForm` và `PublicFormClient`.

### Nhóm người dùng mục tiêu

- Doanh nghiệp nhỏ cần CRM, nhân sự, kho hàng hoặc ticket nội bộ.
- Phòng nhân sự, kinh doanh, vận hành và chăm sóc khách hàng.
- Trường học, trung tâm đào tạo, phòng khám và ban tổ chức sự kiện.
- Freelancer, startup và Citizen Developer cần MVP nhanh.
- Sinh viên cần prototype hoặc kịch bản demo cho đồ án.

### Kịch bản sản phẩm mở rộng

`Mô tả tự nhiên` → `AI tạo schema` → `Chọn template` → `Sinh mock data` → `Dashboard` → `Workflow/Kanban` → `Public Form + QR` → `Data Quality` → `AI Insights` → `Saved View/Export` → `Chia sẻ hoặc Embed`.

---

## 7. RÀO CẢN CỐT LÕI & ROADMAP VẬN HÀNH THỰC TẾ (PRODUCTION READINESS)

> **Mục đích:** Theo dõi và thực hiện sau giai đoạn ĐATN để chuyển giao sản phẩm từ Prototype/MVP sang nền tảng vận hành thực tế / Commercial SaaS.

### 🔴 Nhóm 1: Rủi ro Bảo mật & Phân quyền (Mức độ: Cực kỳ nghiêm trọng)

- [ ] **1. Authentication thực tế & Server-side Session (Thay thế localStorage)**
  - Tích hợp giải pháp Auth chuẩn (Supabase Auth / NextAuth / Auth.js / Clerk).
  - Quản lý định danh người dùng qua HttpOnly Cookie / Secure Session Token.
  - Loại bỏ hoàn toàn việc nhận `actorRole` từ tham số client truyền vào Server Actions; kiểm tra quyền trực tiếp từ session server.
  - Mô hình Multi-tenancy: Bổ sung bảng `workspaces`, `workspace_members` có kiểm tra phân quyền dữ liệu mức độ tenant isolation.
- [ ] **2. Rate Limiting & Quota Control cho AI Actions**
  - Tích hợp Redis Rate Limiter (Upstash Redis / Vercel KV) để giới hạn tần suất gọi API (ví dụ: tối đa 5 request/phút theo IP/User).
  - Thiết lập Quota giới hạn số lượt prompt AI theo ngày/tháng cho từng người dùng/workspace để tránh cạn kiệt chi phí API (Denial of Wallet).
  - Bổ sung Timeout và Circuit Breaker khi Google AI API gặp sự cố hoặc quá tải.

### 🟠 Nhóm 2: Lưu trữ File & Hiệu năng CSDL (Mức độ: Quan trọng)

- [x] **3. Kết nối Cloud Storage thực tế cho FileUpload**
  - Thay thế `URL.createObjectURL(file)` tạm thời bằng Server Action `uploadFileAction` an toàn.
  - Hỗ trợ lưu trữ Cloud Storage (Supabase Storage bucket) kết hợp cơ chế lưu trữ tĩnh trên máy chủ (`/public/uploads`) hoạt động ngay lập tức không phụ thuộc bên ngoài.
  - Lưu URL công khai vĩnh viễn và metadata (dung lượng, định dạng) vào trường JSONB; kiểm tra giới hạn 10MB và chặn tệp thực thi cấm (`.exe`, `.bat`, `.cmd`, `.sh`, `.php`...).
- [x] **4. Server-side Pagination & GIN Indexing trên JSONB**
  - Cải tiến `getRecords` trong `actions/runtimeActions.ts` hỗ trợ phân trang ở cấp Database (`take`, `skip`, `count()`) với đầy đủ `page`, `pageSize`, `totalPages`, đồng thời giữ tương thích ngược 100% với caller cũ.
  - Cấu hình PostgreSQL GIN Index trên cột `data JSONB` (`@@index([data(ops: JsonbOps)], type: Gin, name: "idx_records_data_gin")`) và index kép tối ưu phân trang `[appId, entityName, createdAt(sort: Desc)]`.

### 🟡 Nhóm 3: Giám sát, Chống bot & Trải nghiệm Lỗi (Mức độ: Cần hoàn thiện)

- [x] **5. Error Boundaries & Fallback UI (Next.js)**
  - Bổ sung `app/error.tsx` và `app/global-error.tsx` để bắt lỗi runtime máy chủ và hiển thị giao diện thân thiện thay cho màn hình 500 mặc định.
  - Bổ sung `app/not-found.tsx` xử lý đường dẫn không tồn tại.
  - Bổ sung `app/loading.tsx` và `app/app/[appId]/loading.tsx` với Skeleton Loader chuẩn khi chuyển trang SSR/Streaming.
- [x] **6. Chống Bot & Spam trên Public Form (`/share/[appId]`)**
  - Tích hợp trường Honeypot ẩn và kiểm tra thời gian thao tác tối thiểu (< 800ms) để bẫy bot tự động.
  - Giới hạn tần suất gửi form công khai qua `lib/security/rateLimiter.ts` (IP Rate Limiting tối đa 5 lượt/phút).
  - Di chuyển toàn bộ logic kiểm tra hạn dùng và chống trùng lặp vào Server Action `submitPublicRecordAction`, loại bỏ việc để lộ danh sách bản ghi nội bộ ra client.
- [x] **7. Giám sát sự cố & Nhật ký lỗi tập trung (Monitoring & APM)**
  - Tạo `lib/monitoring/logger.ts` với structured logging (`INFO`, `WARN`, `ERROR`), hỗ trợ non-blocking webhook tới dịch vụ APM (Sentry, Logtail, Slack, Axiom).
  - Tích hợp hàm `captureException` vào Error Boundaries và Server Actions.

---

## 8. KẾ HOẠCH TRIỂN KHAI CHI TIẾT: PRODUCTION AUTH & MULTI-TIER RBAC (NEXTAUTH V5 + PRISMA)

> **Mục tiêu cốt lõi:** Đưa nền tảng từ mô hình chạy tự do (Anonymous/No-Auth) sang **Nền tảng Quản trị Đa người dùng Chuẩn Production (Multi-tenant SaaS)** với cơ chế bảo mật HttpOnly Session Cookie và kiểm soát quyền hạn nghiêm ngặt ở cấp độ Server Actions.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        KIẾN TRÚC PHÂN QUYỀN RBAC                       │
├────────────────────────────────┬───────────────────────────────────────┤
│ 🛡️ NỀN TẢNG (PLATFORM)         │ 📱 ỨNG DỤNG (APP-LEVEL)               │
│ • SUPER_ADMIN: Quản lý toàn sàn│ • OWNER: Chủ sở hữu app (toàn quyền)  │
│ • USER: Citizen Developer      │ • ADMIN: Sửa Schema, AI Refine, CRUD  │
│                                │ • EDITOR: Thêm/Sửa/Xóa dữ liệu        │
│                                │ • VIEWER: Chỉ xem Bảng & Dashboard    │
│                                │ • GUEST: Điền Public Form không cần login│
└────────────────────────────────┴───────────────────────────────────────┘
```

### 📋 Lộ trình 5 Bước Triển khai Code Thực tế

#### 🔹 Bước 1: Mở rộng CSDL Prisma & Thiết lập NextAuth Engine
- [x] **1.1 Cài đặt dependencies:**
  - `next-auth@beta`, `bcryptjs`, `@types/bcryptjs`.
- [x] **1.2 Mở rộng `prisma/schema.prisma`:**
  - Bổ sung model `User`:
    - `id`, `name`, `email` (unique), `passwordHash`, `image`, `platformRole` (`SUPER_ADMIN` | `USER`), `createdAt`.
  - Bổ sung model `AppMember` (Phân quyền App n - n):
    - `id`, `appId`, `userId`, `role` (`OWNER` | `ADMIN` | `EDITOR` | `VIEWER`), `createdAt`.
    - Ràng buộc: `@@unique([appId, userId])`.
  - Cập nhật model `AppDefinition`:
    - Thêm `ownerId String?`, quan hệ `owner User?`, quan hệ `members AppMember[]`.
  - Cập nhật model `AppDataRecord`:
    - Thêm `createdBy String?`, `updatedBy String?`.
- [x] **1.3 Đồng bộ CSDL an toàn:**
  - Chạy migration DDL và `pnpm prisma generate` thành công 100% (bảo toàn toàn bộ dữ liệu các app và record hiện có trên PostgreSQL Supabase).
- [x] **1.4 Khởi tạo cấu hình Auth.js:**
  - Tạo file `auth.ts` cấu hình NextAuth v5 Credentials Provider, JWT session strategy, bcrypt compare, callbacks chuyển thông tin user & role.
  - Tạo route handler `app/api/auth/[...nextauth]/route.ts`.
  - Cấu hình `AUTH_SECRET` và `AUTH_TRUST_HOST=true` trong `.env`.
  - Tạo file `auth.ts` với `PrismaAdapter`, Credentials Provider (so khớp email + bcrypt hash), cấu hình session JWT an toàn.
  - Tạo route handler `app/api/auth/[...nextauth]/route.ts`.

---

#### 🔹 Bước 2: Giao diện Người dùng (UI Đăng nhập, Đăng ký & Header Profile)
- [x] **2.1 Tạo trang Đăng nhập (`app/login/page.tsx`):**
  - Form nhập Email và Mật khẩu chuẩn shadcn/ui.
  - Bổ sung **2 Nút Đăng nhập Nhanh 1-Click (Demo Quick Login)**:
    - *⚡ Đăng nhập Super Admin (`admin@genlcdp.dev`)*
    - *⚡ Đăng nhập Citizen Developer (`user@genlcdp.dev`)*
- [x] **2.2 Tạo trang Đăng ký (`app/register/page.tsx`):**
  - Form tạo tài khoản Citizen Developer mới: Họ tên, Email, Mật khẩu (tối thiểu 6 ký tự).
  - Tích hợp Server Action `registerUserAction` tự động mã hóa mật khẩu bằng `bcryptjs` và tự đăng nhập sau khi hoàn tất.
- [x] **2.3 Tích hợp User Profile trên Header chung:**
  - Cập nhật Header trang chủ (`app/page.tsx`) và Header ứng dụng (`app/app/[appId]/page.tsx` qua `UserProfileMenu`):
    - Khi đã đăng nhập: Hiển thị Avatar (hình ảnh hoặc chữ cái đầu), Tên người dùng, Huy hiệu vai trò nền tảng (`Super Admin` / `Citizen Dev`), nút Đăng xuất (Logout).
    - Khi chưa đăng nhập: Hiển thị nút *"Đăng nhập"* và *"Đăng ký"*.

---

#### 🔹 Bước 3: Cơ chế Sở hữu Ứng dụng & Mời thành viên (Multi-tenant App Collaboration)
- [ ] **3.1 Tự động gán quyền Sở hữu khi Tạo App:**
  - Cập nhật `generateAppAction`, `createAppFromTemplateAction` và `createDemoScenarioAction`:
    - Lấy `session.user.id` từ server.
    - Tự động gán `ownerId = session.user.id` cho `AppDefinition`.
    - Tự động tạo một bản ghi `AppMember` với vai trò `OWNER`.
- [ ] **3.2 Xây dựng Modal Quản lý Thành viên (`components/dynamic/AppMembersModal.tsx`):**
  - Hiển thị danh sách thành viên hiện tại của App kèm vai trò tương ứng.
  - Form mời thành viên mới qua Email và gán vai trò (`ADMIN`, `EDITOR`, `VIEWER`).
  - Cho phép `OWNER` thay đổi vai trò hoặc xóa thành viên khỏi App.
- [ ] **3.3 Tạo các Server Actions quản lý thành viên:**
  - `inviteAppMemberAction(appId, email, role)`
  - `updateAppMemberRoleAction(appId, memberId, newRole)`
  - `removeAppMemberAction(appId, memberId)`

---

#### 🔹 Bước 4: Kiểm soát Quyền hạn ở cấp độ Server (Server-Side Enforcement)
- [ ] **4.1 Tạo module bảo mật `lib/security/rbac.ts`:**
  - Hàm `getAppUserRole(appId)`: Đọc session hiện tại và truy vấn bảng `AppMember`.
  - Hàm `requireAppRole(appId, minimumRole)`: Chặn đứng request và ném ngoại lệ nếu người dùng không đủ quyền.
- [ ] **4.2 Bảo vệ toàn diện các Server Actions:**
  - `deleteAppAction`, `refineAppAction`: Yêu cầu tối thiểu quyền `ADMIN` hoặc `OWNER`.
  - `createRecord`, `updateRecord`, `deleteRecord`, `bulkImportRecordsAction`: Yêu cầu tối thiểu quyền `EDITOR`.
  - `getRecords`: Yêu cầu tối thiểu `VIEWER` (ngoại lệ cho public form query).
  - Tự động gán `createdBy = session.user.id` khi tạo bản ghi và `updatedBy = session.user.id` khi cập nhật bản ghi.
- [ ] **4.3 Bảo vệ Router bằng `middleware.ts`:**
  - Kiểm tra session: Nếu chưa đăng nhập mà truy cập `/app/*` $\rightarrow$ Tự động chuyển hướng về `/login?callbackUrl=...`.
  - Cho phép truy cập công khai không cần đăng nhập đối với: `/`, `/share/*`, `/embed/*`, `/api/auth/*`.

---

#### 🔹 Bước 5: Seed Dữ liệu Tài khoản Mẫu & Tự động Kiểm thử
- [ ] **5.1 Tạo script seed dữ liệu (`scripts/seedAuth.ts`):**
  - Tạo sẵn tài khoản Super Admin: `admin@genlcdp.dev` / `Admin@123456`.
  - Tạo sẵn tài khoản Citizen Dev: `user@genlcdp.dev` / `User@123456`.
  - Tự động liên kết các ứng dụng hiện có trong database với tài khoản Super Admin để không bị mồ côi dữ liệu (orphan records).
- [ ] **5.2 Kiểm tra Type-safety & Build:**
  - Chạy `pnpm tsc --noEmit` đạt 0 lỗi.
  - Kiểm thử luồng phân quyền: Đăng nhập tài khoản Viewer $\rightarrow$ Nút xóa/sửa bị vô hiệu hóa; Thao tác gọi Server Action lén lút bị server từ chối.

