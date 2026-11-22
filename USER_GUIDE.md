# 📘 CẨM NANG HƯỚNG DẪN SỬ DỤNG GENLCDP
> **Nền tảng Tạo sinh Ứng dụng Quản trị Doanh nghiệp (Generative Low-Code Platform)**  
> *Biến mọi ý tưởng quản lý thành phần mềm hoàn chỉnh chỉ bằng một câu mô tả tự nhiên.*

---

## 📌 MỤC LỤC
1. [GenLCDP là gì?](#1-genlcdp-là-gì)
2. [GenLCDP giúp bạn giải quyết vấn đề gì?](#2-genlcdp-giúp-bạn-giải-quyết-vấn-đề-gì)
3. [Tổng quan các tính năng nổi bật](#3-tổng-quan-các-tính-năng-nổi-bật)
4. [Hướng dẫn thao tác từng bước (Từ A đến Z)](#4-hướng-dẫn-thao-tác-từng-bước-từ-a-đến-z)
   - [Bước 1: Khởi tạo ứng dụng](#bước-1-khởi-tạo-ứng-dụng-2-cách)
   - [Bước 2: Nạp dữ liệu mẫu thử nghiệm (Mock Data)](#bước-2-nạp-dữ-liệu-mẫu-thử-nghiệm-mock-data)
   - [Bước 3: Khám phá các chế độ hiển thị (Table, Kanban, Dashboard)](#bước-3-khám-phá-các-chế-độ-hiển-thị)
   - [Bước 4: Thu thập dữ liệu từ bên ngoài (Public Form & QR Code)](#bước-4-thu-thập-dữ-liệu-từ-bên-ngoài-public-form--qr-code)
   - [Bước 5: Nhập / Xuất dữ liệu Excel/CSV](#bước-5-nhập--xuất-dữ-liệu-excelcsv)
   - [Bước 6: Giám sát chất lượng & Phân tích xu hướng bằng AI](#bước-6-giám-sát-chất-lượng--phân-tích-xu-hướng-bằng-ai)
   - [Bước 7: Nâng cấp và chỉnh sửa ứng dụng bằng AI](#bước-7-nâng-cấp-và-chỉnh-sửa-ứng-dụng-bằng-ai)
5. [Cẩm nang viết Prompt "Chuẩn không cần chỉnh"](#5-cẩm-nang-viết-prompt-chuẩn-không-cần-chỉnh)
6. [Câu hỏi thường gặp (FAQ)](#6-câu-hỏi-thường-gặp-faq)

---

## 1. GenLCDP là gì?

**GenLCDP** (*Generative Low-Code Development Platform*) là nền tảng thông minh cho phép bất kỳ ai — dù là nhân viên văn phòng, quản lý kinh doanh, HR, chủ cửa hàng hay người không biết gì về lập trình (**Citizen Developer**) — đều có thể **tự tạo ra một hệ thống phần mềm quản lý nội bộ chuyên nghiệp chỉ trong vòng vài giây**.

Thay vì phải thuê đội ngũ lập trình viên tốn kém hàng tháng trời, bạn chỉ cần **gõ một câu mô tả bằng tiếng Việt** về nhu cầu của mình (hoặc chọn từ các mẫu nghiệp vụ có sẵn), trí tuệ nhân tạo (AI) sẽ tự động thiết kế cơ sở dữ liệu, dựng form nhập liệu, bảng tra cứu, biểu đồ báo cáo và trang chia sẻ thu thập thông tin cho bạn.

---

## 2. GenLCDP giúp bạn giải quyết vấn đề gì?

| Vấn đề thường gặp | Cách GenLCDP giải quyết |
| :--- | :--- |
| **Quản lý bằng Excel/Google Sheets rời rạc:** Dễ nhầm lẫn, khó phân quyền, không có quy trình duyệt, giao diện rối mắt. | Tự động biến file dữ liệu thành **hệ thống phần mềm có giao diện chuẩn**, phân loại trạng thái, kiểm tra dữ liệu bắt buộc và chống nhập sai. |
| **Chi phí phần mềm đắt đỏ:** Thuê làm app riêng tốn hàng chục đến hàng trăm triệu VNĐ và mất nhiều tháng. | **Khởi tạo tức thì (10 giây)**, hoàn toàn miễn phí hoặc chi phí siêu tiết kiệm. |
| **Thu thập dữ liệu thủ công:** Phải nhắn tin qua Zalo, gọi điện rồi nhập lại vào sổ sách. | Cung cấp **Public Form & Mã QR** để khách hàng, ứng viên hoặc nhân viên tự điền; dữ liệu tự động đổ về hệ thống quản trị. |
| **Quy trình thay đổi liên tục:** Mỗi khi cần thêm trường hay đổi quy trình lại phải nhờ IT sửa code. | **Nói với AI để tự cập nhật:** Bạn chỉ cần gõ yêu cầu bổ sung, hệ thống sẽ tự nâng cấp mà **không làm mất dữ liệu cũ**. |

---

## 3. Tổng quan các tính năng nổi bật

```
┌────────────────────────────────────────────────────────────────────────┐
│                        GENLCDP PLATFORM                                │
├────────────────────────────────┬───────────────────────────────────────┤
│ 🚀 KHỞI TẠO SIÊU TỐC           │ 📊 ĐA CHẾ ĐỘ HIỂN THỊ (VIEWS)         │
│ • Prompt-to-App (AI Gemini)    │ • Dynamic Table (Tìm kiếm, Sắp xếp)   │
│ • Thư viện 7 Mẫu Nghiệp vụ     │ • Kanban Board (Kéo-thả trạng thái)   │
│ • Smart Theming (5 bảng màu)   │ • Dashboard (KPIs, Biểu đồ thống kê)  │
├────────────────────────────────┼───────────────────────────────────────┤
│ 📝 NHẬP LIỆU THÔNG MINH        │ 🌐 KẾT NỐI & TÍCH HỢP NGOÀI           │
│ • Trường nâng cao (Tiền, Sao,  │ • Public Form (Link công khai & QR)   │
│   Ngày tháng, File đính kèm)   │ • Nhúng Iframe vào website khác       │
│ • Điều kiện ẩn/hiện linh hoạt  │ • Import/Export Excel & CSV           │
├────────────────────────────────┼───────────────────────────────────────┤
│ 🛡️ QUẢN TRỊ AN TOÀN DOANH NGHIỆP│ 🧠 TRÍ TUỆ NHÂN TẠO TẬP TRUNG         │
│ • Phân quyền vai trò (RBAC)    │ • Data Quality Center (Soát lỗi dữ liệu)│
│ • Đa không gian (Workspace)    │ • AI Narrative Insights (Phân tích)   │
│ • Lịch sử thao tác (Audit Log) │ • AI Schema & UX Advisor (Tối ưu app) │
└────────────────────────────────┴───────────────────────────────────────┘
```

---

## 4. Hướng dẫn thao tác từng bước (Từ A đến Z)

### Bước 1: Khởi tạo ứng dụng (2 cách)

Truy cập vào trang chủ hệ thống, bạn có 2 lựa chọn:

* **Cách 1: Nhập Prompt mô tả ý tưởng (Dùng AI)**
  1. Nhập nhu cầu của bạn vào khung văn bản lớn ở giữa màn hình.  
     *Ví dụ: "Hệ thống quản lý ứng viên tuyển dụng gồm họ tên, vị trí ứng tuyển, số điện thoại, mức lương đề xuất, ngày phỏng vấn, trạng thái (Chờ duyệt, Đạt, Trượt) và file CV".*
  2. Bấm nút **"✨ Khởi tạo ứng dụng với AI"**.
  3. Sau khoảng 3–5 giây, AI sẽ tự động phân tích nghiệp vụ, chọn bảng màu phù hợp và đưa bạn thẳng vào giao diện quản trị của ứng dụng vừa tạo.

* **Cách 2: Chọn từ Thư viện mẫu có sẵn (1 Click - Không tốn token)**
  1. Kéo xuống phần **"Thư viện Mẫu Nghiệp vụ Chuẩn"**.
  2. Chọn một trong 7 mẫu ứng dụng sẵn có: *Quản lý CRM Khách hàng, Tuyển dụng Nhân sự, Quản lý Kho hàng, IT Helpdesk Ticket, Đặt lịch Phòng khám, Khóa học Đào tạo, Quản lý Sự kiện*.
  3. Bấm **"Sử dụng mẫu này"** → Ứng dụng sẽ được khởi tạo ngay tức khắc.

---

### Bước 2: Nạp dữ liệu mẫu thử nghiệm (Mock Data)

Khi vừa tạo app mới, hệ thống chưa có dữ liệu nào. Thay vì phải tự gõ từng bản ghi:
* Nhìn lên thanh công cụ trên cùng, bấm nút **"🎲 Sinh dữ liệu mẫu"**.
* AI sẽ tự động đọc cấu trúc các cột của bạn và sinh ra ngay **5 đến 10 bản ghi mẫu thực tế** (có tên tiếng Việt, số điện thoại, ngày tháng và trạng thái logic). Bạn có thể thử nghiệm tính năng ngay lập tức!

---

### Bước 3: Khám phá các chế độ hiển thị

Hệ thống cung cấp thanh chuyển đổi chế độ xem tiện lợi ở góc trên bên trái:

1. **📋 Chế độ Bảng (Dynamic Table):**
   - Xem toàn bộ danh sách bản ghi dưới dạng bảng tính trực quan.
   - Hỗ trợ **tìm kiếm nhanh**, **sắp xếp theo cột**, và **phân trang**.
   - Bấm nút **"Thêm mới"** để mở biểu mẫu nhập liệu.
   - Bấm vào biểu tượng **Sửa / Xóa** ở từng dòng để cập nhật dữ liệu.
2. **📌 Chế độ Kanban (Kéo - Thả theo trạng thái):**
   - Ứng dụng tự động nhóm các thẻ công việc theo các cột trạng thái (ví dụ: *Mới tạo → Đang xử lý → Đã duyệt → Hoàn thành*).
   - Bạn chỉ cần **kéo một thẻ từ cột này thả sang cột khác**, trạng thái của bản ghi trong cơ sở dữ liệu sẽ tự động được cập nhật tức thì!
3. **📊 Chế độ Thống kê (Dashboard):**
   - Tự động hiển thị các thẻ **KPI tổng quan** (ví dụ: Tổng số bản ghi, doanh thu trung bình, tỉ lệ hoàn thành).
   - Tự động vẽ **Biểu đồ Cột** cho các trường số liệu và **Biểu đồ Tròn** cho các trường phân loại trạng thái.

---

### Bước 4: Thu thập dữ liệu từ bên ngoài (Public Form & QR Code)

Bạn cần khách hàng đăng ký thông tin hoặc ứng viên nộp hồ sơ mà **không muốn họ truy cập vào trang quản trị nội bộ**?

1. Bấm nút **"Chia sẻ Form công khai"** trên thanh công cụ.
2. Hệ thống sẽ mở ra một cửa sổ gồm:
   - **Đường link công khai:** Bạn có thể sao chép và gửi qua Zalo, Messenger, Email.
   - **Mã QR Code:** Có thể in ra giấy, dán tại cửa hàng hoặc đưa lên slide để người dùng quét bằng điện thoại.
   - **Mã nhúng Iframe:** Dành cho việc nhúng thẳng biểu mẫu vào website của bạn.
3. Khi người dùng bên ngoài điền thông tin và bấm gửi:
   - Dữ liệu sẽ **tự động đổ về Bảng quản trị** của bạn.
   - Hệ thống được trang bị tính năng chống bot rác (Honeypot) và giới hạn gửi lặp lại để bảo vệ bạn khỏi spam.

---

### Bước 5: Nhập / Xuất dữ liệu Excel/CSV

* **Xuất dữ liệu (Export):**  
  Bấm vào nút **"Xuất file"** → Chọn xuất định dạng **CSV** hoặc **JSON** để tải toàn bộ danh sách dữ liệu hiện tại về máy tính.
* **Nhập dữ liệu hàng loạt (Import Excel):**  
  1. Bấm nút **"Nhập Excel/CSV"**.
  2. Kéo thả file `.xlsx` hoặc `.csv` từ máy tính vào.
  3. Hệ thống sẽ **tự động nhận diện và ghép các cột** trong file Excel tương ứng với các trường trong ứng dụng của bạn.
  4. Hệ thống kiểm tra từng dòng: hiển thị trước **dòng hợp lệ** và **dòng bị lỗi định dạng** trước khi nạp vào hệ thống để đảm bảo dữ liệu luôn sạch.

---

### Bước 6: Giám sát chất lượng & Phân tích xu hướng bằng AI

* **Trung tâm chất lượng dữ liệu (Data Quality Center):**  
  Bấm vào nút **"Chất lượng dữ liệu"** để xem hệ thống chấm điểm độ hoàn thiện (thang điểm 100). Hệ thống sẽ chỉ rõ những bản ghi nào bị thiếu số điện thoại, ngày tháng không hợp lệ hoặc bị trùng lặp, kèm đường link bấm vào để sửa ngay lập tức.
* **Báo cáo nhận định xu hướng bằng AI (AI Insights):**  
  Bấm nút **"Nhận định AI"** → AI sẽ tự động đọc các chỉ số thống kê và viết ra một bản tóm tắt tình hình hoạt động bằng tiếng Việt tự nhiên: *chỉ ra điểm bất thường, nhận định xu hướng và gợi ý các hành động quản trị tiếp theo*.

---

### Bước 7: Nâng cấp và chỉnh sửa ứng dụng bằng AI

Khi quy trình công việc thay đổi và bạn muốn thêm bớt trường:
1. Bấm vào nút **"AI Nâng cấp ứng dụng"** (hoặc **Schema Advisor**).
2. Nhập yêu cầu chỉnh sửa bằng ngôn ngữ tự nhiên.  
   *Ví dụ: "Hãy thêm cho tôi trường Đánh giá sao (1-5 sao) và trường Ghi chú cho khách hàng".*
3. AI sẽ tự động cập nhật biểu mẫu mà **giữ nguyên 100% các dữ liệu cũ đã có**, bạn không phải lo lắng về việc mất mát thông tin.

---

## 5. Cẩm nang viết Prompt "Chuẩn không cần chỉnh"

Để AI tạo ra ứng dụng chính xác và đầy đủ nhất ngay trong lần đầu tiên, bạn nên áp dụng **Công thức 3 phần**:

$$\text{Mục đích ứng dụng} + \text{Danh sách các trường thông tin} + \text{Quy trình trạng thái (nếu có)}$$

### 💡 Các mẫu Prompt thực tế bạn có thể copy dùng ngay:

1. **Quản lý Khách hàng & Bán hàng (CRM):**
   > *"Tạo ứng dụng Quản lý khách hàng tiềm năng gồm: Tên khách hàng, Tên công ty, Số điện thoại, Email, Nguồn khách hàng (Facebook, Website, Giới thiệu), Doanh số dự kiến (tiền tệ), Ngày liên hệ gần nhất, Trạng thái (Mới tiếp cận, Đang tư vấn, Đã ký hợp đồng, Thất bại) và Ghi chú nhu cầu."*

2. **Quản lý Tuyển dụng Nhân sự:**
   > *"Hệ thống Quản lý tuyển dụng ứng viên gồm: Họ tên ứng viên, Vị trí ứng tuyển (Frontend, Backend, Tester, Designer), Số năm kinh nghiệm, Mức lương mong muốn, Link CV hoặc file đính kèm, Trạng thái hồ sơ (Chờ lọc CV, Hẹn phỏng vấn, Đã phỏng vấn, Đạt, Từ chối) và Đánh giá kỹ năng (1-5 sao)."*

3. **Quản lý Kho & Nhập xuất:**
   > *"Tạo ứng dụng Quản lý xuất nhập tồn hàng hóa gồm: Mã sản phẩm, Tên sản phẩm, Danh mục (Điện tử, Gia dụng, Thời trang), Số lượng tồn kho, Đơn giá nhập, Đơn giá bán, Vị trí kệ kho, Trạng thái kho (Còn hàng, Sắp hết hàng, Hết hàng) và Ảnh sản phẩm."*

4. **Quản lý Yêu cầu hỗ trợ (IT Helpdesk / Ticket):**
   > *"Ứng dụng Tiếp nhận sự cố IT cho nhân viên gồm: Tiêu đề sự cố, Người gửi yêu cầu, Phòng ban, Mức độ ưu tiên (Thấp, Trung bình, Cao, Khẩn cấp), Mô tả chi tiết lỗi, Ảnh chụp màn hình, Người phụ trách xử lý và Trạng thái xử lý (Mới tạo, Đang kiểm tra, Chờ linh kiện, Đã hoàn tất)."*

---

## 6. Câu hỏi thường gặp (FAQ)

#### Q1: Dữ liệu của tôi được lưu trữ ở đâu? Có an toàn không?
> **Trả lời:** Mọi thông tin ứng dụng và bản ghi dữ liệu đều được lưu trữ an toàn trong cơ sở dữ liệu PostgreSQL chuẩn doanh nghiệp với công nghệ chỉ mục JSONB tốc độ cao. Dữ liệu của bạn được tách biệt và bảo vệ nghiêm ngặt.

#### Q2: Tôi có bị giới hạn số lượng ứng dụng tạo ra không?
> **Trả lời:** Với việc tạo ứng dụng từ **Template Gallery**, bạn có thể tạo **không giới hạn số lượng ứng dụng**. Nếu dùng prompt AI tạo ứng dụng tự do bằng API Key miễn phí, bạn có thể tạo tới **~1.500 ứng dụng mỗi ngày** — hoàn toàn thoải mái cho mọi nhu cầu.

#### Q3: Khi tôi dùng AI để sửa đổi ứng dụng thì dữ liệu cũ có bị xóa mất không?
> **Trả lời:** **Không bao giờ.** Nền tảng hoạt động theo nguyên tắc *Bảo toàn dữ liệu (Data Preservation)*: AI chỉ bổ sung hoặc cập nhật định dạng hiển thị, tuyệt đối không xóa hoặc làm đổi tên các cột dữ liệu đã có. Mọi bản ghi cũ của bạn vẫn nguyên vẹn 100%.

#### Q4: Người điền Form công khai (Public Form) có cần đăng ký tài khoản không?
> **Trả lời:** **Không cần.** Người dùng bên ngoài chỉ cần nhấp vào liên kết hoặc quét mã QR là có thể điền thông tin ngay trên điện thoại hoặc máy tính mà không cần đăng nhập.

#### Q5: Tôi có thể sử dụng ứng dụng trên điện thoại di động không?
> **Trả lời:** **Có.** Toàn bộ giao diện hệ thống được thiết kế theo chuẩn Responsive và Progressive Web App (PWA). Bạn có thể mở trên trình duyệt điện thoại, vuốt mượt mà trên bảng Kanban, điền form nhanh chóng và thậm chí cài đặt lối tắt ra màn hình chính của điện thoại.

---

*Chúc bạn có những trải nghiệm tuyệt vời cùng GenLCDP! Nếu cần hỗ trợ thêm, hãy sử dụng tính năng AI Advisor tích hợp ngay trên màn hình ứng dụng.*

