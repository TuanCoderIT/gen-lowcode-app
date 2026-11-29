# KIẾN TRÚC & QUY TRÌNH VẬN HÀNH CHÍNH CỦA HỆ THỐNG GENLCDP

> Tài liệu tóm tắt luồng chạy end-to-end (từ giao diện người dùng đến Server Actions, AI Pipeline và PostgreSQL JSONB), bản đồ file mã nguồn và lý do thiết kế kiến trúc của nền tảng **GenLCDP**.

---

## 1. Kiến trúc tổng thể (Metadata-Driven / Schema-Driven)

GenLCDP hoạt động theo mô hình **tách biệt hoàn toàn Metadata (bản thiết kế ứng dụng)** và **Runtime Engine (bộ máy dựng giao diện + kiểm tra dữ liệu)**:

```mermaid
flowchart LR
    U["Người dùng / Khách ngoài"] --> MW["middleware.ts\n(Edge Guard + NextAuth v5)"]
    MW --> UI["Next.js App Router\n(app/page.tsx, /app/[appId], /share, /embed)"]
    UI --> DC["Dynamic Components\n(Form, Table, Kanban, Dashboard, Copilot)"]
    DC --> SA["Server Actions\n(aiActions, runtimeActions, appCopilotActions...)"]
    SA --> SEC["RBAC & Rate Limiter\n(rbac.ts, rateLimiter.ts)"]
    SA --> AI["Vercel AI SDK + Gemini\n(generateObject + Zod Schema)"]
    SA --> DB[("PostgreSQL + Prisma\nAppDefinition (JSON)\nAppDataRecord (JSONB + GIN)")]
```

### Cấu trúc thư mục cốt lõi

| Tầng | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| **Database & Schema** | `prisma/schema.prisma` | Định nghĩa 4 bảng cố định: `User`, `AppMember`, `AppDefinition`, `AppDataRecord` (JSONB + GIN index). |
| **Hợp đồng dữ liệu (Contract)** | `lib/schemas/appSpecSchema.ts` | Định nghĩa Zod schema chuẩn `AppSpecSchema`, `EntitySchema`, `FieldSchema`, `WorkflowSchema`, `PublicFormSchema`... |
| **Chuẩn hóa & Validation** | `lib/relations/relationUtils.ts`<br>`lib/validation/buildRuntimeZod.ts` | Chống trùng `entityName`/`fieldName`, gỡ `relation` sai trên trường trạng thái; dựng Zod validator động cho form tại runtime. |
| **Bảo mật & Phân quyền** | `middleware.ts`<br>`server/security/auth.ts`<br>`server/security/rbac.ts`<br>`server/security/rateLimiter.ts` | Chặn route `/admin`, `/app/*`, `/profile`; xác thực NextAuth v5; kiểm tra vai trò `OWNER > ADMIN > EDITOR > VIEWER`; chống spam Public Form. |
| **Server Actions (Logic & AI)** | `server/actions/aiActions.ts`<br>`server/actions/requirementChatActions.ts`<br>`server/actions/appCopilotActions.ts`<br>`server/actions/runtimeActions.ts` | Tạo/nâng cấp/xóa app, sinh mock data, tư vấn BA, chẩn đoán app, CRUD dữ liệu JSONB, phân trang, audit log & webhook. |
| **Dynamic UI Engine** | `components/dynamic/AppClientView.tsx`<br>`DynamicForm.tsx`, `DynamicTable.tsx`<br>`DynamicKanban.tsx`, `DynamicDashboard.tsx` | Tự động biên dịch `AppSpec` thành giao diện bảng, form (gồm 11 Rich Components), Kanban kéo-thả và Dashboard biểu đồ. |
| **Cổng truy cập (Routes)** | `app/page.tsx`<br>`app/app/[appId]/page.tsx`<br>`app/share/[appId]/page.tsx`<br>`app/embed/[appId]/page.tsx`<br>`app/admin/*`, `app/profile/page.tsx` | Trang chủ, không gian chạy app động, Public Form, trang nhúng Iframe, cổng Super Admin và trang hồ sơ cá nhân. |

---

## 2. Các quy trình chạy chính của hệ thống (Từ đầu đến cuối)

### Luồng A: Xác thực & Bảo vệ định tuyến
1. Mọi request vào `/admin/*`, `/app/*`, `/profile/*` đi qua **`middleware.ts`**.
2. `middleware.ts` đọc session từ NextAuth (`server/security/auth.ts`):
   - Chưa đăng nhập $\rightarrow$ chuyển hướng về `/login?callbackUrl=...`.
   - Vào `/admin/*` nhưng `platformRole !== "SUPER_ADMIN"` $\rightarrow$ đẩy về `/`.
3. Khi gọi bất kỳ Server Action nào liên quan đến app (`runtimeActions.ts`, `aiActions.ts`, `memberActions.ts`, `appCopilotActions.ts`), hệ thống gọi **`requireAppRole(appId, minimumRole)`** trong `server/security/rbac.ts`:
   - `SUPER_ADMIN` $\rightarrow$ luôn được coi là `OWNER`.
   - `app.ownerId === session.user.id` $\rightarrow$ `OWNER`.
   - Thành viên trong bảng `app_members` $\rightarrow$ lấy `role` (`ADMIN`, `EDITOR`, `VIEWER`).

---

### Luồng B: Khởi tạo ứng dụng từ Prompt (hoặc Tư vấn BA Co-pilot)
1. **Trang chủ (`app/page.tsx` $\rightarrow$ `components/dynamic/LandingPromptForm.tsx`):**
   - Người dùng nhập mô tả ý tưởng. Nếu prompt quá ngắn (< 15 ký tự hoặc < 3 từ) hoặc người dùng bấm **"Tư vấn & Làm rõ cùng AI"**, hộp thoại **`AiRequirementChatModal.tsx`** mở ra.
2. **Tư vấn đa lượt (`server/actions/requirementChatActions.ts`):**
   - Hàm `sendRequirementChatMessageAction` kiểm tra bộ lọc nhanh ngoài phạm vi (~0ms) trước; nếu hợp lệ thì gọi `generateObject` (`gemini-3.5-flash-lite`) theo `RequirementChatResponseSchema`.
   - Lịch sử chat nháp được lưu tạm vào `localStorage` qua `lib/utils/copilotDraft.ts` (hết hạn 24h).
   - Khi đủ thông tin (`isReadyToBuild = true`), AI trả về `summary` + `enrichedPrompt` để người dùng bấm **"Chốt & Khởi tạo"**.
3. **Sinh cấu trúc App (`server/actions/aiActions.ts` $\rightarrow$ `generateAppAction`):**
   - Gọi `generateObject` (`gemini-3.6-flash`) ép đầu ra khớp 100% `AppSpecSchema`.
   - Chạy **`sanitizeGeneratedAppSpec` $\rightarrow$ `sanitizeAppSpecStructure`** (`lib/relations/relationUtils.ts`) để:
     - Loại bỏ `entityName`/`fieldName` trùng lặp.
     - Gỡ `relation` nếu AI gắn nhầm vào trường trạng thái `Select`, đảm bảo `options` hợp lệ.
     - Chuẩn hóa khóa ngoại `relation` (`targetEntity`, `displayField`).
   - Lưu vào PostgreSQL: tạo bản ghi `AppDefinition` (`spec` JSON) + tạo bản ghi `AppMember` (`role: "OWNER"`).
   - Chuyển hướng sang `/app/[appId]`.

---

### Luồng C: Biên dịch AppSpec thành giao diện & Thao tác dữ liệu (Runtime Engine)
1. **Nạp ứng dụng (`app/app/[appId]/page.tsx`):**
   - Server Component truy vấn `prisma.appDefinition.findUnique({ where: { appId } })`, chạy lại `sanitizeAppSpecStructure` để an toàn dữ liệu, kiểm tra vai trò người dùng (`getAppUserRole`), nạp các bản ghi đầu tiên của entity đầu tiên, rồi truyền xuống **`AppClientView.tsx`**.
2. **Render đa chế độ xem trong `components/dynamic/AppClientView.tsx`:**
   - **Bảng (`DynamicTable.tsx`):** Tự dựng cột từ `entity.fields` (`displayInTable !== false`), định dạng ngày/tiền theo `locale`, giải mã nhãn `relation`, hiển thị badge trạng thái, chữ ký, link GPS, mã VietQR.
   - **Biểu mẫu (`DynamicForm.tsx`):** Gọi **`buildRuntimeZodSchema(fields)`** (`lib/validation/buildRuntimeZod.ts`) để dựng validator Zod tại thời điểm chạy (xử lý cả điều kiện ẩn/hiện `visibleWhen`), gắn vào React Hook Form, render 11 Rich Components trong `components/dynamic/fields/`.
   - **Kanban (`DynamicKanban.tsx`):** Tự tìm trường `Select` trạng thái, nhóm bản ghi thành các cột, kéo-thả sẽ kiểm tra `validateTransition` (`lib/workflow/validateTransition.ts`) rồi gọi `updateRecord`.
   - **Dashboard (`DynamicDashboard.tsx`):** Tính KPI và vẽ biểu đồ cột/tròn trực tiếp từ metadata và records.
3. **Lưu trữ JSONB (`server/actions/runtimeActions.ts`):**
   - `getRecords`, `createRecord`, `updateRecord`, `deleteRecord` kiểm tra `requireAppRole`, ghi dữ liệu vào cột `data` (`Json` / JSONB) của bảng `app_data_records`, ghi audit log (`__system_audit`) và kích hoạt webhook (`triggerAppWebhook`).

---

### Luồng D: Hỏi, Chẩn đoán lỗi & Nâng cấp ứng dụng (Sticky AI App Co-pilot)
1. Trong `AppClientView.tsx`, người dùng có quyền `OWNER`/`ADMIN` thấy nút nổi **`Trợ lý AI Nâng cấp & Sửa lỗi`** (`components/dynamic/AppCopilotDock.tsx`) cố định ở chính giữa đáy màn hình.
2. **Bước 1 — Hỏi & Chẩn đoán (`server/actions/appCopilotActions.ts` $\rightarrow$ `sendAppCopilotMessageAction`):**
   - Đọc `AppSpec` hiện tại của app và gửi cho AI (`gemini-3.5-flash-lite`).
   - Nếu người dùng hỏi (*"Tại sao cột X hiện sai?"*), AI trả về `mode: "answer"` — giải thích nguyên nhân, **không đụng vào database**.
   - Nếu người dùng muốn sửa/thêm trường, AI trả về `mode: "propose_refine"` kèm **Thẻ Đề xuất Cập nhật** (`proposedChange`) và câu lệnh `refineInstruction`.
3. **Bước 2 — Chốt mới sửa (`server/actions/aiActions.ts` $\rightarrow$ `refineAppAction`):**
   - Chỉ chạy khi người dùng bấm **"Áp dụng cập nhật vào App"**.
   - Cập nhật `AppSpec` mới (bảo toàn `appId`, `entityName`, `fieldName` cũ), chạy `sanitizeAppSpecStructure`, ghi `AppDefinition`, đồng thời tự làm sạch dữ liệu cũ nếu có field vừa chuyển từ `relation` $\rightarrow$ `Select`, rồi ghi log `REFINE_SCHEMA`.

---

### Luồng E: Thu thập dữ liệu ngoài & Nhúng Website
1. **Public Form (`app/share/[appId]/page.tsx` $\rightarrow$ `components/dynamic/PublicFormGuard.tsx`):**
   - Không cần đăng nhập. Chỉ lấy các field có `isPublic !== false`.
   - Kiểm tra hết hạn (`expiresAt`), chống bot (Honeypot), giới hạn tần suất (`checkPublicFormRateLimit`), chống gửi trùng (`preventDuplicateField`) rồi gọi `submitPublicRecordAction` lưu thẳng vào `app_data_records`.
2. **Nhúng Iframe (`app/embed/[appId]/page.tsx`):**
   - Hỗ trợ 3 chế độ qua query `?view=form|table|dashboard` với giao diện rút gọn (không header/công cụ admin) để nhúng vào website khác.

---

## 3. Tại sao lại phải dùng cấu trúc này?

1. **Tại sao dùng Schema-driven JSON + Runtime Engine thay vì để AI sinh code `.tsx` / chạy `CREATE TABLE`?**
   - **An toàn & Không vỡ hệ thống:** Nếu cho AI sinh mã nguồn `.tsx` hoặc câu lệnh SQL `ALTER TABLE` trực tiếp từ prompt người dùng, chỉ cần AI viết sai cú pháp hoặc đổi tên cột là toàn bộ app sập hoặc mất dữ liệu. Với Schema-driven, AI **chỉ sinh JSON metadata**; giao diện React là code tĩnh đã kiểm thử chặt chẽ.
   - **Tốc độ & Chi phí:** Không cần bước compile/deploy lại Next.js mỗi khi tạo app mới hay thêm cột — cập nhật JSON trong DB là giao diện tự đổi ngay lập tức.

2. **Tại sao dùng 2 bảng `AppDefinition` + `AppDataRecord` (PostgreSQL JSONB) thay vì tạo bảng SQL riêng cho từng app?**
   - Nền tảng low-code đa người dùng (multi-tenant) cho phép tạo hàng trăm app có cấu trúc hoàn toàn khác nhau. Nếu mỗi app tạo 3–5 bảng SQL thật, database sẽ phình loạn schema và không thể nâng cấp động an toàn.
   - PostgreSQL **JSONB** kết hợp **GIN Index** (`idx_records_data_gin`) và **Composite B-Tree Index** (`[appId, entityName, createdAt(sort: Desc)]`) cho phép lưu cấu trúc linh hoạt từng app nhưng vẫn truy vấn, phân trang và tìm kiếm nhanh ở cấp database.

3. **Tại sao ép đầu ra AI bằng `generateObject` + Zod thay vì parse text/JSON thông thường?**
   - LLM trả text tự do rất hay thiếu dấu ngoặc, sai tên thuộc tính hoặc bịa kiểu component không tồn tại. `generateObject` kết hợp `AppSpecSchema` đảm bảo 100% output khớp hợp đồng kiểu TypeScript/Zod trước khi đi vào runtime.

4. **Tại sao tách `AppCopilotDock` (Chẩn đoán) khỏi `refineAppAction` (Ghi DB)?**
   - Tránh việc người dùng chỉ mới hỏi thăm hoặc báo lỗi giao diện mà AI đã vội ghi đè cấu trúc app. Việc tách bước **Xem trước đề xuất $\rightarrow$ Bấm Áp dụng** giúp quản trị viên kiểm soát thay đổi và bảo vệ dữ liệu đang chạy.

5. **Tại sao phân quyền 2 tầng (`PlatformRole` & `AppRole`)?**
   - `PlatformRole` (`SUPER_ADMIN` / `USER`) quản lý ở mức **toàn sàn** (`/admin/*`), chặn sớm ngay từ `middleware.ts`.
   - `AppRole` (`OWNER`, `ADMIN`, `EDITOR`, `VIEWER`) quản lý ở mức **từng ứng dụng**, đảm bảo chủ app toàn quyền (`OWNER` có thể xóa app, mời thành viên), `ADMIN` nâng cấp app, `EDITOR` thao tác dữ liệu và `VIEWER` chỉ xem.

