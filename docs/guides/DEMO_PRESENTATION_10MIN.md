# 📘 TỔNG QUAN DỰ ÁN, KỊCH BẢN DEMO 10 PHÚT & HƯỚNG DẪN SLIDE (GenLCDP)

> **Mục đích tài liệu:** Tài liệu này cung cấp cái nhìn toàn diện về đồ án **GenLCDP** (từ lý do chọn đề tài, bài toán giải quyết, lợi ích thực tế đến toàn bộ các chức năng đang có) dành cho người ngoài đọc để nắm bắt nhanh dự án; đồng thời cung cấp **kịch bản báo cáo đi thẳng vào Demo Live trong 10 phút**, **nội dung chi tiết bộ 14 slide** và **hướng dẫn thiết kế slide** bám sát thực tế mã nguồn.

---

## TỔNG QUAN ĐỀ TÀI & GIỚI THIỆU DỰ ÁN (DÀNH CHO NGƯỜI ĐỌC TÌM HIỂU)

### 1. Dự án này là gì?
- **Tên đề tài:** *Xây dựng nền tảng Low-Code tạo sinh ứng dụng quản trị doanh nghiệp theo kiến trúc Schema-driven (GenLCDP — Generative Low-Code Development Platform).*
- **Bản chất hệ thống:** GenLCDP là một nền tảng web cho phép **người dùng phổ thông không chuyên lập trình (Citizen Developer)** chỉ cần mô tả nhu cầu quản lý bằng ngôn ngữ tự nhiên tiếng Việt (ví dụ: *"Quản lý đơn hàng và giao nhận"*, *"Quản lý tuyển dụng"*), hệ thống sẽ dùng AI để tư vấn làm rõ nghiệp vụ và **tự động dựng thành một phần mềm quản trị hoàn chỉnh** ngay lập tức (gồm Form nhập liệu, Bảng dữ liệu, Bảng kéo-thả Kanban, Dashboard thống kê, Form thu thập dữ liệu công khai và Phân quyền nhiều người dùng).
- **Điểm khác biệt cốt lõi:** Thay vì để AI sinh ra mã nguồn `.tsx`, `.ts`, `.sql` (dễ lỗi cú pháp, khó kiểm soát bảo mật và không thể tự động chạy an toàn), GenLCDP áp dụng kiến trúc **Schema-driven**: AI chỉ sinh **đặc tả cấu hình JSON (`AppSpec`)** được kiểm chứng chặt chẽ bằng **Zod (`AppSpecSchema`)**. Sau đó **Runtime Engine** đọc metadata này để render giao diện động và lưu trữ dữ liệu trên **PostgreSQL JSONB** (`AppDefinition` & `AppDataRecord`).

---

### 2. Lý do chọn đề tài
1. **Khoảng trống chuyển đổi số ở doanh nghiệp vừa và nhỏ (SME):** Phần lớn doanh nghiệp nhỏ, đội nhóm vận hành vẫn quản lý bằng Excel/Google Sheets rời rạc — rất khó phân quyền, dễ sai lệch công thức và không có quy trình trạng thái (Kanban/Workflow). Trong khi đó, thuê viết phần mềm riêng (may đo) tốn chi phí cao và mất nhiều tuần/tháng để thay đổi mỗi khi quy trình phát sinh thêm trường mới.
2. **Hạn chế của làn sóng AI Code-generation hiện nay:** Các công cụ AI tạo app bằng cách sinh thẳng code (như sinh component React hoặc câu lệnh SQL) thường gặp lỗi runtime, tiềm ẩn rủi ro thực thi mã không an toàn, và đặc biệt là **rất dễ làm hỏng hoặc mất dữ liệu cũ** khi người dùng yêu cầu chỉnh sửa/nâng cấp bảng dữ liệu nhiều lần.
3. **Nhu cầu thực tế về tính bản địa hóa & an toàn vận hành:** Các nền tảng Low-code quốc tế thường thiếu các thành phần đặc thù tại Việt Nam (như mã thanh toán **VietQR**, số điện thoại/địa chỉ Việt Nam, giao diện tiếng Việt tự nhiên) hoặc thiếu các công cụ AI hỗ trợ kiểm soát chất lượng dữ liệu và quản trị SaaS đa người dùng ngay trong một nền tảng thống nhất.

---

### 3. Bài toán dự án giải quyết
GenLCDP tập trung giải quyết trọn vẹn **4 bài toán kỹ thuật & nghiệp vụ cốt lõi**:
- **Bài toán 1 — Giảm khoảng cách từ ý tưởng ngắn đến phần mềm đúng nghiệp vụ:** Người dùng thường nhập prompt rất ngắn khiến AI đoán sai. GenLCDP giải quyết bằng **AI Business Analyst Co-pilot** hỏi lại 2–3 câu ngắn gọn kèm nút chọn nhanh trước khi sinh cấu hình.
- **Bài toán 2 — Sinh ứng dụng tức thì nhưng an toàn tuyệt đối (Zero-deployment & Type-safe):** Không biên dịch/deploy lại code mỗi lần tạo app. Mọi giao diện và luật kiểm tra dữ liệu (validation) được dựng động tại runtime từ JSON đã qua kiểm duyệt `AppSpecSchema`.
- **Bài toán 3 — Nâng cấp cấu trúc ứng dụng mà không mất dữ liệu cũ:** Khi người dùng dùng AI để thêm/sửa trường hoặc tối ưu biểu mẫu (`refineAppAction`), hệ thống bắt buộc giữ nguyên `fieldName` và `entityName` cũ, đảm bảo **100% bản ghi JSONB đã lưu trước đó vẫn đọc và hiển thị nguyên vẹn**.
- **Bài toán 4 — Phân tích dữ liệu bằng AI nhưng không dùng Text-to-SQL:** Tránh rủi ro AI sinh câu SQL sai hoặc làm lộ dữ liệu trái phép. Server tự tính sẵn các chỉ số tổng hợp (aggregate) rồi mới gửi cho AI diễn giải thành nhận định tiếng Việt (`AiNarrativePanel`).

---

### 4. Lợi ích & Giá trị mang lại
- **Đối với Citizen Developer / Chủ doanh nghiệp SME:** Rút ngắn thời gian dựng hệ thống quản trị từ **vài tuần xuống còn vài phút**; tự do thêm/bớt trường dữ liệu khi nghiệp vụ thay đổi mà không cần biết lập trình hay thuê ngoài.
- **Đối với đội ngũ vận hành dữ liệu:** Có ngay 3 góc nhìn đồng bộ (Bảng, Kanban, Dashboard) trên cùng một nguồn dữ liệu sạch; thu thập dữ liệu khách hàng/ứng viên bên ngoài dễ dàng qua **Public Form & QR Code**; import/export Excel, CSV nhanh chóng.
- **Đối với Quản trị viên hệ thống (SaaS Admin):** Dễ dàng kiểm soát phân quyền chi tiết đến từng ứng dụng (`OWNER`, `ADMIN`, `EDITOR`, `VIEWER`), theo dõi lịch sử thao tác (`Audit Log`), kiểm tra cấu trúc JSON của từng app và giám sát tài nguyên AI tiêu thụ tại cổng `/admin`.

---

### 5. Danh sách các chức năng chính của toàn dự án (Bám sát thực tế)

| Nhóm chức năng | Các tính năng cụ thể đã triển khai | Thành phần / Đường dẫn thực tế |
| :--- | :--- | :--- |
| **1. Khởi tạo & Thiết kế ứng dụng** | • **AI BA Co-pilot:** Hỏi làm rõ yêu cầu, gợi ý Quick-reply Chips, Thẻ Tóm tắt Thiết kế.<br>• **10 Template ngành nghề:** Tạo nhanh 1-click (TMĐT, Bệnh viện, Trường học, Dự án, BĐS, Nhà hàng, Chuỗi cung ứng, Tuyển dụng, SaaS thuê bao, Sự kiện).<br>• **Smart Theme & Mock Data:** Tự phối màu theo ngữ cảnh và sinh dữ liệu mẫu thực tế. | `LandingPromptForm`, `AiRequirementChatModal`, `TemplateGallery`, `APP_TEMPLATES`, `generateAppAction`, `generateMockDataAction` |
| **2. Runtime Engine & Rich Fields** | • **Bảng dữ liệu (`DynamicTable`):** Tìm kiếm, sắp xếp, lọc, phân trang, CRUD.<br>• **Biểu mẫu động (`DynamicForm`):** Validation động qua Zod (`buildRuntimeZod`) & hiển thị có điều kiện (Conditional Form).<br>• **11 Rich Fields:** `CurrencyInput`, `VietQRInput`, `SignaturePadField` (ký tay), `LocationPicker` (GPS Leaflet), `RelationSelect` (liên kết bảng), `FileUpload`, `MultiSelect`, `PhoneInput`, `AddressInput`, `Rating`, `TextareaField`.<br>• **Kanban & Dashboard:** Kéo-thả đổi trạng thái (`DynamicKanban`), kiểm soát transition (`WorkflowConfigModal`) và biểu đồ KPI (`DynamicDashboard` - Recharts). | `AppClientView`, `DynamicTable`, `DynamicForm`, `DynamicKanban`, `DynamicDashboard`, `WorkflowConfigModal`, `components/dynamic/fields/*` |
| **3. Thu thập & Trao đổi dữ liệu** | • **Public Form & Embed:** Chia sẻ link `/share/[appId]`, mã **QR Code** và mã nhúng **Iframe** `/embed/[appId]` (không cần đăng nhập, chỉ lộ trường `isPublic`).<br>• **Chống spam/bot:** Honeypot, Rate Limiter, kiểm tra hạn nộp và trùng lặp.<br>• **Import / Export & Saved Views:** Import Excel/CSV có kiểm tra Zod từng dòng; lưu bộ lọc cá nhân và export CSV/JSON. | `ShareModal`, `PublicShareButton`, `PublicFormGuard`, `ImportDataWizard`, `SavedViewsBar`, `/share/[appId]`, `/embed/[appId]` |
| **4. AI Copilot vận hành & Nâng cấp** | • **AI Narrative Insights:** Phân tích xu hướng từ aggregate tính sẵn (không Text-to-SQL).<br>• **Data Quality Center:** Chấm điểm chất lượng dữ liệu (%) và cảnh báo thiếu/sai/trùng lặp.<br>• **Schema Advisor & Form UX Advisor:** Đề xuất tối ưu schema và trải nghiệm biểu mẫu.<br>• **AI Refine:** Nâng cấp app bằng ngôn ngữ tự nhiên nhưng bảo toàn 100% `fieldName` & dữ liệu JSONB cũ. | `AiNarrativePanel`, `DataQualityCenter`, `SchemaAdvisorDrawer`, `FormUxAdvisorModal`, `AppCopilotDock`, `refineAppAction` |
| **5. Bảo mật, Phân quyền & Giám sát** | • **Xác thực & RBAC 2 tầng:** NextAuth v5 (JWT Cookie), Platform (`SUPER_ADMIN`, `USER`) và App (`OWNER`, `ADMIN`, `EDITOR`, `VIEWER`) kèm thanh xem trước quyền.<br>• **Audit Log & Webhook:** Ghi nhận lịch sử thay đổi dữ liệu và kích hoạt webhook sự kiện.<br>• **Super Admin Portal:** 4 trang quản trị toàn sàn gồm Tổng quan, Người dùng, Ứng dụng (**AppSpec Inspector** xem JSON) và Giám sát Usage (`__system_audit`, lượt gọi Gemini AI). | `rbac.ts`, `rateLimiter.ts`, `AppMembersModal`, `WorkspaceRoleBar`, `AuditLogDrawer`, `triggerWebhook.ts`, `/admin`, `/admin/users`, `/admin/apps`, `/admin/usage` |

---
---

## PHẦN A: KỊCH BẢN BÁO CÁO ĐI THẲNG VÀO VẤN ĐỀ & DEMO LIVE (10 PHÚT)

> **Định hướng báo cáo:** **Đi thẳng vào vấn đề — Demo sớm — Review trọn vẹn các tính năng nổi bật thực tế của dự án.**  
> Không mở đầu vòng vo bằng lý thuyết dài dòng: chỉ dùng **45 giây** chốt bài toán & kiến trúc cốt lõi, dành **~7.5 phút** để **Live Demo** toàn bộ hệ thống từ lúc tạo app đến lúc quản trị SaaS, và **~1.75 phút** cuối để chốt kết quả kiểm chứng & hướng phát triển.

### 1. Bảng phân bổ thời gian (Timeboxing 600 giây)

| Mốc thời gian | Thời lượng | Nội dung chính | Hình thức |
| :--- | :---: | :--- | :--- |
| **00:00 – 00:45** | 45 giây | Chào Hội đồng, chốt bài toán & kiến trúc **Schema-driven + JSONB** | Slide 1–4 (lướt nhanh) |
| **00:45 – 02:15** | 1.5 phút | **Demo 1 — Khởi tạo App:** AI BA Co-pilot (`AiRequirementChatModal`), Quick-reply Chips, 10 Template & Smart Theme | Live Demo |
| **02:15 – 03:45** | 1.5 phút | **Demo 2 — Runtime Engine & Rich Fields:** Mock Data, `DynamicTable`, `DynamicForm` (VietQR, Chữ ký, GPS, Relation), `DynamicKanban` + Workflow, `DynamicDashboard` | Live Demo |
| **03:45 – 04:45** | 1.0 phút | **Demo 3 — Thu thập & Trao đổi dữ liệu:** Public Form (`/share`), QR Code, Embed (`/embed`), `PublicFormGuard`, Import Excel/CSV & Export | Live Demo |
| **04:45 – 06:30** | 1.75 phút | **Demo 4 — AI Copilot vận hành & Bảo toàn dữ liệu:** `DataQualityCenter`, `AiNarrativePanel`, `SchemaAdvisorDrawer`, `FormUxAdvisorModal`, AI Refine giữ nguyên `fieldName` | Live Demo |
| **06:30 – 08:15** | 1.75 phút | **Demo 5 — Bảo mật RBAC, Audit Log & Super Admin Portal (`/admin`):** 4 vai trò app, `WorkspaceRoleBar`, `AuditLogDrawer`, `/admin/apps` (AppSpec Inspector), `/admin/usage` | Live Demo |
| **08:15 – 10:00** | 1.75 phút | Kết quả kiểm chứng, Hạn chế, Hướng phát triển & Q&A | Slide 12–14 |

---

### 2. Kịch bản thao tác & Lời thoại trực tiếp (Không vòng vo)

#### ⏱️ 00:00 – 00:45 | Mở bài trực diện (Slide 1–4)
- **Thao tác:** Chiếu nhanh Slide 1 → Slide 2 → Slide 3 → Slide 4 (mỗi slide ~10 giây), sau đó Alt+Tab sang trình duyệt ngay.
- **Lời thoại:**
  > *"Kính thưa Quý thầy cô, em xin trình bày đồ án **GenLCDP** — nền tảng Low-Code tạo sinh ứng dụng quản trị doanh nghiệp. Thay vì để AI sinh code `.tsx/.sql` dễ lỗi cú pháp và làm mất dữ liệu khi sửa đổi, GenLCDP áp dụng kiến trúc **Schema-driven**: AI chỉ sinh cấu hình JSON được kiểm chứng bằng **Zod (`AppSpecSchema`)**, **Runtime Engine** dựng giao diện tức thì trên nền tảng **PostgreSQL JSONB** và **RBAC 2 tầng**. Sau đây em xin đi thẳng vào phần demo trực tiếp toàn bộ các tính năng nổi bật của hệ thống."*

---

#### ⏱️ 00:45 – 02:15 | Demo 1: Khởi tạo App thông minh với AI BA Co-pilot
- **Màn hình chuẩn bị sẵn:** Tab 1 đã mở `/login` (hoặc đã đăng nhập sẵn tài khoản `USER` để tiết kiệm 10 giây).
- **Thao tác màn hình:**
  1. Tại trang chủ `/`, nhập prompt ngắn: `"Quản lý đơn hàng và giao nhận"` (hoặc `"Quản lý tuyển dụng"`).
  2. Bấm **"Tư vấn & Làm rõ cùng AI"** để mở `AiRequirementChatModal`.
  3. Chọn nhanh 1–2 **Quick-reply Chips** AI gợi ý $\rightarrow$ xem **Thẻ Tóm tắt Thiết kế** $\rightarrow$ bấm khởi tạo app.
  4. Lướt nhanh khu vực **10 Template ngành nghề** (`APP_TEMPLATES`: Thương mại điện tử, Bệnh viện, Trường học, Dự án, Bất động sản, Nhà hàng, Chuỗi cung ứng, Tuyển dụng, SaaS thuê bao, Sự kiện) để Hội đồng thấy hệ thống hỗ trợ cả khởi tạo 1-click.
- **Lời thoại:**
  > *"Nếu người dùng nhập prompt quá ngắn, AI thường đoán sai nghiệp vụ. Vì vậy em tích hợp **AI Business Analyst Co-pilot**: AI hỏi nhanh 2–3 câu làm rõ quy trình, trạng thái và trường dữ liệu kèm nút chọn nhanh, sau đó tự phối màu Smart Theme và sinh AppSpec JSON hợp lệ để dựng ứng dụng ngay mà không cần build lại code."*

---

#### ⏱️ 02:15 – 03:45 | Demo 2: Runtime Engine 3 góc nhìn, Rich Fields & Workflow
- **Thao tác màn hình:**
  1. Trong `/app/[appId]`, bấm **"Sinh dữ liệu mẫu"** (`generateMockDataAction`) để nạp ngay dữ liệu thực tế.
  2. Trên **`DynamicTable`**: thử gõ tìm kiếm, sắp xếp cột, chuyển trang.
  3. Bấm **"Thêm mới"** mở **`DynamicForm`**: chỉ nhanh validation động (Zod Runtime) và các **Rich Fields** (`CurrencyInput`, `SignaturePadField` ký tay, `VietQRInput` tạo mã chuyển khoản, `LocationPicker` bản đồ Leaflet, `RelationSelect` liên kết giữa các entity, hoặc Conditional Field). *(Nếu app vừa tạo chưa có đủ Rich Fields, chuyển sang tab đã mở sẵn 1 app Template có sẵn các trường này).*
  4. Chuyển tab **`DynamicKanban`**: kéo-thả 1 thẻ sang cột trạng thái mới $\rightarrow$ chỉ ra trạng thái lưu xuống PostgreSQL JSONB; mở nhanh **`WorkflowConfigModal`** để thấy luật chuyển trạng thái (`validateTransition`).
  5. Chuyển tab **`DynamicDashboard`**: chỉ ra thẻ KPI và biểu đồ Recharts tự động tính từ dữ liệu JSONB.
- **Lời thoại:**
  > *"Cùng một tập bản ghi JSONB trong `AppDataRecord`, Runtime Engine dựng đồng thời 3 góc nhìn: **Bảng** để tra cứu, **Kanban** để kéo-thả quy trình có kiểm soát transition theo `WorkflowSchema`, và **Dashboard** tổng hợp KPI + biểu đồ Recharts. Biểu mẫu hỗ trợ đầy đủ validation động và 11 loại trường đặc thù như VietQR, chữ ký điện tử, tọa độ GPS và liên kết bảng."*

---

#### ⏱️ 03:45 – 04:45 | Demo 3: Public Form, QR Code, Embed & Import/Export
- **Thao tác màn hình:**
  1. Bấm nút chia sẻ (`PublicShareButton` / `ShareModal`): chỉ ra **Link `/share/[appId]`**, **QR Code** và mã nhúng **Iframe `/embed/[appId]`**.
  2. Mở `/share/[appId]` ở cửa sổ ẩn danh (chứng minh **không cần đăng nhập**), gửi nhanh 1 bản ghi $\rightarrow$ quay lại bảng quản trị F5 để thấy dữ liệu mới đổ về ngay.
  3. Mở nhanh **`ImportDataWizard`** (chỉ ra cơ chế nạp Excel/CSV có kiểm tra Zod từng dòng) và **`SavedViewsBar`** (lưu bộ lọc/view cá nhân & Export CSV/JSON).
- **Lời thoại:**
  > *"Để thu thập dữ liệu từ khách hàng hoặc ứng viên bên ngoài, chủ app chỉ cần gửi link `/share` hoặc mã QR. Form công khai chỉ hiển thị các trường đánh dấu `isPublic` và được bảo vệ bởi `PublicFormGuard` (chống bot Honeypot, Rate Limit, kiểm tra hết hạn/trùng lặp). Nội bộ có thể lưu góc nhìn làm việc qua `SavedViewsBar` và import/export Excel, CSV trực tiếp."*

---

#### ⏱️ 04:45 – 06:30 | Demo 4: AI Copilot vận hành & Bảo toàn dữ liệu khi nâng cấp
- **Thao tác màn hình:**
  1. Mở **`DataQualityCenter`**: chỉ ra điểm chất lượng dữ liệu (%) và danh sách cảnh báo (thiếu trường bắt buộc, sai định dạng, trùng lặp) do `checkDataQuality` phân tích thuần.
  2. Mở **`AiNarrativePanel`**: bấm tạo nhận định để xem AI tóm tắt xu hướng bằng tiếng Việt.
  3. Mở **`SchemaAdvisorDrawer`** / **`FormUxAdvisorModal`**: chỉ ra AI đề xuất tối ưu cấu trúc schema và UX biểu mẫu.
  4. Thực hiện **AI Refine** (qua `AppCopilotDock` hoặc nút Nâng cấp): gõ `"Thêm trường Ghi chú đánh giá dạng text"` $\rightarrow$ áp dụng $\rightarrow$ quay lại `DynamicTable` chỉ rõ **toàn bộ dữ liệu cũ vẫn hiển thị nguyên vẹn 100%**.
- **Lời thoại:**
  > *"Về phân tích dữ liệu, em không dùng Text-to-SQL để tránh lỗi cú pháp và rò rỉ dữ liệu; Server chỉ tính trước các chỉ số aggregate rồi nhờ AI diễn giải qua `AiNarrativePanel`. Quan trọng nhất là khi nâng cấp app bằng **AI Refine**, hệ thống bắt buộc giữ nguyên `fieldName` và `entityName` cũ, nên 100% bản ghi JSONB trước đó được bảo toàn tuyệt đối."*

---

#### ⏱️ 06:30 – 08:15 | Demo 5: Bảo mật RBAC, Audit Log & Super Admin Portal (`/admin`)
- **Thao tác màn hình:**
  1. Mở **`AppMembersModal`**: giới thiệu 4 vai trò cấp app (`OWNER`, `ADMIN`, `EDITOR`, `VIEWER`) và **`WorkspaceRoleBar`** cho phép xem trước giao diện theo từng vai trò.
  2. Mở **`AuditLogDrawer`**: xem lịch sử ai đã tạo/sửa/xóa bản ghi nào.
  3. Chuyển sang tab đã đăng nhập tài khoản **`SUPER_ADMIN`**, truy cập **`/admin`** và lướt nhanh 4 trang:
     - `/admin`: Tổng quan toàn sàn.
     - `/admin/users`: Quản lý người dùng và phân quyền hệ thống.
     - `/admin/apps`: Mở **AppSpec Inspector** xem trực tiếp cấu trúc JSON của một ứng dụng đang chạy.
     - `/admin/usage`: Theo dõi biểu đồ tần suất thao tác từ `__system_audit` và mức tiêu thụ Gemini AI.
- **Lời thoại:**
  > *"Ở góc độ vận hành SaaS thực tế, phân quyền được kiểm tra ở cả UI lẫn Server Actions (`rbac.ts`). Quản trị viên nền tảng có cổng `/admin` riêng để kiểm tra JSON `AppSpec` của từng app, theo dõi nhật ký kiểm toán và giám sát tài nguyên AI toàn hệ thống."*

---

#### ⏱️ 08:15 – 10:00 | Kết quả, Hạn chế & Hướng phát triển (Slide 12–14)
- **Thao tác:** Alt+Tab về Slide 12 → Slide 13 → Slide 14.
- **Lời thoại:**
  > *"Tổng kết lại, GenLCDP đã hoàn thiện đầy đủ luồng Schema-driven từ tạo app bằng AI, vận hành đa góc nhìn, kiểm soát chất lượng dữ liệu đến quản trị SaaS và bảo toàn dữ liệu khi nâng cấp. Toàn bộ mã nguồn đạt 0 lỗi TypeScript và build production thành công. Trong thời gian tới, hệ thống có thể mở rộng thêm Custom Sandbox Widget, Safe Formula Engine và Outbound Webhook nâng cao. Em xin cảm ơn Quý thầy cô và rất mong nhận được câu hỏi phản biện từ Hội đồng."*

---

### 3. Phương án dự phòng (Backup Plan) khi Demo Live
1. **Nếu mạng hội trường chậm hoặc API Gemini bị rate-limit:** Chuẩn bị sẵn 2 tab trình duyệt đã tạo xong App + đã có Mock Data (1 app từ AI, 1 app từ Template có đủ Rich Fields) để trình diễn mượt phần Runtime, Public Form, Data Quality và `/admin` mà không bị kẹt ở bước chờ AI.
2. **Video dự phòng:** Quay sẵn 1 video màn hình full HD (~3 phút) thao tác các bước AI BA Co-pilot & AI Refine lưu offline trên máy phòng trường hợp mất internet hoàn toàn.

---
---

## PHẦN B: NỘI DUNG CHI TIẾT BỘ SLIDE THUYẾT TRÌNH (14 SLIDES)

> **Độ dài:** **14 slides** (nằm gọn trong khung **12–15 trang**).  
> **Nguyên tắc nội dung:** Bám sát 100% kiến trúc và các module thực tế trong mã nguồn GenLCDP; ngắn gọn, súc tích để không lặp lại nguyên văn lời nói khi demo.

---

### Slide 1: Trang bìa
- **Mục đích:** Định danh đề tài và người thực hiện (5–10 giây).
- **Nội dung trên Slide:**
  - **Tên đề tài:** *Xây dựng nền tảng Low-Code tạo sinh ứng dụng quản trị doanh nghiệp theo kiến trúc Schema-driven (GenLCDP)*
  - **Sinh viên thực hiện:** [Họ tên – MSSV]
  - **Giảng viên hướng dẫn:** [Học hàm/Học vị – Họ tên GVHD]
  - **Thời gian:** [Tháng/Năm bảo vệ]
  - **Badge công nghệ:** Next.js 15 • React 19 • Prisma • PostgreSQL JSONB • Gemini AI
- **Hình ảnh/Bố cục:** Nền sáng tối giản, logo/tên đề tài nổi bật ở giữa, thanh accent xanh dương `#2563EB` bên trái.

---

### Slide 2: Bài toán thực tế & Hạn chế các hướng tiếp cận
- **Mục đích:** Nêu thẳng lý do tồn tại của GenLCDP (15 giây).
- **Nội dung trên Slide:**
  - **Bảng so sánh 3 hướng tiếp cận:**

| Tiêu chí | Excel / Google Sheets | AI Code-gen (`.tsx` / `.sql`) | **GenLCDP (Schema-driven)** |
| :--- | :--- | :--- | :--- |
| **Tốc độ khởi tạo** | Nhanh nhưng rời rạc | Nhanh nhưng dễ lỗi cú pháp | **Tức thì qua JSON `AppSpec`** |
| **Phân quyền & Audit** | Hạn chế, dễ lộ dữ liệu | Phải tự code lại từng app | **Có sẵn RBAC 2 tầng & Audit Log** |
| **Nâng cấp cấu trúc** | Sửa tay dễ hỏng công thức | Sửa code dễ lệch DB/mất dữ liệu | **Bảo toàn 100% dữ liệu JSONB cũ** |

- **Ghi chú trình bày:** Nhấn mạnh câu chốt: *"AI không sinh code, AI chỉ sinh cấu hình JSON chuẩn hóa."*

---

### Slide 3: Giải pháp cốt lõi & Pipeline Schema-driven
- **Mục đích:** Giải thích cơ chế hoạt động trong 15 giây trước khi mở trình duyệt.
- **Nội dung trên Slide:**
  - **3 trụ cột giải pháp:**
    1. **Schema-driven Metadata:** AI sinh JSON được kiểm tra chặt bằng `AppSpecSchema` (Zod).
    2. **Zero-deployment Runtime:** Engine đọc metadata để dựng Form, Table, Kanban, Dashboard ngay lập tức.
    3. **Data Preservation:** Nâng cấp app giữ nguyên `fieldName` & `entityName`, không làm mất bản ghi cũ.
- **Hình ảnh đề xuất:** Chèn sơ đồ [chuong2_pipeline_schema_driven.png](file:///d:/DATN/gen-lowcode-app/docs/drafts/chuong2_pipeline_schema_driven.png).

---

### Slide 4: Kiến trúc hệ thống & Mô hình CSDL cố định JSONB
- **Mục đích:** Khẳng định độ chắc chắn về kỹ thuật và dữ liệu (15 giây).
- **Nội dung trên Slide:**
  - **Kiến trúc 4 tầng:** Dynamic Client Engine $\rightarrow$ Next.js Server Actions $\rightarrow$ Auth & RBAC (`rbac.ts`) $\rightarrow$ PostgreSQL JSONB.
  - **CSDL cố định 4 model Prisma (`prisma/schema.prisma`):**
    - `User` & `AppMember`: Quản lý danh tính và phân quyền theo ứng dụng.
    - `AppDefinition`: Lưu toàn bộ metadata thiết kế trong cột `spec` (`Json`).
    - `AppDataRecord`: Lưu toàn bộ dữ liệu nghiệp vụ trong cột `data` (`JsonB`) kèm **GIN Index** (`idx_records_data_gin`) và index `(appId, entityName, createdAt)`.
- **Hình ảnh đề xuất:** Đặt cạnh nhau 2 ảnh: [chuong1_so_do_kien_truc.png](file:///d:/DATN/gen-lowcode-app/docs/drafts/chuong1_so_do_kien_truc.png) và [chuong2_mo_hinh_luu_tru_jsonb.png](file:///d:/DATN/gen-lowcode-app/docs/drafts/chuong2_mo_hinh_luu_tru_jsonb.png).

---

### Slide 5: Công nghệ sử dụng (Tech Stack)
- **Mục đích:** Cho Hội đồng thấy bức tranh công nghệ hiện đại và đồng bộ Type-safety (có thể lướt nhanh hoặc để tham chiếu Q&A).
- **Nội dung trên Slide (chia 4 khối):**
  - **Core Framework:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui.
  - **Dynamic Runtime UI:** React Hook Form, Zod v4 (`buildRuntimeZod`), TanStack Table v8, Recharts, `@hello-pangea/dnd`, Leaflet, `qrcode.react`.
  - **Backend & Data:** Prisma ORM 6, PostgreSQL (JSONB + GIN Index), `xlsx` (Import/Export).
  - **AI & Security:** Vercel AI SDK (`ai`, `@ai-sdk/google` Gemini), NextAuth v5 (JWT), `bcryptjs`.

---

### Slide 6: Tính năng nổi bật 1 — Khởi tạo thông minh (AI BA Co-pilot & Templates)
- **Mục đích:** Hệ thống hóa các tính năng khởi tạo vừa/sắp demo.
- **Nội dung trên Slide:**
  - **AI Business Analyst Co-pilot (`AiRequirementChatModal`):** Hỏi làm rõ nghiệp vụ qua 2–3 lượt, hỗ trợ **Quick-reply Chips** và **Thẻ Tóm tắt Thiết kế** trước khi sinh app.
  - **10 Template ngành nghề (`APP_TEMPLATES`):** Thương mại điện tử, Bệnh viện, Trường học, Dự án, Bất động sản, Nhà hàng, Chuỗi cung ứng, Tuyển dụng, SaaS thuê bao, Sự kiện.
  - **Smart Theme & Mock Data:** Tự động chọn bảng màu theo ngữ cảnh và sinh dữ liệu mẫu thực tế (`generateMockDataAction`).
- **Hình ảnh đề xuất:** Ảnh chụp màn hình `AiRequirementChatModal` + lưới Template trên trang chủ `/`.

---

### Slide 7: Tính năng nổi bật 2 — Runtime Engine 3 góc nhìn & Rich Fields
- **Mục đích:** Làm nổi bật năng lực render UI động từ JSON.
- **Nội dung trên Slide:**
  - **3 góc nhìn đồng bộ trên 1 tập dữ liệu:**
    - `DynamicTable`: Tìm kiếm, sắp xếp, phân trang, thao tác CRUD.
    - `DynamicKanban`: Kéo-thả cập nhật trạng thái trực tiếp.
    - `DynamicDashboard`: Tự động tính KPI và vẽ biểu đồ Recharts.
  - **11 Rich Field Components (`components/dynamic/fields/`):** `CurrencyInput`, `VietQRInput`, `SignaturePadField`, `LocationPicker` (GPS), `RelationSelect` (liên kết entity), `FileUpload`, `MultiSelect`, `PhoneInput`, `AddressInput`, `Rating`, `TextareaField` + Conditional Form.
- **Hình ảnh đề xuất:** Ghép 3 ảnh nhỏ (Table / Kanban / Dashboard) hoặc dùng wireframe trong `docs/diagrams/wireframes/`.

---

### Slide 8: Tính năng nổi bật 3 — Public Form, Import/Export & Workflow
- **Mục đích:** Nhấn mạnh tính thực chiến cho doanh nghiệp.
- **Nội dung trên Slide:**
  - **Thu thập dữ liệu công khai (`ShareModal`):**
    - Link `/share/[appId]`, **QR Code**, mã nhúng **Iframe `/embed/[appId]`**.
    - Chỉ hiển thị trường `isPublic`; bảo vệ bởi `PublicFormGuard` (Honeypot chống bot, Rate Limiter, hạn nộp, chống trùng lặp).
  - **Trao đổi & Tùy biến dữ liệu:**
    - `ImportDataWizard`: Nạp Excel/CSV có kiểm tra Zod từng dòng.
    - `SavedViewsBar`: Lưu góc nhìn cá nhân & Export CSV/JSON.
  - **Workflow Transition (`WorkflowConfigModal`):** Kiểm soát luồng chuyển trạng thái hợp lệ qua `validateTransition`.

---

### Slide 9: Tính năng nổi bật 4 — AI Copilot vận hành & Bảo toàn dữ liệu
- **Mục đích:** Nêu rõ điểm khác biệt kỹ thuật của AI trong GenLCDP.
- **Nội dung trên Slide:**
  - **AI Narrative Insights (`AiNarrativePanel`):** Không dùng Text-to-SQL; Server tính sẵn aggregate rồi mới nhờ AI diễn giải $\rightarrow$ an toàn dữ liệu và không lỗi SQL.
  - **Data Quality Center (`DataQualityCenter`):** Chấm điểm hoàn thiện và phát hiện thiếu trường, sai định dạng, trùng lặp.
  - **Schema Advisor & Form UX Advisor:** Đề xuất cải tiến cấu trúc dữ liệu và tối ưu biểu mẫu.
  - **AI Refine (`refineAppAction`):** Giữ nguyên 100% `fieldName` & `entityName` cũ $\rightarrow$ **không mất dữ liệu JSONB khi nâng cấp app**.

---

### Slide 10: Tính năng nổi bật 5 — Phân quyền RBAC, Audit Log & Super Admin Portal
- **Mục đích:** Chứng minh hệ thống sẵn sàng vận hành mô hình SaaS đa người dùng.
- **Nội dung trên Slide:**
  - **RBAC 2 tầng (`server/security/rbac.ts`):**
    - Tầng nền tảng (`PlatformRole`): `SUPER_ADMIN`, `USER`.
    - Tầng ứng dụng (`AppRole`): `OWNER` > `ADMIN` > `EDITOR` > `VIEWER` + `WorkspaceRoleBar` xem trước quyền.
  - **Audit Log (`AuditLogDrawer`):** Ghi nhận vết thao tác tạo/sửa/xóa bản ghi.
  - **Super Admin Portal (`/admin`):**
    - `/admin` (Tổng quan), `/admin/users` (Người dùng), `/admin/apps` (**AppSpec Inspector** xem JSON), `/admin/usage` (Giám sát tần suất & Gemini AI).

---

### Slide 11: Kịch bản Demo Trực tiếp (Live Demo Roadmap)
- **Mục đích:** Làm slide chuyển tiếp (hoặc bảng tóm tắt để Hội đồng theo dõi mạch demo 5 bước).
- **Nội dung trên Slide:**
  - **Bước 1:** Tạo App qua AI BA Co-pilot + 10 Template.
  - **Bước 2:** Sinh Mock Data $\rightarrow$ Table / Form Rich Fields / Kanban / Dashboard.
  - **Bước 3:** Chia sẻ Public Form (`/share`) + QR Code & Import/Export.
  - **Bước 4:** Data Quality + AI Insights + AI Refine bảo toàn dữ liệu cũ.
  - **Bước 5:** RBAC (`OWNER`–`VIEWER`) + Super Admin Portal (`/admin`).
- **Hình ảnh/Bố cục:** 5 thẻ ngang đánh số `01` $\rightarrow$ `05` gọn gàng, sạch sẽ.

---

### Slide 12: Kết quả đạt được & Kiểm chứng kỹ thuật
- **Mục đích:** Tổng hợp bằng chứng hoàn thiện đồ án ở phút 08:15.
- **Nội dung trên Slide:**
  - **Hoàn thiện trọn vẹn 11 route chính** (`/`, `/login`, `/register`, `/profile`, `/app/[appId]`, `/share/[appId]`, `/embed/[appId]`, `/admin`, `/admin/users`, `/admin/apps`, `/admin/usage`).
  - **Kiểm chứng chất lượng mã nguồn:**
    - `pnpm tsc --noEmit`: **0 lỗi TypeScript** (strict type-safety từ `AppSpecSchema` tới UI).
    - `pnpm lint` & `pnpm build`: Build production thành công.
  - **Đáp ứng đầy đủ 5 nguyên tắc kiến trúc (`RULES.md`):** Schema-driven, 2 bảng nghiệp vụ cố định, bảo toàn dữ liệu khi refine, giao diện tiếng Việt tự nhiên.
- **Hình ảnh đề xuất:** Ảnh chụp màn hình `DynamicDashboard` hoặc `/admin/usage` sắc nét.

---

### Slide 13: Hạn chế hiện tại & Hướng phát triển
- **Mục đích:** Thể hiện tư duy phản biện khách quan và lộ trình mở rộng.
- **Nội dung trên Slide (chia 2 cột):**
  - **Hạn chế hiện tại:**
    - Chưa hỗ trợ người dùng viết công thức tính toán hoặc script tùy biến tự do trực tiếp trên UI.
    - Truy vấn tổng hợp phức tạp trên tập JSONB rất lớn cần bổ sung cơ chế phân trang/lọc server-side sâu hơn.
  - **Hướng phát triển:**
    - **Safe Formula Engine:** Công thức tính toán động an toàn (không `eval`).
    - **Custom Sandbox Widget:** Nhúng widget mở rộng cô lập.
    - **Outbound Webhook nâng cao:** Kết nối tự động hóa tới các dịch vụ bên ngoài khi có sự kiện dữ liệu.

---

### Slide 14: Cảm ơn & Hỏi đáp (Q&A)
- **Mục đích:** Kết thúc chuyên nghiệp, giữ thông tin liên hệ trên màn hình trong lúc trả lời câu hỏi Hội đồng.
- **Nội dung trên Slide:**
  - *"Trân trọng cảm ơn Quý thầy cô trong Hội đồng đã lắng nghe!"*
  - *"Rất mong nhận được những ý kiến đóng góp và câu hỏi phản biện từ Quý thầy cô."*
  - Thông tin sinh viên / Email / Link mã nguồn dự án.

---
---

## PHẦN C: CÁCH THIẾT KẾ SLIDE CHUYÊN NGHIỆP & ĐỒNG BỘ VỚI GenLCDP

### 1. Bảng màu & Typography chuẩn chiếu hội trường
- **Hệ màu đồng bộ với giao diện GenLCDP (Light Mode sắc nét trên máy chiếu):**
  - **Nền slide:** Trắng ngà / Xám rất nhạt `#F8FAFC` (tránh nền đen vì phòng hội đồng thường bật đèn sáng, chữ tối trên nền sáng dễ đọc hơn hẳn).
  - **Chữ tiêu đề & nội dung chính:** `#0F172A` (Slate 900).
  - **Chữ phụ / chú thích:** `#475569` (Slate 600).
  - **Màu nhấn chính (Primary):** `#2563EB` (Blue 600) — dùng cho số thứ tự, khung nổi bật, tiêu đề cột.
  - **Màu nhấn phụ (AI / Accent):** `#7C3AED` (Violet 600) — dùng cho các badge liên quan đến AI Co-pilot.
  - **Màu nhấn trạng thái tốt (Success):** `#059669` (Emerald 600) — dùng cho các ý "Bảo toàn 100% dữ liệu", "0 lỗi TypeScript".
- **Kích thước chữ (Font sans-serif hiện đại: `Inter`, `Segoe UI` hoặc `Plus Jakarta Sans`):**
  - Tiêu đề Slide: **28pt – 34pt (Bold)**.
  - Tiêu đề khối/thẻ: **18pt – 20pt (SemiBold)**.
  - Nội dung bullet: **16pt – 18pt (Regular)** — tuyệt đối không dùng chữ dưới `14pt`.

---

### 2. Công thức bố cục (Layout) cho 14 Slide
Không để mọi slide trông giống nhau; xoay vòng 4 mẫu bố cục sau:
1. **Slide Kiến trúc / Pipeline (Slide 3, 4):** Chia **60% hình sơ đồ bên phải – 40% từ khóa cốt lõi bên trái**.
2. **Slide Tính năng nổi bật (Slide 6, 7, 8, 9, 10):** Chia **50% ảnh chụp màn hình thật (hoặc wireframe) – 50% tối đa 3–4 bullet ngắn** (mỗi bullet $\le 12$ từ, in đậm tên tính năng/component ở đầu dòng).
3. **Slide Bảng so sánh / Tech Stack (Slide 2, 5):** Dùng **bảng 3–4 cột** hoặc **lưới 4 thẻ (2×2)** có bo góc `12px` và viền mảnh `#E2E8F0`.
4. **Slide Lộ trình Demo (Slide 11):** Dùng **5 thẻ ngang** đánh số `01` $\rightarrow$ `05` giúp Hội đồng nắm ngay cấu trúc buổi demo.

---

### 3. Kho tài nguyên hình ảnh có sẵn trong dự án (Dùng ngay)
Bạn không cần vẽ lại sơ đồ từ đầu, hãy lấy trực tiếp các file đã dựng sẵn trong repo:
- **Sơ đồ Pipeline & Kiến trúc & JSONB:**
  - `docs/drafts/chuong2_pipeline_schema_driven.png` (dùng cho Slide 3)
  - `docs/drafts/chuong1_so_do_kien_truc.png` (dùng cho Slide 4)
  - `docs/drafts/chuong2_mo_hinh_luu_tru_jsonb.png` (dùng cho Slide 4)
- **Sơ đồ Use Case (nếu cần bổ sung cho Q&A):**
  - `docs/diagrams/use_cases/out/usecase_tong_quan.png`
  - `docs/diagrams/use_cases/out/usecase_thiet_ke_ai.png`
  - `docs/diagrams/use_cases/out/usecase_quan_tri_du_lieu.png`
  - `docs/diagrams/use_cases/out/usecase_phan_tich_giam_sat.png`
  - `docs/diagrams/use_cases/out/usecase_nguoi_dung_cong_cong.png`
- **Wireframes minh họa (hoặc thay bằng ảnh chụp màn hình thật chạy `pnpm start`):**
  - `docs/diagrams/wireframes/wireframe_dynamic_table.png`
  - `docs/diagrams/wireframes/wireframe_dynamic_form.png`
  - `docs/diagrams/wireframes/wireframe_dynamic_kanban.png`
  - `docs/diagrams/wireframes/wireframe_dynamic_dashboard.png`
  - `docs/diagrams/wireframes/wireframe_share_modal.png`

> **Mẹo tăng độ thuyết phục:** Với các slide tính năng (Slide 6–10), ưu tiên **chụp ảnh màn hình thật của ứng dụng đang chạy** (phóng to trình duyệt 110%, cắt gọn thanh bookmark) thay vì dùng wireframe, để Hội đồng thấy sản phẩm hoàn chỉnh ngay trên slide.

---

### 4. Công cụ & Quy trình làm slide nhanh (30–45 phút)
- **Cách 1 — Nhanh nhất (Gamma.app $\rightarrow$ PowerPoint):**
  1. Copy toàn bộ dàn ý **14 slide ở Phần B** dán vào **Gamma.app** (chọn chế độ *Preserve this exact text* / *Card-by-card*).
  2. Chọn theme nền sáng, xuất ra file `.pptx`.
  3. Mở bằng PowerPoint / Google Slides để thay thế các ảnh minh họa mặc định bằng **sơ đồ thật trong `docs/drafts/`** và **ảnh chụp UI thật của GenLCDP**.
- **Cách 2 — Chuẩn xác tuyệt đối (Figma / PowerPoint / Google Slides):**
  - Tạo 1 Slide Master với header cố định (tên phần ở góc trên trái, số trang `X / 14` ở góc dưới phải), rồi nhân bản theo 4 mẫu bố cục ở Mục 2.

---

### 5. Checklist 15 phút trước khi lên bảo vệ
- [ ] Chạy bản production local: `pnpm build && pnpm start` (mượt và nhanh hơn `pnpm dev` đáng kể).
- [ ] Kiểm tra kết nối internet, biến môi trường `GOOGLE_GENERATIVE_AI_API_KEY` và database PostgreSQL.
- [ ] Chuẩn bị sẵn **3 tab trình duyệt**:
  - Tab 1: Tài khoản `USER` đang ở trang chủ `/` (để demo AI BA Co-pilot & 10 Templates).
  - Tab 2: 1 ứng dụng Template đã nạp sẵn Mock Data & có đủ Rich Fields (VietQR, Signature, GPS).
  - Tab 3 (hoặc cửa sổ khác): Tài khoản `SUPER_ADMIN` đang mở sẵn `/admin`.
- [ ] Phóng to trình duyệt lên `110% – 125%` (`Ctrl + +`) để Hội đồng ngồi xa đọc rõ bảng và biểu đồ.
- [ ] Bật **Do Not Disturb** (tắt thông báo Windows/Zalo/Messenger) trước khi cắm máy chiếu.
