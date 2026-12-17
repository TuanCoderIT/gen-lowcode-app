# Các nâng cấp nghiệp vụ SME của GenLCDP

Tài liệu này tóm tắt các chức năng đã bổ sung và cách đưa chúng vào ứng dụng đang dùng. Hai mẫu **Đặt lịch dịch vụ** và **Trung tâm đào tạo** có cấu hình sẵn. Các ứng dụng bán hàng, kho, nhà hàng và dịch vụ có thể dùng lại cùng các chức năng qua cấu hình từng bảng.

## 1. Phạm vi đã triển khai

| Nâng cấp | Quy trình xử lý được | Bài toán phù hợp |
| --- | --- | --- |
| **Hành động nghiệp vụ** | Kiểm tra vai trò và điều kiện, chuyển trạng thái, gán người phụ trách, tính giá trị đơn giản, tạo hoặc cập nhật một bản ghi liên kết | Duyệt mua, xử lý bảo hành, giao việc, gửi đơn xuống bếp |
| **Dòng chứng từ và công thức** | Nhập nhiều dòng trong cùng một phiếu, tính thành tiền từng dòng, cộng tổng và áp dụng giảm giá đơn giản | Đơn bán, báo giá, phiếu nhập/xuất, đơn dịch vụ |
| **Chốt và cập nhật tồn** | Gộp số lượng theo mặt hàng, kiểm tra tồn, cộng hoặc trừ tồn và chốt chứng từ trong cùng giao dịch | Bán lẻ, nhập hàng, xuất kho |
| **Mẫu in chứng từ** | Cấu hình thông tin cần in, xem trước và in từ từng bản ghi | Phiếu bán hàng, phiếu nhập kho, báo giá, phiếu thu |
| **Đặt lịch và lịch tuần** | Khách chọn giờ trống, hệ thống chặn lịch chồng giờ, quản lý xem lịch, sửa hoặc hủy | Salon, sửa chữa, cho thuê phòng và thiết bị, dịch vụ tại nhà |
| **Quyền theo ghi danh và thao tác hàng loạt** | Học viên xem lịch lớp đã ghi danh, gia sư xử lý lớp được giao, điểm danh nhiều dòng và xem kết quả từng dòng | Trung tâm gia sư, lớp học và nhóm đào tạo nội bộ |

## 2. Hành động nghiệp vụ

Hành động là một nút xuất hiện ở cột **Thao tác** của dòng dữ liệu khi tài khoản và bản ghi đáp ứng cấu hình. Máy chủ kiểm tra lại trước khi ghi dữ liệu. Ví dụ, nút **Gửi bếp** xuất hiện trên đơn nhà hàng đang **Mới** và chuyển đơn sang **Đang chế biến**.

1. Dùng tài khoản quản trị viên, mở app và chọn bảng cần cấu hình.
2. Bấm **Hành động nghiệp vụ** → **Thêm hành động**. Nhập tên nút và chọn **Vai trò tối thiểu**.
3. Trong **Điều kiện thực hiện**, chọn các điều kiện cần đúng. Với **Gửi bếp**, chọn **Trạng thái → Bằng → Mới**.
4. Trong **Cập nhật bản ghi hiện tại**, chọn **Thêm trường cần ghi** rồi đặt **Trạng thái → Giá trị cố định → Đang chế biến**.
5. Nếu nghiệp vụ cần ghi thêm dữ liệu, chọn **Tạo bản ghi liên quan** hoặc **Cập nhật bản ghi liên quan** và ánh xạ các trường. Ví dụ, duyệt đề nghị mua có thể đồng thời tạo phiếu mua liên kết.
6. Bấm **Lưu cấu hình**. Nhân viên mở **Bảng dữ liệu** và bấm nút ở dòng đủ điều kiện.

Muốn buộc một trường trạng thái đi qua các nút nghiệp vụ, thêm trường đó vào **Trường chỉ đổi qua hành động** và đặt giá trị ban đầu. Hãy cấu hình đủ các bước cần dùng trước khi khóa việc sửa trực tiếp. Vai trò tại đây là quyền của **tài khoản ứng dụng**. Giá trị như **Đầu bếp** hoặc **Thu ngân** trong bảng hồ sơ nhân viên chưa tự cấp quyền cho tài khoản đó.

## 3. Bán hàng, kho và chứng từ

### Chuẩn bị dòng hàng và công thức

App cần một bảng mặt hàng có trường tồn kiểu số và một bảng chứng từ có trạng thái, bảng dòng hàng và trường tổng tiền. Mỗi dòng hàng chứa mặt hàng liên kết, số lượng và đơn giá. Đơn giá lưu trên dòng chứng từ để giữ giá của lần giao dịch đó. Thành tiền tính từ số lượng và đơn giá. Tổng phiếu có thể lấy tổng thành tiền rồi trừ giảm giá.

Nếu app đã có bảng dòng hàng, mở form và bấm **Thêm dòng** để nhập. Form hiển thị kết quả khi nhập và máy chủ tính lại khi lưu. Với app cũ chưa có cấu hình này, quản trị viên có thể dùng **Trợ lý AI Nâng cấp & Sửa lỗi** để bổ sung vào bảng đang có. Ví dụ:

> Thêm bảng dòng hàng vào form Đơn bán. Mỗi dòng chọn mặt hàng từ bảng Sản phẩm, nhập số lượng và đơn giá. Tính thành tiền bằng số lượng nhân đơn giá. Dùng trường Tổng tiền hiện có nếu có, lấy tổng thành tiền trừ giảm giá. Giữ nguyên các bảng, trường và dữ liệu đang dùng.

Kiểm tra đề xuất trước khi áp dụng. Bảng chi tiết riêng đã có trong app cũ vẫn dùng được. Với nhà hàng, bảng **Chi tiết món đặt** phù hợp khi bếp cần cập nhật từng món qua các trạng thái riêng. Chốt tồn nhiều mặt hàng trong bản hiện tại lấy nguồn từ bảng dòng hàng nằm trong chứng từ.

### Cấu hình nút chốt

1. Mở **Hành động nghiệp vụ** trên bảng đơn bán hoặc phiếu nhập. Thêm **Trạng thái** vào **Trường chỉ đổi qua hành động** với giá trị đầu là **Nháp**.
2. Tạo nút **Chốt bán** hoặc **Xác nhận nhập**. Đặt điều kiện **Trạng thái = Nháp**, sau đó cập nhật thành **Đã chốt**.
3. Bật **Cập nhật tồn kho khi chốt**. Chọn **Trừ tồn** cho đơn bán hoặc **Cộng tồn** cho phiếu nhập. Chọn **Bảng dòng hàng**, **Cột liên kết mặt hàng**, **Cột số lượng** và **Trường tồn kho**.
4. Lưu cấu hình. Nhập chứng từ, kiểm tra số lượng và tổng tiền rồi bấm nút chốt trên dòng. Tài khoản thực hiện cần có quyền cập nhật các mặt hàng liên quan.

Ví dụ, cùng một sản phẩm xuất hiện ở hai dòng với số lượng 2 và 1 thì hệ thống kiểm tra và trừ tổng cộng 3. Khi thiếu tồn ở bất kỳ mặt hàng nào, cả đơn giữ nguyên. Khi chốt thành công, tồn và trạng thái cùng được cập nhật. Gửi lại yêu cầu không làm đổi tồn lần hai. Chứng từ đã chốt được khóa sửa và xóa.

### In chứng từ

- Bảng có dòng hàng dùng được mẫu mặc định. Bấm **In** ở dòng cần in để mở bản xem trước, rồi bấm **In chứng từ**.
- Quản trị viên dùng **Mẫu in** → **Cho phép in chứng từ** để chỉnh tiêu đề, thông tin đầu phiếu, cột dòng hàng, tổng kết và ghi chú. Bảng cũ cũng có thể bật in và chọn các trường sẵn có.
- Chọn **A4** hoặc **Phiếu 80 mm**, rồi bấm **Lưu mẫu in**. Khi in phiếu cuộn, chọn khổ 80 mm trong hộp thoại của trình duyệt hoặc máy in. Bản xem trước áp dụng cùng quyền đọc bản ghi như ứng dụng.

## 4. Đặt lịch dịch vụ

**Quy trình điển hình** là khách chọn tài nguyên → chọn ngày và giờ trống → gửi đặt lịch → quản lý xem, đổi hoặc hủy lịch trong app. Tài nguyên có thể là kỹ thuật viên, phòng, ghế làm dịch vụ hoặc thiết bị cho thuê.

### Bật biểu mẫu cho khách

1. Tạo app từ mẫu **Đặt lịch dịch vụ**. Trong bảng **Tài nguyên**, thêm các mục thật như **Phòng 1** hoặc **Khoang bảo dưỡng 2**.
2. Mở bảng **Lịch hẹn** → **Cấu hình lịch**. Mẫu đã chọn sẵn các trường tài nguyên, giờ bắt đầu, giờ kết thúc và trạng thái. Mặc định khách có thể đặt **thứ Hai đến thứ Sáu, 09:00–18:00, mỗi lượt 60 phút, trong 30 ngày tính cả hôm nay**. Chỉnh theo lịch làm việc thực tế rồi bấm **Lưu cấu hình lịch**.
3. Nếu dùng app đã cấu hình lịch trước đó, bật **Cho khách chọn giờ trống trên biểu mẫu công khai** để chuyển từ nhập giờ thủ công sang chọn khung có sẵn.
4. Mở **Chia sẻ biểu mẫu** → **Trường công khai**, chọn bảng **Lịch hẹn** và giữ các trường **Tài nguyên**, **Giờ bắt đầu**, **Giờ kết thúc** cùng thông tin khách cần nhập. Bấm **Xác nhận và bật chia sẻ**, rồi gửi đường dẫn hoặc mã QR cho khách.
5. Khách chọn tài nguyên, ngày và một khung giờ được hiển thị, điền thông tin rồi bấm **Đặt lịch**.

### Quản lý lịch

- Mở bảng **Lịch hẹn** → **Lịch tuần** để xem các ca hẹn theo ngày. Phiên bản này dùng múi giờ của ứng dụng.
- Muốn đổi giờ, sửa bản ghi trong **Bảng dữ liệu**. Muốn giải phóng chỗ, chuyển trạng thái sang **Đã hủy** hoặc trạng thái khác không nằm trong **Trạng thái giữ chỗ**.
- Hai lịch liền nhau được phép. Ví dụ, lịch 09:00–10:00 và lịch 10:00–11:00 có thể dùng chung tài nguyên. Hai lịch chồng giờ trên cùng tài nguyên được kiểm tra lại khi lưu. Nếu hai khách cùng chọn một giờ, người đến sau nhận thông báo và danh sách giờ trống được tải lại.

Biểu mẫu công khai trả về các khung có thể chọn. Lịch tuần và thông tin khách nằm trong ứng dụng nội bộ. Cơ chế hiện hỗ trợ một tài nguyên trên mỗi lịch và một bộ giờ mở cửa chung cho bảng lịch.

## 5. Trung tâm đào tạo

Mẫu **Trung tâm đào tạo** có các bảng **Lớp**, **Ghi danh và phân công**, **Buổi học** và **Điểm danh**. Mẫu bắt đầu bằng dữ liệu thật do trung tâm nhập.

### Phân quyền và xem lịch

1. Quản trị viên tạo lớp trong bảng **Lớp**. Mời tài khoản qua phần **Thành viên**. Gán **Người xem** cho học viên và **Người chỉnh sửa** cho gia sư.
2. Trong **Ghi danh và phân công**, tạo một dòng cho mỗi cặp lớp và tài khoản. Ví dụ, Lan được ghi danh lớp Toán A, còn Minh được phân công lớp Toán A với quyền người chỉnh sửa.
3. Trong **Buổi học**, chọn lớp và nhập giờ bắt đầu, kết thúc. Học viên mở **Lịch tuần** để xem lịch của lớp mình. Gia sư xem và chỉnh sửa buổi học của lớp được giao.
4. Với app đào tạo đã có bảng riêng, quản trị viên có thể dùng **Quyền theo nhóm** để ánh xạ bảng lịch hoặc điểm danh với bảng ghi danh. Bảng ghi danh cần trường nhóm liên kết đến lớp và trường lưu tài khoản được chọn trong **Phân công bản ghi**.

Trong mẫu có sẵn, tài nguyên kiểm tra trùng của buổi học là **lớp**. Vì vậy, hệ thống chặn hai buổi chồng giờ của cùng một lớp. Để kiểm tra theo gia sư hoặc phòng, cần chọn tài nguyên tương ứng trong cấu hình lịch. Kiểm tra đồng thời cả gia sư và phòng nằm ngoài phạm vi bản hiện tại.

### Điểm danh hàng loạt

1. Tạo hoặc nhập các dòng **Điểm danh** cho buổi học, mỗi dòng có **Tên học viên**, **Lớp** và **Buổi học**. Nếu muốn học viên xem dòng điểm danh của mình, quản trị viên gắn **Tài khoản học viên** trên dòng đó.
2. Gia sư mở bảng **Điểm danh**. Dùng **Lọc theo → Buổi học** và chọn buổi cần xử lý.
3. Tích từng dòng hoặc bấm **Chọn các dòng đang lọc**. Chọn hành động **Có mặt** hoặc **Vắng** rồi bấm **Thực hiện**. Mỗi lượt tối đa 100 dòng.
4. Xem số dòng thành công và lý do của từng dòng lỗi. Nếu một dòng đã được người khác sửa, hệ thống báo để gia sư tải lại và xử lý riêng.

Với bảng nghiệp vụ khác, quản trị viên có thể bật **Cho phép chạy trên nhiều dòng đã chọn** cho hành động chỉ cập nhật chính bản ghi. Hiện bảng điểm danh cần danh sách dòng được tạo hoặc nhập trước cho từng buổi. Việc tự lập danh sách từ bảng ghi danh sẽ là một bước riêng.

## 6. Tương thích và phần còn lại

- Các cấu hình mới nằm trong AppSpec. Dữ liệu vẫn lưu qua hai model nghiệp vụ hiện có, nên bản nâng cấp không cần migration. App cũ tiếp tục đọc dữ liệu hiện có. Bật tính năng không tự chuyển bảng chi tiết cũ thành dòng JSONB hay tự tính lại tất cả chứng từ đã lưu. Xem [quy tắc kiến trúc](../../RULES.md).
- Phần bán hàng hiện hỗ trợ tính tiền và chốt tồn. Các nhu cầu như phát hành hóa đơn điện tử, xác nhận giao dịch từ cổng thanh toán, hoàn hàng tự động và tồn theo lô cần quy trình hoặc tích hợp riêng. Mẫu in là phiếu chứng từ từ dữ liệu app.
- Phần lịch hiện giữ chỗ theo một tài nguyên. Lớp nhóm nhiều chỗ, lịch lặp có ngoại lệ, giờ làm riêng cho từng tài nguyên và nhắc hẹn tự động là các mở rộng tiếp theo.
- Phần đào tạo hiện tập trung vào lớp, ghi danh, lịch học và điểm danh. Lộ trình cá nhân, xin vắng và học bù có thể dùng lại hành động nghiệp vụ, nhưng mẫu hiện tại chưa cung cấp các quy trình đó.
- Lần kiểm tra mã gần nhất của đợt nâng cấp đã đạt TypeScript, lint và **179 bài kiểm thử**. Các tình huống xung đột giao dịch và phân quyền được kiểm tra bằng dữ liệu mô phỏng. Chạy thử nhiều phiên trên PostgreSQL và thử in trên thiết bị tại quầy vẫn là bước kiểm chứng trước khi vận hành.
