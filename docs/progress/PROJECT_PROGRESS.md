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
| **Giai đoạn Triển khai Production Auth & Multi-tier RBAC** | ✅ Hoàn thành | 100% | NextAuth v5, CSDL User/AppMember, Server-side RBAC, UI Login/Register, Route Guarding |
| **Giai đoạn Mở rộng: Super Admin Portal & Platform Control Plane (`/admin`)** | ✅ Hoàn thành | 100% | Quản trị Người dùng, Danh mục App toàn sàn, Giám sát AI Usage & Sức khỏe hệ thống |
| **Giai đoạn Mở rộng: AI Prompt Alignment & Extensibility Engine** | ⏳ Đang triển khai | 35% | Hoàn thành AI Business Analyst Co-pilot (Chat Modal & Server Action), chuẩn bị Rich Components |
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
- [x] **3.1 Tự động gán quyền Sở hữu khi Tạo App:**
  - Cập nhật `generateAppAction`, `createAppFromTemplateAction` và `createDemoScenarioAction`:
    - Lấy `session.user.id` từ server.
    - Tự động gán `ownerId = session.user.id` cho `AppDefinition`.
    - Tự động tạo một bản ghi `AppMember` với vai trò `OWNER`.
- [x] **3.2 Xây dựng Modal Quản lý Thành viên (`components/dynamic/AppMembersModal.tsx`):**
  - Hiển thị danh sách thành viên hiện tại của App kèm vai trò tương ứng (`OWNER`, `ADMIN`, `EDITOR`, `VIEWER`).
  - Form mời thành viên mới qua Email và gán vai trò (`ADMIN`, `EDITOR`, `VIEWER`).
  - Cho phép `OWNER` hoặc `ADMIN` thay đổi vai trò hoặc xóa thành viên khỏi App.
- [x] **3.3 Tạo các Server Actions quản lý thành viên:**
  - `inviteAppMemberAction(appId, email, role)`
  - `updateAppMemberRoleAction(appId, memberId, newRole)`
  - `removeAppMemberAction(appId, memberId)`

---

#### 🔹 Bước 4: Kiểm soát Quyền hạn ở cấp độ Server (Server-Side Enforcement)
- [x] **4.1 Tạo module bảo mật `lib/security/rbac.ts`:**
  - Hàm `getAppUserRole(appId)`: Đọc session hiện tại, kiểm tra Super Admin, Owner và truy vấn bảng `AppMember`.
  - Hàm `requireAppRole(appId, minimumRole)`: Chặn đứng request và ném ngoại lệ nếu người dùng không đủ quyền.
- [x] **4.2 Bảo vệ toàn diện các Server Actions:**
  - `refineAppAction`: Yêu cầu tối thiểu quyền `ADMIN` hoặc `OWNER`.
  - `createRecord`, `updateRecord`, `deleteRecord`, `bulkImportRecordsAction`: Yêu cầu tối thiểu quyền `EDITOR`.
  - Tự động gán `createdBy = session.user.id` khi tạo bản ghi và `updatedBy = session.user.id` khi cập nhật bản ghi.
- [x] **4.3 Bảo vệ Router bằng `middleware.ts`:**
  - Kiểm tra session: Nếu chưa đăng nhập mà truy cập `/app/*` $\rightarrow$ Tự động chuyển hướng về `/login?callbackUrl=...`.
  - Cho phép truy cập công khai không cần đăng nhập đối với: `/`, `/share/*`, `/embed/*`, `/api/auth/*`.

---

#### 🔹 Bước 5: Seed Dữ liệu Tài khoản Mẫu & Tự động Kiểm thử
- [x] **5.1 Tạo script seed dữ liệu (`scripts/seedAuth.ts`):**
  - Tạo sẵn tài khoản Super Admin: `admin@genlcdp.dev` / `Admin@123456`.
  - Tạo sẵn tài khoản Citizen Dev: `user@genlcdp.dev` / `User@123456`.
  - Tự động liên kết các ứng dụng hiện có trong database với tài khoản Super Admin để không bị mồ côi dữ liệu (orphan records).
- [x] **5.2 Kiểm tra Type-safety & Build:**
  - Chạy `pnpm tsc --noEmit` đạt 0 lỗi 100%.
  - Kiểm thử luồng phân quyền: Server Action từ chối mọi thao tác ghi nếu role không đạt yêu cầu.

---

## 9. KẾ HOẠCH TRIỂN KHAI CHI TIẾT: SUPER ADMIN PORTAL & PLATFORM CONTROL PLANE (`/admin`)

> **Mục tiêu cốt lõi:** Bổ sung phân hệ Quản trị Nền tảng (Platform Control Plane) độc lập tại route `/admin`, trao cho **SUPER_ADMIN** quyền năng giám sát toàn diện hệ sinh thái: Quản lý người dùng, Danh mục ứng dụng toàn sàn, Giám sát tài nguyên & chi phí AI (LLM Observability), và Sức khỏe hệ thống.
> **Nguyên tắc kiến trúc:** Tuyệt đối không sinh thêm bảng CSDL mới; tái sử dụng các model `User`, `AppMember`, `AppDefinition`, `AppDataRecord` hiện có; tuân thủ Schema-driven và Server-side RBAC.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        KIẾN TRÚC SUPER ADMIN PORTAL (/admin)                           │
├────────────────────────────────┬───────────────────────────────────────────────────────┤
│ 🛡️ BẢO MẬT & ROUTE GUARD       │ Server Component SSR check: platformRole === SUPER_ADMIN│
│                                │ Từ chối truy cập (403 Forbidden hoặc redirect về '/')  │
├────────────────────────────────┼───────────────────────────────────────────────────────┤
│ 📊 TAB 1: TỔNG QUAN HỆ THỐNG   │ KPI Cards: Users, Apps, Records, Lượt gọi AI ước tính │
│    (SYSTEM TELEMETRY)          │ Biểu đồ Recharts: Tăng trưởng & Phân bố Theme App     │
├────────────────────────────────┼───────────────────────────────────────────────────────┤
│ 👥 TAB 2: QUẢN LÝ NGƯỜI DÙNG   │ Bảng danh sách User, tìm kiếm, lọc vai trò            │
│    (USER GOVERNANCE)           │ Thống kê số App sở hữu, Đổi vai trò (USER ↔ ADMIN)    │
├────────────────────────────────┼───────────────────────────────────────────────────────┤
│ 📱 TAB 3: DANH MỤC APP TOÀN SÀN│ Tra cứu toàn bộ ứng dụng của mọi người dùng           │
│    (APP CATALOG & CLEANUP)     │ Xem nhanh cấu hình JSON (Spec Inspector), Xóa app rác │
├────────────────────────────────┼───────────────────────────────────────────────────────┤
│ ⚡ TAB 4: USAGE & AI QUOTAS   │ Thống kê dung lượng JSONB theo App                    │
│    (RESOURCE OBSERVABILITY)    │ Thống kê số lượt gọi AI (Generate/Refine/Mock Data)   │
└────────────────────────────────┴───────────────────────────────────────────────────────┘
```

### 📋 Lộ trình 5 Giai đoạn Triển khai Code Chi tiết

#### 🔹 Giai đoạn 1: Server-side Security Guard & Layout Khung Quản trị (`/admin`)
- [x] **1.1 Server-side Route Guard (`app/admin/layout.tsx` & `middleware.ts`):**
  - Cập nhật `middleware.ts` bảo vệ route `/admin` và `/admin/:path*`, tự động chuyển hướng về `/login` nếu chưa đăng nhập, hoặc về `/` nếu không phải `SUPER_ADMIN`.
  - Trong `app/admin/layout.tsx`, xác thực nghiêm ngặt bằng SSR qua `auth()`: Nếu chưa đăng nhập chuyển hướng về `/login`, nếu không phải `SUPER_ADMIN` hiển thị giao diện từ chối 403 Forbidden chuẩn UX.
- [x] **1.2 Bố cục Giao diện Admin Shell (`app/admin/layout.tsx` & `app/admin/AdminNav.tsx`):**
  - Thiết kế Header & thanh điều hướng Tabs (`AdminNav`) chuyên nghiệp phong cách Dashboard SaaS với font **Plus Jakarta Sans**.
  - 4 Tabs điều hướng: *Tổng quan Hệ thống*, *Quản lý Người dùng*, *Danh mục Ứng dụng*, *Giám sát AI & Quotas*.
  - Nút chuyển nhanh *"Về Trang chủ Citizen Dev"* và tích hợp `UserProfileMenu`.
- [x] **1.3 Tích hợp Lối tắt (Entry point):**
  - Cập nhật [components/dynamic/UserProfileMenu.tsx](file:///d:/DATN/gen-lowcode-app/components/dynamic/UserProfileMenu.tsx): Thêm nút bấm *"🛡️ Trang Quản trị Hệ thống"* khi `isSuperAdmin === true`, dẫn thẳng tới `/admin`.

---

#### 🔹 Giai đoạn 2: Module Tổng quan Hệ thống (System Overview & Telemetry)
- [x] **2.1 Server Action thống kê số liệu nền tảng (`server/actions/adminActions.ts`):**
  - Hàm `getPlatformStatsAction()`:
    - Đếm tổng số người dùng (`prisma.user.count()`) & người dùng mới trong 7 ngày gần nhất.
    - Đếm tổng số ứng dụng (`prisma.appDefinition.count()`) & số ứng dụng tạo trong 7 ngày.
    - Đếm tổng số bản ghi dữ liệu JSONB (`prisma.appDataRecord.count()`) & tính mật độ trung bình bản ghi/app.
    - Thống kê phân bố Theme màu sắc của các ứng dụng (Blue, Emerald, Violet, Amber, Rose) bằng cách parse `spec.theme`.
    - Thống kê Top 5 ứng dụng có số bản ghi nhiều nhất và 5 ứng dụng tạo gần đây.
    - Thống kê tình trạng sức khỏe thời gian thực: Đo độ trễ kết nối PostgreSQL (SELECT 1), Trạng thái cấu hình API Key (Gemini), NextAuth JWT session.
- [x] **2.2 Giao diện KPI & Biểu đồ (`components/admin/SystemOverviewTab.tsx`):**
  - 4 Thẻ KPI nổi bật: *Người dùng (kèm badge tăng trưởng 7 ngày & tỷ lệ vai trò)*, *Tổng Ứng dụng*, *Dữ liệu JSONB*, *Mật độ Dữ liệu Trung bình*.
  - Biểu đồ Donut/Pie Chart Recharts trực quan hóa phân bố Theme Palette màu sắc ứng dụng với Legend và Tooltip.
  - Biểu đồ Bar Chart Recharts hiển thị Top 5 ứng dụng có lượng bản ghi JSONB lớn nhất hệ thống.
  - Bảng tóm tắt 5 ứng dụng mới tạo kèm theme badge, chủ sở hữu và nút mở trực tiếp `/app/[appId]`.
  - Bảng chỉ số vận hành & giám sát sức khỏe dịch vụ: PostgreSQL, Google Gemini AI, Auth & RBAC.
  - Tích hợp mượt mà vào [app/admin/page.tsx](file:///d:/DATN/gen-lowcode-app/app/admin/page.tsx) với SSR.

---

#### 🔹 Giai đoạn 3: Module Quản lý Người dùng (User Governance & Access Control)
- [x] **3.1 Server Actions quản lý người dùng (`server/actions/adminActions.ts`):**
  - Hàm `getAllUsersAction(searchQuery?, roleFilter?)`:
    - Truy vấn danh sách người dùng kèm số lượng `ownedApps` và `memberships`.
  - Hàm `updateUserPlatformRoleAction(targetUserId, newRole)`:
    - Cho phép Super Admin thăng cấp tài khoản thành `SUPER_ADMIN` hoặc hạ cấp về `USER`.
    - Ràng buộc an toàn: Không cho phép Super Admin tự hạ quyền chính mình và đảm bảo hệ thống luôn còn ít nhất 1 Super Admin.
  - Hàm `deleteUserAsAdminAction(targetUserId)`:
    - Xóa tài khoản vi phạm hoặc rác an toàn, chặn tự xóa chính mình và tự động chuyển các app sở hữu về vô chủ an toàn.
- [x] **3.2 Giao diện Danh sách Người dùng (`components/admin/UserManagementTab.tsx`):**
  - Bảng danh sách người dùng với Avatar, tên, email, huy hiệu "Bạn" cho tài khoản hiện tại.
  - Bộ lọc tức thì: *Tất cả*, *Super Admin*, *Citizen Dev*, kết hợp thanh tìm kiếm theo tên và email.
  - Thống kê số lượng app sở hữu và app tham gia của từng user, kèm preview tên app.
  - Hộp thoại Modal xác nhận thăng cấp/hạ cấp vai trò có cảnh báo chi tiết.
  - Hộp thoại Modal xác nhận xóa người dùng với cảnh báo chuyển quyền sở hữu ứng dụng.
  - Route [app/admin/users/page.tsx](file:///d:/DATN/gen-lowcode-app/app/admin/users/page.tsx) hoàn chỉnh kết nối trực tiếp với tab điều hướng.

---

#### 🔹 Giai đoạn 4: Module Quản trị Ứng dụng Toàn sàn & Dọn dẹp Dữ liệu (App Catalog)
- [x] **4.1 Server Actions tra cứu & dọn dẹp app (`server/actions/adminActions.ts`):**
  - Hàm `getAllAppsAdminAction(searchQuery?)`:
    - Truy vấn tất cả ứng dụng trong hệ thống, include `owner` (name, email) và đếm `_count: { records: true, members: true }`.
    - Phân tích `spec` để trích xuất số lượng Entities, tổng số Fields, và Theme Palette màu sắc.
  - Hàm `deleteAppAsAdminAction(targetAppId)`:
    - Super Admin có quyền xóa bất kỳ ứng dụng nào để dọn dẹp app rác.
    - Tận dụng triệt để Prisma Cascade để tự động xóa sạch các bản ghi dữ liệu `AppDataRecord` và `AppMember` tương ứng, không gây rò rỉ dữ liệu mồ côi.
- [x] **4.2 Giao diện Quản lý Ứng dụng (`components/admin/AppCatalogTab.tsx`):**
  - Bảng danh sách ứng dụng toàn sàn với Tên app, App ID, Theme badge, Chủ sở hữu, Cấu trúc Schema (Entities/Fields), Dữ liệu JSONB, và ngày tạo.
  - Bộ lọc tức thì theo Theme (Blue, Emerald, Violet, Amber, Rose) và 3 tùy chọn sắp xếp (*Mới nhất*, *Nhiều bản ghi nhất*, *Quy mô lớn*).
  - Thanh tìm kiếm thời gian thực theo Tên app, Mã ID hoặc thông tin Chủ sở hữu.
  - Hộp thoại `AppSpec Inspector Modal`: Cho phép Super Admin kiểm tra toàn bộ cấu hình JSON của schema với nút *"Sao chép JSON"* 1-click.
  - Nút *"Mở"* liên kết trực tiếp tới `/app/[appId]` trên tab mới.
  - Hộp thoại Modal xóa ứng dụng màu đỏ cảnh báo chi tiết số lượng bản ghi JSONB sẽ bị dọn dẹp vĩnh viễn.
  - Route [app/admin/apps/page.tsx](file:///d:/DATN/gen-lowcode-app/app/admin/apps/page.tsx) hoàn chỉnh kết nối trực tiếp với tab điều hướng.

---

#### 🔹 Giai đoạn 5: Module Giám sát Tài nguyên & Hạn mức AI (Usage & Quotas Monitoring)
- [x] **5.1 Server Action trích xuất số liệu tiêu thụ (`server/actions/adminActions.ts`):**
  - Hàm `getPlatformUsageAction()`:
    - Thống kê số lượng bản ghi `__system_audit` để trích xuất tần suất thao tác (Tạo record, Cập nhật record, Xóa record, AI Refine Schema, Nhập bulk Excel/CSV).
    - Ước tính số lượt gọi Gemini AI (Dựa trên số lượng app tạo mới + số lần refine/mock data trong audit log) và lượng token tiêu thụ.
    - Đo lường dung lượng lưu trữ tương đối của các app trong bảng `app_data_records` (tách biệt bản ghi nghiệp vụ và bản ghi audit).
    - Trích xuất bảng xếp hạng Top Người dùng tích cực nhất (Active Creators).
- [x] **5.2 Giao diện Giám sát Chi phí & Quota (`components/admin/UsageMonitoringTab.tsx`):**
  - 4 Thẻ KPI: *Lượt gọi Gemini AI*, *Dung lượng JSONB*, *Sự kiện Audit Log*, *Độ trễ trung bình AI (~2.4s)*.
  - Biểu đồ Bar Chart Recharts trực quan hóa tần suất thao tác dữ liệu (Tạo, Sửa, Xóa, Refine Schema, Nhập Excel).
  - Bảng danh sách Top người dùng tích cực nhất kèm thứ hạng và số lượng app sở hữu.
  - Khung chính sách định mức Quotas (Free Tier vs Pro Tier vs Enterprise) phục vụ thuyết trình mô hình thương mại hóa khi bảo vệ ĐATN.
  - Route [app/admin/usage/page.tsx](file:///d:/DATN/gen-lowcode-app/app/admin/usage/page.tsx) hoàn chỉnh kết nối trực tiếp với tab điều hướng.

---

### 🔍 Tiêu chí Nghiệm thu Kỹ thuật (DoD - Definition of Done)
1. **Type Safety & Build:** `pnpm tsc --noEmit` đạt 0 lỗi 100%.
2. **Bảo mật tuyệt đối:** Tài khoản không có `platformRole === "SUPER_ADMIN"` khi gõ `/admin` trên URL lập tức bị chặn, không rò rỉ bất kỳ dữ liệu nào.
3. **Hiệu năng & Trải nghiệm:** Bảng danh sách hỗ trợ tìm kiếm mượt mà; Server Actions xử lý type-safe; giao diện đồng bộ font chữ Plus Jakarta Sans hiện đại.
4. **Bảo toàn CSDL:** Không thay đổi cấu trúc bảng SQL, tận dụng triệt để dữ liệu JSONB và quan hệ Prisma hiện có.

---

## 10. ĐỊNH HƯỚNG TỐI ƯU HÓA TRẢI NGHIỆM AI & MỞ RỘNG BỘ KHUNG (AI ALIGNMENT & EXTENSIBILITY ROADMAP)

> **Bối cảnh & Mục tiêu:** Giải quyết triệt để 2 vấn đề cốt lõi của kiến trúc Schema-driven Low-Code:
> 1. *Giảm thiểu sai lệch ý đồ nghiệp vụ khi người dùng nhập Prompt mơ hồ hoặc quá ngắn.*
> 2. *Tháo gỡ giới hạn "bị đóng khung" khi người dùng cần các tính năng tương tác phong phú hoặc logic nghiệp vụ nâng cao.*

### 📋 3 Hạng mục Chiến lược

#### 🔹 Hạng mục 1: AI Business Analyst Co-pilot (Cơ chế Hội thoại Lấy yêu cầu Đa lượt trước khi Chốt)
- [x] **1.1 Trợ lý Hội thoại Phân tích Nghiệp vụ (Conversational Requirement Engineering Agent):**
  - Đóng vai trò là một **Chuyên viên Phân tích Nghiệp vụ (Business Analyst - BA)** thông minh, đồng hành cùng Citizen Developer trước khi tiến hành sinh mã.
  - Server Action `server/actions/requirementChatActions.ts`: Tích hợp Vercel AI SDK `generateObject` với Gemini 3.5 Flash và Zod schema `RequirementChatResponseSchema`.
  - Khi người dùng nhập ý tưởng ban đầu (ví dụ: *"tạo web quản lý bán hàng"*, *"app phòng khám"*):
    - Hệ thống không vội vàng gọi `generateAppAction` ngay (tránh rủi ro đoán mò 1-shot).
    - AI chủ động mở cuộc hội thoại ngắn gọn (2–3 lượt) để hỏi rõ bài toán:
      1. *Đối tượng & Ngữ cảnh cụ thể* (Bán lẻ thời trang, đồ ăn, hay thiết bị công nghệ; quy mô bao nhiêu người dùng?).
      2. *Quy trình nghiệp vụ cốt lõi* (Các cột Kanban theo dõi trạng thái: Mới đặt -> Đang đóng gói -> Đang ship -> Hoàn tất).
      3. *Điểm chạm thu thập dữ liệu* (Có cần mở Public Form & mã QR cho khách hàng/ứng viên tự điền không?).
    - Cung cấp sẵn các **Quick-reply Chips (Gợi ý câu trả lời nhanh)** để người dùng chỉ cần bấm 1 chạm nếu không muốn gõ phím.
- [x] **1.2 Giao diện Khung Chat & Thẻ Chốt Thiết kế (`components/dynamic/AiRequirementChatModal.tsx`):**
  - Thiết kế Modal Chat trực quan ngay tại Landing Page với animation mượt mà, bong bóng chat phân biệt User và AI BA, tự động cuộn xuống cuối.
  - Hỗ trợ nút *"⚡ Bỏ qua & Tạo ngay"* cho người dùng muốn tạo ngay lập tức không cần tư vấn.
  - Khi AI đã nắm bắt đủ thông tin (`isReadyToBuild === true`), AI tự động kết xuất **Thẻ Tóm tắt Thiết kế (Design Summary Card)**:
    - *Tên ứng dụng đề xuất, Palette màu Theme phù hợp.*
    - *Danh sách thực thể & trường dữ liệu trọng tâm.*
    - *Quy trình trạng thái Kanban & cấu hình form công khai.*
  - Tích hợp nút hành động nổi bật: **"🚀 Chốt & Khởi tạo ứng dụng ngay"** (hoặc tiếp tục chat để tinh chỉnh).
  - Tích hợp liền mạch vào `components/dynamic/LandingPromptForm.tsx` với nút bấm *"💬 Tư vấn & Làm rõ cùng AI (Khuyên dùng)"*. Khi prompt quá ngắn (< 15 ký tự), hệ thống tự động gợi ý kích hoạt modal tư vấn.

---

#### 🔹 Hạng mục 2: Bổ sung Bộ Component "Thời thượng" vào Bộ khung Runtime (Rich Built-in Components)
- [x] **2.1 Component Ký tên Điện tử (`SignaturePad` / `dataType: "signature"`):**
  - Thêm `dataType: "signature"` và `component: "SignaturePad"` vào `lib/schemas/appSpecSchema.ts` và `lib/validation/buildRuntimeZod.ts`.
  - Tạo component `components/dynamic/fields/SignaturePadField.tsx` cho phép vẽ chữ ký trên canvas (hỗ trợ cảm ứng điện thoại & chuột), xuất ra chuỗi Base64 an toàn lưu trong JSONB.
  - Ứng dụng: Biên bản giao hàng, ký nhận thiết bị, cam kết hợp đồng.
- [x] **2.2 Component Tạo mã Chuyển khoản Tự động (`VietQRInput` / `dataType: "vietqr"`):**
  - Thêm `dataType: "vietqr"`, `component: "VietQRInput"` và cấu hình `vietqrConfig` optional vào `FieldSchema`.
  - Tự động sinh mã QR chuyển khoản nhanh NAPAS 247 theo chuẩn VietQR dựa trên Số tài khoản + Ngân hàng + Số tiền (từ trường `CurrencyInput`) + Nội dung chuyển khoản.
  - Ứng dụng: Hóa đơn, phiếu thu, đặt cọc phòng khám, đăng ký sự kiện.
- [x] **2.3 Component Bản đồ & Định vị Vị trí (`LocationPicker` / `dataType: "location"`):**
  - Thêm `dataType: "location"` và `component: "LocationPicker"`.
  - Tích hợp bản đồ trực quan nhẹ (OpenStreetMap / Leaflet) cho phép ghim vị trí hoặc lấy tọa độ GPS hiện tại kèm địa chỉ văn bản.
  - Ứng dụng: Quản lý kho bãi, địa điểm check-in sự kiện, địa chỉ giao nhận hàng.

---

#### 🔹 Hạng mục 3: Kiến trúc Lai & Mở rộng Cấp cao (Hybrid Sandbox Extensibility & Custom Code Block)
- [ ] **3.1 Cơ chế Nhúng Khối Giao diện Tự do trong Sandbox Cách ly (Custom Sandboxed Widget):**
  - Thiết kế thành phần `CustomSandboxView` cho phép render các đoạn mã HTML/React UI tùy biến trong `iframe` hoặc Web Component cách ly (Shadow DOM).
  - Kết nối dữ liệu 2 chiều qua `postMessage` hoặc Context API an toàn: Widget có thể đọc bản ghi JSONB hiện tại nhưng không có quyền truy cập DOM hoặc cookie của ứng dụng mẹ.
- [ ] **3.2 Động cơ Tính toán Công thức An toàn (Safe Computed Formula Engine):**
  - Cho phép khai báo trường tính toán tự động trong `FieldSpec` (ví dụ: `thanh_tien = so_luong * don_gia * (1 - chiet_khau)`).
  - Thực thi tính toán qua AST parser an toàn (như `mathjs` hoặc biểu thức pure Zod), tuyệt đối không dùng `eval()` nhằm ngăn chặn rủi ro Code Injection.
- [ ] **3.3 Cơ chế Tích hợp Tự động hóa Ngoài (Outbound Automation & Webhook Actions):**
  - Nâng cấp `triggerWebhook` hỗ trợ cấu hình Header, Bearer Token và Mapping Payload linh hoạt.
  - Cho phép gắn Webhook Trigger trực tiếp vào các nút thao tác trên Table/Form (ví dụ: Nút *"Gửi thông báo Zalo/Telegram"*, *"Đẩy đơn sang hệ thống giao hàng"*).

