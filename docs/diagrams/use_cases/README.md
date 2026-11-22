# TÀI LIỆU BIỂU ĐỒ CA SỬ DỤNG (USE CASE DIAGRAMS)
## HỆ THỐNG NỀN TẢNG LOW-CODE TẠO SINH (GenLCDP)
> **Phục vụ:** Thuyết minh Báo cáo Đồ án Tốt nghiệp (ĐATN)  
> **Định dạng cấu hình:** Phông chữ **Times New Roman**, cỡ chữ **12pt** (chuẩn văn bản học thuật).  
> **Công cụ hiển thị:** PlantUML Extension trên Visual Studio Code.

---

## 1. CẤU TRÚC THƯ MỤC CÁC FILE BIỂU ĐỒ

Toàn bộ mã nguồn PlantUML (`.puml`) được lưu trữ độc lập tại thư mục `docs/diagrams/use_cases/`:

| Tên File | Phân hệ / Phạm vi biểu đồ | Mục đích trong báo cáo ĐATN |
| :--- | :--- | :--- |
| `usecase_tong_quan.puml` | **Biểu đồ Ca sử dụng Tổng quan Toàn hệ thống** | Cung cấp cái nhìn bao quát về 4 phân hệ lõi, các tác nhân chính và hệ thống phụ trợ. Thường đặt ở phần đầu chương 3 (Phân tích & Thiết kế hệ thống). |
| `usecase_thiet_ke_ai.puml` | **Phân hệ 1: Thiết kế & Khởi tạo Ứng dụng bằng AI** | Đặc tả luồng Citizen Developer tương tác với AI Engine (Gemini) để sinh AppSpec, tinh chỉnh schema, chọn theme, workflow và bảo toàn dữ liệu cũ. |
| `usecase_quan_tri_du_lieu.puml` | **Phân hệ 2: Vận hành & Quản trị Dữ liệu Nghiệp vụ** | Đặc tả các chức năng xem đa chế độ (Table, Kanban, Dashboard), CRUD JSONB, Import CSV/Excel, Export, và phân quyền người dùng (Viewer, Editor, Admin). |
| `usecase_phan_tich_giam_sat.puml` | **Phân hệ 3: Phân tích, Chất lượng Dữ liệu & Giám sát** | Đặc tả Data Quality Center, AI Narrative Insights, Audit Log (nhật ký kiểm toán) và hệ thống Webhook/Logger tập trung. |
| `usecase_nguoi_dung_cong_cong.puml` | **Phân hệ 4: Tương tác Biểu mẫu Công khai & Nhúng** | Đặc tả luồng khách bên ngoài truy cập Public Form, quét QR Code, tương tác qua iframe, cùng các cơ chế bảo mật chống bot, rate limiting và hạn sử dụng. |

---

## 2. DANH MỤC TÁC NHÂN (ACTORS) TRONG HỆ THỐNG

| STT | Tác nhân (Actor) | Loại tác nhân | Mô tả & Trách nhiệm trong hệ thống |
| :---: | :--- | :--- | :--- |
| 1 | **Citizen Developer / Quản trị viên (Admin)** | Tác nhân chính (Primary Actor) | Người dùng nội bộ có quyền cao nhất. Chịu trách nhiệm nhập prompt tạo ứng dụng, tinh chỉnh schema qua AI, cấu hình quy trình nghiệp vụ (Workflow), cấu hình bảo mật public form, xem nhật ký kiểm toán (Audit Trail) và xóa dữ liệu. |
| 2 | **Biên tập viên (Editor)** | Tác nhân chính (Primary Actor) | Nhân viên nghiệp vụ được cấp quyền nhập liệu, cập nhật bản ghi dữ liệu, thay đổi trạng thái quy trình trên Kanban, lưu bộ lọc (Saved Views) và tải tệp đính kèm. |
| 3 | **Người xem (Viewer)** | Tác nhân chính (Primary Actor) | Người dùng nội bộ chỉ có quyền đọc. Tra cứu danh sách bản ghi dạng bảng, xem Dashboard biểu đồ thống kê, theo dõi thông báo và xuất báo cáo dữ liệu (CSV/JSON). |
| 4 | **Người dùng công cộng (Public User)** | Tác nhân chính (Primary Actor) | Khách vãng lai, đối tác bên ngoài tổ chức. Tiếp cận biểu mẫu thu thập dữ liệu qua link chia sẻ, mã QR hoặc website nhúng iframe để điền và gửi dữ liệu phản hồi. |
| 5 | **Dịch vụ AI (Google Gemini via Vercel AI SDK)** | Tác nhân hỗ trợ (Supporting Actor) | Hệ thống trí tuệ nhân tạo bên thứ ba. Nhận prompt để sinh Application Specification (AppSpec) dạng JSON, tinh chỉnh cấu trúc trường, sinh dữ liệu mẫu (mock data), phân tích UX form và tạo câu chuyện dữ liệu (Narrative Insights). |
| 6 | **Hệ thống Bảo vệ biên & Giám sát (Security & Webhook)** | Tác nhân hỗ trợ (Supporting Actor) | Module bảo mật biên (Rate Limiting, Honeypot, Anti-Bot) và các endpoint bên ngoài nhận Webhook thông báo khi có biến động dữ liệu. |

---

## 3. DANH MỤC CA SỬ DỤNG CHI TIẾT (USE CASE SPECIFICATION)

### Phân hệ 1: Thiết kế & Khởi tạo Ứng dụng bằng AI (AI Design Engine)
- **UC1.1 - Khởi tạo ứng dụng từ prompt tự nhiên:** Người dùng nhập yêu cầu bằng tiếng Việt tự nhiên, hệ thống điều phối AI sinh ra `AppSpec` chuẩn JSON và tự động chọn palette màu (`Smart Theming`).
- **UC1.2 - Tinh chỉnh cấu trúc ứng dụng bằng AI (Refine App):** Gửi yêu cầu sửa đổi bổ sung trường/chức năng, AI cập nhật metadata nhưng bắt buộc bảo toàn nguyên vẹn các `fieldName` cũ để không làm mất dữ liệu JSONB.
- **UC1.3 - Khởi tạo từ Template Gallery:** Lựa chọn từ 7 mẫu ứng dụng nghiệp vụ dựng sẵn (CRM, Kho hàng, Nhân sự, Tuyển sinh...) để khởi tạo nhanh.
- **UC1.4 - Sinh kịch bản demo trọn gói (AI Demo Scenario):** Tạo đồng thời Schema, Theme, Mock Data, Dashboard và Kanban chỉ bằng một cú nhấp chuột phục vụ trình diễn.
- **UC1.5 - Tư vấn tối ưu hóa giao diện (AI Form UX Advisor):** AI phân tích bố cục form hiện tại và đề xuất nhóm trường, thứ tự nhập liệu hợp lý.
- **UC1.6 - Tư vấn cải tiến cấu trúc (AI Schema Advisor):** AI gợi ý thêm ràng buộc dữ liệu, định dạng chuẩn và kiểu hiển thị thông minh.
- **UC1.7 - Cấu hình quy trình nghiệp vụ (Workflow Builder):** Khai báo các bước trạng thái (`Mới tạo → Đang xử lý → Hoàn tất`) và điều kiện chuyển trạng thái.
- **UC1.8 - Cấu hình biểu mẫu công khai & bảo mật:** Thiết lập cờ `isPublic` cho từng trường, đặt ngày hết hạn, cấu hình chống gửi trùng lặp.
- **UC1.9 - Quản lý Không gian làm việc (Workspace):** Chuyển đổi giữa các phân vùng dữ liệu độc lập.
- **UC1.10 - Thiết lập đa ngôn ngữ & định dạng (Locale):** Cấu hình ngôn ngữ hiển thị, đơn vị tiền tệ (VND, USD) và định dạng ngày tháng.

### Phân hệ 2: Vận hành & Quản trị Dữ liệu Nghiệp vụ (Data Runtime Engine)
- **UC2.1 - Xem danh sách bản ghi (Dynamic Table):** Hiển thị dữ liệu dạng bảng với khả năng tìm kiếm đa trường, lọc nâng cao, sắp xếp và phân trang tối ưu.
- **UC2.2 - Xem bảng thống kê trực quan (Dynamic Dashboard):** Tự động tính toán các thẻ KPI chỉ số và vẽ biểu đồ Bar Chart / Pie Chart từ dữ liệu JSONB.
- **UC2.3 - Xem & chuyển trạng thái theo thẻ (Kanban Board):** Kéo-thả thẻ qua các cột trạng thái, kiểm tra điều kiện chuyển bước theo quy trình đã định nghĩa.
- **UC2.4 - Thêm mới bản ghi (Create Record):** Mở form động sinh từ `FieldSpec`, thực hiện xác thực tính hợp lệ bằng Zod runtime, hỗ trợ upload tệp và trường lookup liên kết.
- **UC2.5 - Chỉnh sửa bản ghi (Update Record):** Cập nhật nội dung bản ghi dữ liệu hiện có.
- **UC2.6 - Xóa bản ghi (Delete Record):** Xóa bản ghi khỏi cơ sở dữ liệu (chỉ dành cho Admin).
- **UC2.7 - Nhập dữ liệu từ Excel / CSV (Import Data Wizard):** Tải file bảng tính, tự động ánh xạ cột, xác thực hợp lệ từng dòng trước khi nạp hàng loạt.
- **UC2.8 - Xuất dữ liệu ra file (Export CSV / JSON):** Kết xuất dữ liệu trực tiếp từ trình duyệt ra file bảng tính.
- **UC2.9 - Sinh dữ liệu mẫu thử nghiệm (Mock Data):** AI tự động sinh 5–10 bản ghi mẫu thực tế nạp trực tiếp vào cơ sở dữ liệu.
- **UC2.10 - Nhận thông báo biến động dữ liệu:** Biểu tượng chuông thông báo hiển thị các sự kiện cập nhật dữ liệu mới nhất.

### Phân hệ 3: Phân tích, Chất lượng Dữ liệu & Giám sát Hệ thống (Analytics & Audit)
- **UC3.1 - Đánh giá chất lượng dữ liệu (Data Quality Center):** Quét toàn bộ bản ghi JSONB để phát hiện trường bắt buộc bị thiếu, sai định dạng hoặc trùng lặp; hỗ trợ nhấp để sửa ngay.
- **UC3.2 - Phân tích xu hướng dữ liệu bằng AI (Narrative Insights):** Tính toán các chỉ số tổng hợp phía server và gửi cho AI tóm tắt thành nhận xét xu hướng, điểm bất thường bằng tiếng Việt tự nhiên.
- **UC3.3 - Tra cứu nhật ký kiểm toán (Audit Trail):** Xem lịch sử toàn bộ hành động tạo, sửa, xóa bản ghi và thay đổi cấu trúc schema của hệ thống kèm thời gian và vai trò.
- **UC3.4 - Giám sát ngoại lệ & ghi log tập trung:** Ghi nhận lỗi có cấu trúc (`INFO`, `WARN`, `ERROR`) phục vụ việc theo dõi sự cố vận hành.
- **UC3.5 - Cấu hình & kích hoạt Webhook thông báo:** Gửi tín hiệu HTTP POST tự động đến hệ thống thứ ba khi có sự kiện dữ liệu.

### Phân hệ 4: Tương tác Biểu mẫu Công khai & Nhúng (Public Form & Embed)
- **UC4.1 - Tiếp cận biểu mẫu thu thập dữ liệu:** Khách truy cập form qua đường dẫn trực tiếp `/share/[appId]`, quét mã QR hiển thị sẵn hoặc thông qua thẻ iframe nhúng trên trang web khác `/embed/[appId]`.
- **UC4.2 - Điền và gửi thông tin phản hồi (Submit Form):**
  - Kiểm tra form còn trong thời hạn hay đã đóng.
  - Chỉ hiển thị và kiểm thực các trường có cấu hình `isPublic = true`.
  - Tích hợp bẫy Honeypot ẩn và kiểm tra thời gian thao tác tối thiểu (< 800ms) để loại trừ bot tự động.
  - Giới hạn tần suất gửi theo địa chỉ IP (tối đa 5 lượt/phút).
  - Kiểm tra và ngăn chặn gửi dữ liệu trùng lặp.
- **UC4.3 - Nhận phản hồi & xem màn hình cảm ơn:** Hiển thị thông báo hoàn tất và nội dung tri ân tùy biến sau khi gửi thông tin thành công.

---

## 4. HƯỚNG DẪN XEM VÀ XUẤT ẢNH TRONG VS CODE

1. **Mở file biểu đồ:** Nhấp mở bất kỳ file `.puml` nào trong thư mục này.
2. **Xem trước (Preview):** Nhấn tổ hợp phím `Alt + D` (hoặc `Option + D` trên macOS) để mở cửa sổ xem trước thời gian thực.
3. **Xuất ảnh chất lượng cao để chèn vào Word/Báo cáo:**
   - Nhấn `Ctrl + Shift + P` (hoặc `Cmd + Shift + P`).
   - Gõ lệnh: `PlantUML: Export Current Diagram`.
   - Chọn định dạng:
     - **PNG**: Độ phân giải sắc nét, tiện chèn vào tài liệu Microsoft Word.
     - **SVG**: Định dạng đồ họa vector không bị vỡ hạt khi phóng to, thích hợp cho in ấn khổ lớn.
   - Ảnh sau khi xuất sẽ tự động nằm trong thư mục con `out/` cùng cấp với file `.puml`.

