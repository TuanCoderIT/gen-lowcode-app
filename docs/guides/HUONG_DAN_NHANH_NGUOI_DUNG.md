# Hướng dẫn nhanh sử dụng GenLCDP

Dùng GenLCDP để tạo ứng dụng cho cửa hàng, sân bóng hoặc trung tâm ngoại ngữ. Nhân viên làm việc trong ứng dụng bằng tài khoản riêng. Khách có thể gửi thông tin hoặc đặt lịch qua đường dẫn công khai.

| Ai cần làm gì? | Gửi đường dẫn nào? |
| --- | --- |
| Nhân viên cần tạo tài khoản và vào app làm việc ngay | **Link cổng tự đăng ký của app** kèm mã mời |
| Nhân viên đã có tài khoản và được cấp quyền | **Link ứng dụng** để đăng nhập và làm việc |
| Khách gửi yêu cầu, đăng ký tư vấn hoặc đặt sân | **Link hoặc mã QR biểu mẫu công khai**. Khách mở và gửi ngay, không cần tài khoản |
| Học viên tự đăng ký tài khoản để vào xem lịch | **Link cổng tự đăng ký**. Trung tâm ghi danh học viên vào lớp sau khi họ tham gia |

## Tạo app và mời nhân viên

1. **Chủ cơ sở** đăng ký hoặc đăng nhập GenLCDP. Ở trang chủ, chọn **Thư viện mẫu ứng dụng → Dùng mẫu** hoặc gõ nhu cầu rồi bấm **Tạo nhanh 1-Click**. Kiểm tra các bảng và nhập dữ liệu thật bằng **Thêm mới bản ghi** hoặc **Nhập Excel/CSV**.
2. **Chủ app** mở **Tiện ích & AI → Thành viên & Phân quyền → Cổng tự đăng ký người dùng cuối**. Chọn **Bật cổng**, đặt vai trò mặc định là **Biên tập viên** nếu nhân viên cần nhập và sửa dữ liệu, hoặc **Người xem** nếu chỉ cần đọc. Đặt mã mời, bấm **Lưu cấu hình cổng** rồi gửi link cổng và mã cho nhân viên.
3. **Nhân viên** mở link cổng, điền thông tin, nhập mã mời và bấm **Đăng ký & Vào [tên app]**. Đăng ký thành công sẽ đưa nhân viên vào thẳng app. Nếu đã có tài khoản GenLCDP, chọn **Đăng nhập** ngay trên cổng để tham gia bằng tài khoản đó.

Nếu muốn cấp quyền riêng cho người **đã có tài khoản**, chủ app nhập email của họ trong **Thành viên & Phân quyền**, chọn vai trò, bấm **Mời vào App** rồi gửi link ứng dụng trên thanh địa chỉ. Nhân viên đăng nhập bằng email được cấp quyền. Nếu có nhiều app, họ có thể đổi app qua menu tài khoản → **Ứng dụng của bạn**.

## Mở biểu mẫu cho khách

Trong app, mở **Chia sẻ biểu mẫu → Trường công khai**. Nếu nút ghi **Chia sẻ / Nhúng**, vào tab **Trường công khai** rồi chọn **Tùy chọn nâng cao: Mở cấu hình biểu mẫu công khai**. Chọn bảng nhận dữ liệu và các trường khách cần điền, bấm **Xác nhận và bật chia sẻ**, rồi lấy đường dẫn hoặc mã QR ở tab **Link & QR**. Khi khách gửi, bản ghi xuất hiện trong bảng đã chọn để nhân viên xử lý.

## Ba cách áp dụng

### Cửa hàng tạp hóa

- **Chủ cửa hàng** có thể nhập “Tạo app quản lý cửa hàng tạp hóa gồm Sản phẩm, Đơn bán và Phiếu nhập. Sản phẩm có mã, tên, giá và tồn kho. Đơn bán có mặt hàng, số lượng, đơn giá và tổng tiền.” Thêm danh mục hàng và tồn đầu kỳ. Nếu cần tự trừ tồn khi bán, cấu hình hành động chốt phiếu rồi thử trên một đơn trước khi dùng tại quầy.
- **Nhân viên** mở bảng **Đơn bán**, thêm đơn và nhập các mặt hàng. Nếu app có nút **Chốt bán**, dùng nút đó sau khi kiểm tra đơn. Nếu nhận đặt hàng từ xa, chủ cửa hàng có thể thêm bảng **Yêu cầu đặt hàng** riêng và mở biểu mẫu cho bảng này. **Khách** gửi tên, số điện thoại và món cần mua để nhân viên gọi xác nhận.

### Sân bóng cho thuê

- **Chủ sân** dùng mẫu **Đặt lịch dịch vụ**. Thêm **Sân 1**, **Sân 2** trong bảng **Tài nguyên**. Vào **Lịch hẹn → Cấu hình lịch**, chỉnh ngày nhận lịch, giờ mở và đóng cửa, số phút mỗi lượt và số ngày cho phép đặt trước. Bật **Cho khách chọn giờ trống trên biểu mẫu công khai** và lưu. Khi mở biểu mẫu cho bảng **Lịch hẹn**, giữ các trường **Tài nguyên**, **Giờ bắt đầu**, **Giờ kết thúc**, tên và số điện thoại khách.
- **Khách thuê sân** mở link hoặc quét QR, chọn sân, ngày và giờ còn trống, điền thông tin rồi bấm **Đặt lịch**. Với cấu hình mặc định của mẫu, gửi thành công sẽ giữ khung giờ. **Nhân viên** theo dõi ở **Lịch hẹn → Lịch tuần**, sửa giờ theo yêu cầu hoặc chuyển sang **Đã hủy** để nhả chỗ.

### Trung tâm ngoại ngữ

- **Chủ trung tâm** dùng mẫu **Trung tâm đào tạo**. Tạo lớp và buổi học, mời giáo viên với quyền **Biên tập viên**, học viên với quyền **Người xem**, rồi gắn từng tài khoản với lớp trong **Ghi danh và phân công**. Nếu muốn học viên tự tạo tài khoản, bật **Cổng tự đăng ký người dùng cuối** trong **Thành viên & Phân quyền**, chọn **Người xem**, đặt mã mời nếu cần, lưu và gửi link cổng. Sau khi học viên tham gia, ghi danh họ vào lớp tương ứng.
- **Giáo viên** mở app để xem buổi học và cập nhật **Điểm danh** cho lớp được giao. **Học viên** đăng nhập, mở **Buổi học → Lịch tuần** để xem lịch của lớp mình. Với **khách mới cần tư vấn**, thêm bảng **Đăng ký tư vấn** riêng và gửi biểu mẫu thu tên, số điện thoại và khóa học quan tâm. Nhân viên liên hệ và ghi danh sau khi xác nhận.

Xem thêm [cách cấu hình chốt tồn, đặt lịch và điểm danh](SME_WORKFLOWS.md).
