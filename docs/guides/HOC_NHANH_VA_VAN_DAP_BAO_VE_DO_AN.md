# GenLCDP — Học nhanh, vấn đáp và thuyết trình đúng trọng tâm

> Cách dùng: học phần 1–4 trước, tập nói theo phần 5, tự vấn đáp phần 6–7, kiểm tra phần 8 trước khi bảo vệ.  
> Bản này giúp ôn tập; tra cứu giải thích đầy đủ tại [Tổng hợp kiến thức bảo vệ đồ án](./TONG_HOP_KIEN_THUC_BAO_VE_DO_AN.md). Nội dung bám bản mã nguồn đã đối chiếu ngày 18/12/2026. Không thể dự đoán mọi câu hỏi; mục tiêu là nắm nguyên lý để suy luận và trả lời có căn cứ.

## 1. Tờ ghi nhớ: nắm chắc trước khi học chi tiết

### 1.1. Giới thiệu dự án trong một câu

**GenLCDP giúp người không chuyên lập trình tạo và sử dụng ứng dụng quản trị dữ liệu từ mô tả ngôn ngữ tự nhiên, dựa trên bản đặc tả JSON được kiểm tra và bộ giao diện động có sẵn.**

### 1.2. Sơ đồ phải tự vẽ lại được

```text
Người dùng mô tả nhu cầu
          ↓
Server kiểm tra đăng nhập/quyền và giới hạn AI
          ↓
Gemini tạo AppSpec JSON
          ↓
Parse → Zod → chuẩn hóa và kiểm tra nghiệp vụ theo luồng
          ↓
Lưu AppDefinition.spec
          ↓
Runtime đọc AppSpec → dựng Form, Table và các view phù hợp
          ↓
Người dùng thao tác → Server kiểm tra → Prisma → PostgreSQL
                                              ↓
                                  AppDataRecord.data JSONB
```

Đây là luồng **tạo và dùng app**. Khi mở lại app đã lưu, hệ thống đọc AppSpec trực tiếp; không phải đi qua AI lần nữa.

### 1.3. Mười ý phải nhớ

1. **Bài toán:** giảm công sức tạo ứng dụng quản trị cho người hiểu nghiệp vụ nhưng không biết lập trình.
2. **Đầu ra AI:** bản đặc tả JSON, không phải mã React/SQL tùy ý.
3. **Schema-driven:** metadata quyết định giao diện và quy tắc mà runtime đã hỗ trợ.
4. **Hai bảng nghiệp vụ:** `AppDefinition` lưu thiết kế, `AppDataRecord` lưu bản ghi; ngoài ra có `User`, `AppMember`.
5. **Một nền tảng, nhiều app:** app mới không cần một dự án hay lần deploy riêng.
6. **Hai tầng quyền:** USER/SUPER_ADMIN ở nền tảng; OWNER/ADMIN/EDITOR/VIEWER ở từng app.
7. **Server quyết định quyền:** ẩn nút trên trình duyệt không đủ bảo mật.
8. **Giữ mã định danh:** thay nhãn được, nhưng phải bảo toàn khả năng đọc dữ liệu theo `fieldName` và `entityName`.
9. **AI hỗ trợ, phần mềm thực thi:** CRUD, công thức, tồn kho và cấp quyền dùng logic đã lập trình.
10. **Giới hạn rõ:** chỉ tạo được chức năng schema/runtime hỗ trợ; AI đúng JSON vẫn có thể hiểu sai nghiệp vụ.

## 2. Phần nào học kỹ, phần nào đọc qua?

### 2.1. Nhóm A — Phải giải thích được bằng lời của mình

Dành khoảng **60% thời gian ôn** cho nhóm này. “Học kỹ” nghĩa là trả lời được: làm gì, dữ liệu đi đâu, ai kiểm tra, vì sao chọn cách đó, có giới hạn gì.

| Chủ đề | Phải trả lời được | Đọc ở tài liệu tổng hợp |
|---|---|---|
| Bài toán và đối tượng | Ai cần sản phẩm? Khó khăn nào được giải quyết? | Mục 1–2 |
| Kiến trúc schema-driven | AI sinh gì? Runtime dựng app như thế nào? | Mục 3, 6.3–6.4 |
| Mô hình dữ liệu | Thiết kế khác dữ liệu thế nào? Vì sao JSONB? | Mục 4 |
| Vòng đời ứng dụng | Từ đăng nhập, tạo app, nhập dữ liệu đến nâng cấp | Mục 6 |
| Phân quyền | Hai tầng quyền; ADMIN khác EDITOR; giới hạn bản ghi | Mục 5 |
| Pipeline AI | Prompt → đầu ra → kiểm tra → lưu; lỗi thì xử lý thế nào | Mục 8 |
| Validation và bảo mật | TypeScript khác Zod; UI khác server; public form được kiểm tra gì | Mục 10, 12 |
| Nâng cấp an toàn | Giữ mã trường, đối chiếu dữ liệu, snapshot và khôi phục | Mục 6.7, 9.4, 10.2 |
| Một nghiệp vụ xuyên suốt | Ai tạo, ai xử lý, thay đổi dữ liệu gì, điều kiện từ chối | Mục 9.1 |
| Đóng góp, đánh đổi, giới hạn | Phần nào tự xây? Phần nào dùng dịch vụ? Chưa làm được gì? | Mục 12, 14 |

**Tự kiểm tra:** đóng tài liệu, tự vẽ sơ đồ và giải thích 2 phút. Nếu chỉ nhớ tên công nghệ nhưng không mô tả được đường đi của dữ liệu, cần học lại nhóm A.

### 2.2. Nhóm B — Hiểu cơ chế, chọn một phần để trình diễn sâu

Dành khoảng **30% thời gian ôn**. Với mỗi phần, chuẩn bị một câu giải thích và một ví dụ.

| Chủ đề | Mức cần nắm |
|---|---|
| Form, Table, Dashboard, Kanban | Cùng dùng AppSpec/records; mỗi view phục vụ nhu cầu nào |
| Hành động nghiệp vụ | Vai trò tối thiểu, điều kiện, cập nhật, transaction, phiên bản |
| Public form và portal | Khách gửi dữ liệu khác người có tài khoản tham gia app |
| Quan hệ entity | Lưu ID, hiển thị nhãn; server kiểm tra liên kết |
| Import/export | Ghép cột, validation; xuất dữ liệu đã tải |
| Copilot và refine | Đề xuất thao tác có preview khác sinh lại AppSpec cập nhật |
| Chứng từ/tồn kho hoặc đặt lịch/nhóm | Học sâu đúng nghiệp vụ đã chọn demo; hiểu mục đích phần còn lại |
| Kiểm thử | Biết nhóm test và lệnh; phân biệt mock với thử nghiệm thật |

Nếu demo bán hàng, học kỹ dòng hàng, công thức, chốt kho và transaction. Nếu demo đào tạo, học kỹ ghi danh, phạm vi nhóm và vai trò. Không cần cố trình diễn cả hai trong một lượt ngắn.

### 2.3. Nhóm C — Đọc qua, biết tìm ở đâu

Dành khoảng **10% thời gian ôn**:

- Danh sách đầy đủ field/component, bảng màu, icon và chi tiết bố cục.
- Hồ sơ cá nhân, ảnh đại diện, QR và tùy chọn in.
- Tên toàn bộ action, đường dẫn mọi file và phiên bản từng thư viện.
- Cấu hình triển khai chi tiết không liên quan đến câu hỏi đang trình bày.

Không cần thuộc mọi dòng code. Tuy nhiên, nếu hội đồng hỏi sâu một chức năng đã nhận là mình triển khai, cần mở đúng file và giải thích được; “đọc qua” không có nghĩa có thể mô tả sai.

### 2.4. Các file cốt lõi nên mở và tự lần luồng một lần

| Thứ tự | File | Điều cần tìm |
|---|---|---|
| 1 | `lib/schemas/appSpecSchema.ts` | Một field, entity và AppSpec chứa gì |
| 2 | `server/actions/aiActions.ts` | `generateAppAction`, `refineAppAction` kiểm tra/lưu ra sao |
| 3 | `lib/ai/generateAppSpec.ts` | Parse JSON, Zod, timeout, thử lại |
| 4 | `prisma/schema.prisma` | Phân biệt bốn model chính |
| 5 | `server/security/rbac.ts` | Thứ bậc và cách xác định quyền |
| 6 | `components/dynamic/DynamicForm.tsx` | Field metadata trở thành ô nhập/validation |
| 7 | `server/actions/runtimeActions.ts` | Một luồng tạo hoặc sửa bản ghi |
| 8 | `lib/schema-evolution/diffAppSpec.ts` | Phát hiện thay đổi ảnh hưởng dữ liệu |

Với nghiệp vụ demo, đọc thêm `businessActions.ts` và service liên quan. Chỉ cần lần một thao tác từ nút bấm đến database rồi quay lại giao diện; cách này dễ nhớ hơn đọc từng file rời rạc.

## 3. Lịch học nhanh

### 3.1. Nếu chỉ còn 60 phút

| Khoảng thời gian | Việc làm | Kết quả cần có |
|---|---|---|
| 0–10 phút | Đọc phần 1, tự vẽ luồng | Nói được dự án làm gì và hoạt động ra sao |
| 10–25 phút | Ôn kiến trúc, dữ liệu, quyền và AI | Trả lời được câu 1–12 ở phần 6 |
| 25–35 phút | Ôn nâng cấp và một nghiệp vụ | Giải thích được trường hợp thành công/thất bại |
| 35–45 phút | Đọc giới hạn ở phần 7 | Tránh khẳng định quá khả năng |
| 45–55 phút | Tập bài nói 5 phút hai lần | Đúng giờ, đúng thứ tự, không đọc màn hình |
| 55–60 phút | Tự hỏi ngẫu nhiên 5 câu | Trả lời mỗi câu dưới 45 giây |

### 3.2. Nếu có khoảng 3 giờ

1. **45 phút:** nhóm A, tự vẽ kiến trúc và sơ đồ dữ liệu.
2. **35 phút:** lần mã nguồn một luồng tạo app và một luồng lưu record.
3. **25 phút:** chạy demo với dữ liệu chuẩn bị sẵn và tài khoản đúng quyền.
4. **35 phút:** tập vấn đáp; nhờ người khác chọn câu ngẫu nhiên và hỏi tiếp “vì sao?”.
5. **25 phút:** ghi hình bài nói 5 phút, cắt đoạn lặp và thao tác thừa.
6. **15 phút:** ôn giới hạn, số liệu đã kiểm chứng và phương án demo dự phòng.

Sau mỗi phần, dùng cách **đóng tài liệu → tự giải thích → mở lại đối chiếu**. Chỗ không tự nói được mới là chỗ cần học tiếp.

## 4. Cách trả lời để ngắn mà có chiều sâu

### 4.1. Công thức ba câu

**Kết luận trực tiếp → cơ chế trong dự án → ví dụ hoặc đánh đổi.** Trả lời lượt đầu khoảng 20–40 giây; dừng để hội đồng hỏi tiếp.

Ví dụ câu “Vì sao dùng JSONB?”:

> “Em dùng JSONB vì các app được tạo có tập trường khác nhau và cần thay đổi linh hoạt. Bản thiết kế nằm trong AppDefinition, còn bản ghi được phân biệt bằng appId và entityName trong AppDataRecord. Cách này tránh tạo bảng SQL mới mỗi lần thêm trường, nhưng ứng dụng phải đảm nhiệm nhiều kiểm tra kiểu và quan hệ hơn.”

Ví dụ câu “Phân quyền làm ở đâu?”:

> “Quyền thao tác được kiểm tra tại máy chủ. Action xác định người dùng có vai trò gì trong app, rồi áp dụng thêm phạm vi bản ghi nếu được cấu hình. Giao diện ẩn nút để hỗ trợ trải nghiệm, còn gọi trực tiếp action vẫn phải qua kiểm tra quyền.”

### 4.2. Khi câu hỏi chưa rõ hoặc chưa có bằng chứng

- Nếu thuật ngữ mơ hồ, xác định ngắn phạm vi: “Với quyền trong từng ứng dụng, cơ chế hiện tại là…”.
- Nếu chưa đo hiệu năng: “Em chưa có phép đo đủ để kết luận ngưỡng đó. Hiện hệ thống có giới hạn truy vấn như…, bước tiếp theo là kiểm thử tải theo…”.
- Nếu chưa triển khai: “Phần đó hiện chưa có. Cơ chế đang có là…, và để bổ sung cần…”.
- Nếu không nhớ tên hàm: giải thích luồng trước, xin mở file kiểm chứng tên sau. Không đoán chi tiết.

Không cần mở đầu bằng lịch sử mình đã làm gì. Trả lời đúng câu hỏi trước, rồi mới mở rộng khi được yêu cầu.

## 5. Thuyết trình sản phẩm khi thời gian có hạn

### 5.1. Chỉ giữ ba thông điệp

1. **Tạo app từ nhu cầu:** AI biến mô tả thành AppSpec có kiểm tra.
2. **App dùng được:** runtime dựng giao diện và lưu dữ liệu thực tế.
3. **Có quản trị và nâng cấp:** quyền phía server, kiểm tra nghiệp vụ, bảo toàn dữ liệu khi thay đổi.

Mỗi thao tác demo phải chứng minh được một trong ba ý. Các tính năng như avatar, chủ đề màu hay QR chỉ giới thiệu nếu còn thời gian hoặc được hỏi.

### 5.2. Bản giới thiệu 60–90 giây

> “GenLCDP là nền tảng giúp người hiểu nghiệp vụ nhưng không chuyên lập trình tạo ứng dụng quản trị bằng ngôn ngữ tự nhiên. Ví dụ, chủ cửa hàng có thể mô tả nhu cầu quản lý khách hàng, sản phẩm và đơn hàng.
>
> AI chuyển yêu cầu thành bản đặc tả JSON. Hệ thống kiểm tra bản đặc tả rồi dùng bộ giao diện động để dựng biểu mẫu, bảng và các chế độ xem phù hợp. Người dùng có thể nhập dữ liệu, lưu trên PostgreSQL và phân quyền thành viên trong app.
>
> Điểm cốt lõi là kết nối khâu tạo sinh với khâu vận hành: app dùng chung runtime, không cần triển khai riêng; việc sửa cấu trúc được kiểm tra với dữ liệu hiện có. Phạm vi hiện tại tập trung vào ứng dụng quản trị và những quy trình mà schema hỗ trợ.”

### 5.3. Nếu có 3 phút

| Thời gian | Nội dung |
|---|---|
| 0:00–0:25 | Bài toán và người dùng |
| 0:25–1:00 | Một sơ đồ: prompt → AppSpec → runtime → dữ liệu |
| 1:00–2:15 | App đã chuẩn bị: một lần nhập/lưu, một bảng hoặc dashboard |
| 2:15–2:45 | Một bằng chứng về phân quyền hoặc nâng cấp |
| 2:45–3:00 | Đóng góp chính và giới hạn phạm vi |

Trong 3 phút, không chờ một lượt AI trực tiếp dài. Có thể cho xem prompt và kết quả đã tạo, nói rõ đây là app chuẩn bị trước để tập trung vào cơ chế.

### 5.4. Kịch bản 5 phút — Lựa chọn nên luyện thành thạo

| Thời gian | Nói gì | Làm gì trên màn hình |
|---|---|---|
| 0:00–0:30 | Nhu cầu có phần mềm quản trị riêng của người không biết lập trình | Trang giới thiệu hoặc slide bài toán |
| 0:30–1:10 | AI tạo AppSpec, runtime dựng ứng dụng | Một sơ đồ đơn giản và prompt mẫu |
| 1:10–2:30 | App có thể nhập và lưu dữ liệu thật | Mở app sẵn có; thêm một đơn/bản ghi, chỉ ra liên kết |
| 2:30–3:20 | Một hành động chính của nghiệp vụ | Chốt đơn đã cấu hình hoặc thao tác tương đương |
| 3:20–4:10 | Vai trò quyết định thao tác, server kiểm tra | Chuyển sang tài khoản VIEWER chuẩn bị sẵn hoặc trình bày kết quả kiểm thử quyền |
| 4:10–4:45 | App có thể nâng cấp có kiểm tra | Cho xem đề xuất Copilot/field mới đã chuẩn bị |
| 4:45–5:00 | Nhắc lại đóng góp và phạm vi hỗ trợ | Dừng thao tác, quay về sơ đồ |

**Lời dẫn giữa các bước:**

- Sang kiến trúc: “Để làm được việc đó, hệ thống dùng một bản thiết kế trung gian là AppSpec.”
- Sang demo: “Em minh họa bằng một app bán hàng được tạo trên cùng runtime.”
- Sau khi lưu: “Bản ghi này được lưu ở database và có thể mở lại; đây là phần vận hành của ứng dụng.”
- Sang quyền: “Khi nhiều người cùng dùng, cùng một app nhưng thao tác được cấp khác nhau.”
- Sang nâng cấp: “Khi nhu cầu đổi, hệ thống kiểm tra bản thiết kế mới với dữ liệu đang có trước khi áp dụng.”

Nếu chỉ dùng chế độ xem trước vai trò, phải gọi đúng là **xem trước giao diện**, không dùng nó làm bằng chứng đã đăng nhập bằng quyền khác.

### 5.5. Nếu có 10 phút

Giữ nguyên cấu trúc bài 5 phút, thêm thời gian cho:

- Một lượt tạo app trực tiếp nếu dịch vụ AI hoạt động ổn định, nhưng phải có điểm chuyển sang bản dự phòng.
- Một trường hợp bị từ chối đúng: VIEWER sửa dữ liệu, chốt đơn thiếu tồn hoặc yêu cầu không đạt điều kiện.
- Một lần áp dụng thay đổi cấu trúc và mở lại bản ghi cũ.
- Một slide dữ liệu/quyền và một slide kết quả kiểm thử có bằng chứng.

Không dùng thời gian tăng thêm để lần lượt mở mọi menu.

### 5.6. Demo có sự cố thì xử lý thế nào?

| Tình huống | Cách tiếp tục |
|---|---|
| AI chậm/quota lỗi | Nói rõ dịch vụ đang không phản hồi; mở app đã tạo sẵn và tiếp tục chứng minh runtime |
| Kết quả sinh chưa đúng nghiệp vụ | Chỉ rõ phần cần điều chỉnh, minh họa cơ chế kiểm tra/refine; không cố giải thích sai thành đúng |
| Database không kết nối | Chuyển sang ảnh/video dự phòng đã ghi, ghi rõ là bản ghi lại; không nói vừa lưu thành công |
| Gần hết giờ | Bỏ dashboard/public form phụ; giữ kiến trúc, một thao tác dữ liệu và điểm đóng góp |
| Bị ngắt để hỏi | Trả lời trực tiếp, rồi nối lại bằng “Em quay lại luồng sử dụng…” |

## 6. Câu hỏi vấn đáp mẫu và đáp án ngắn

Các câu dưới đây là câu luyện tập phù hợp với dự án, không phải thống kê xác suất xuất hiện.

### A. Bài toán và đóng góp

**1. Đề tài giải quyết vấn đề gì?**  
Giúp người hiểu nghiệp vụ tạo ứng dụng quản trị dữ liệu với ít công sức lập trình. Người dùng mô tả nhu cầu, hệ thống tạo cấu trúc, giao diện và cung cấp cơ chế vận hành trên nền tảng chung.

**2. Đối tượng sử dụng là ai?**  
Citizen Developer như chủ cửa hàng hoặc quản lý vận hành; cùng nhân viên và người xem được cấp quyền trong app. Đây là đối tượng người dùng, không phải một vai trò database riêng.

**3. Điểm khác với chỉ hỏi chatbot tạo một file JSON là gì?**  
Dự án có hợp đồng kiểm tra JSON, bộ runtime đọc được đặc tả, lưu dữ liệu, phân quyền và nâng cấp. JSON là bước trung gian để vận hành app.

**4. Phần nào là công sức triển khai của em?**  
Trình bày đúng phần thực tế mình làm: thiết kế hợp đồng/pipeline, nối AI với runtime, xử lý dữ liệu, quyền và nghiệp vụ. Gemini là mô hình có sẵn; thư viện cung cấp nền tảng. Không nhận huấn luyện mô hình hoặc tự xây toàn bộ thư viện.

**5. Có tốt hơn mọi nền tảng low-code khác không?**  
Không đủ căn cứ để kết luận nếu chưa có đối sánh. Có thể nêu mục tiêu thiết kế của dự án và minh họa bằng các kịch bản đã thử; so sánh định lượng cần cùng tiêu chí và dữ liệu đo.

### B. Kiến trúc và dữ liệu

**6. Schema-driven nghĩa là gì?**  
Giao diện và quy tắc được quyết định bởi metadata trong schema. Ví dụ một field số dùng thành phần nhập số và quy tắc giới hạn tương ứng.

**7. AI sinh mã nguồn hay sinh gì?**  
AI sinh AppSpec JSON. React component, Server Actions và các phép xử lý hợp lệ đã được lập trình sẵn trong nền tảng.

**8. AppSpec khác record ở đâu?**  
AppSpec mô tả trường “Tên khách” và “Điện thoại”; record chứa tên và số điện thoại của một khách cụ thể. Thiết kế và dữ liệu được lưu riêng ở hai model nghiệp vụ.

**9. Vì sao chỉ dùng hai bảng nghiệp vụ?**  
Để app có cấu trúc khác nhau vẫn dùng chung mô hình lưu trữ, không phải tạo bảng SQL cho mỗi entity mới. Đổi lại, validation và quan hệ động cần được xử lý ở ứng dụng.

**10. Quan hệ giữa hai entity lưu thế nào?**  
Field lưu ID record liên kết; metadata chỉ entity đích và trường hiển thị. Server kiểm tra tham chiếu theo logic hiện có; không có khóa ngoại SQL riêng cho từng field động.

**11. Vì sao cần cả TypeScript và Zod?**  
TypeScript kiểm tra kiểu khi phát triển; Zod kiểm tra dữ liệu thực tế từ AI hoặc người dùng lúc chạy. TypeScript không bảo đảm một phản hồi API bất kỳ đúng cấu trúc.

**12. App mới có cần deploy riêng không?**  
Không. AppSpec và record mới được lưu trong nền tảng, rồi runtime chung đọc để hiển thị theo URL app.

**13. Muốn có loại field hoàn toàn mới thì làm sao?**  
Phải mở rộng hợp đồng chung, renderer, validation và xử lý server liên quan, đồng thời giữ tương thích dữ liệu cũ. Chỉ thêm tên field vào prompt chưa đủ.

### C. AI và chất lượng đầu ra

**14. Vì sao chọn Gemini?**  
Đây là nhà cung cấp được tích hợp qua Google provider của AI SDK để sinh nội dung theo yêu cầu. Nếu chưa có phép so sánh, không khẳng định nó chính xác nhất hoặc rẻ nhất; nêu tiêu chí cần đo như độ trễ, chi phí và tỷ lệ đầu ra hợp lệ.

**15. AI trả JSON sai thì sao?**  
Helper parse và kiểm tra Zod; có bước chuẩn hóa/ngữ nghĩa theo luồng. Helper sinh AppSpec cho phép thử lại một lần với lỗi phù hợp, sau đó trả lỗi nếu vẫn không hợp lệ.

**16. Đúng schema có chắc đúng nghiệp vụ không?**  
Không. Schema kiểm tra hợp đồng kỹ thuật, còn yêu cầu có thể bị hiểu sai hoặc thiếu thông tin. Cần kiểm tra ngữ nghĩa, quy tắc và dùng thử kịch bản thực tế.

**17. Không có AI thì app còn dùng được không?**  
App đã lưu vẫn dùng runtime và database để CRUD. Các chức năng tạo sinh/tư vấn cần API AI sẽ bị ảnh hưởng; tạo app từ mẫu hợp lệ không cần lượt sinh AI.

**18. AI có đọc trực tiếp database không?**  
Không tự truy cập database. Server chuẩn bị ngữ cảnh để gọi API; tùy chức năng có thể gửi AppSpec hoặc dữ liệu cần thiết. Nhận xét dashboard nhận số liệu tổng hợp, không tự chạy SQL.

**19. Dashboard và phát hiện chất lượng dữ liệu có dùng AI không?**  
Tính chỉ số, biểu đồ và cảnh báo quy tắc dùng logic phần mềm. AI chỉ viết nhận xét từ aggregate khi người dùng yêu cầu.

**20. Copilot khác refine thế nào?**  
Refine yêu cầu một AppSpec cập nhật rồi kiểm tra trước khi lưu. Copilot có thể giải thích hoặc tạo danh sách thao tác với preview; quản trị viên duyệt rồi server kiểm tra lại và áp dụng.

**21. Làm sao tránh prompt khiến AI phá hệ thống?**  
Giới hạn đầu ra bằng hợp đồng, không thực thi mã tự do, kiểm tra quyền và dữ liệu ở server. Prompt không phải hàng rào duy nhất; các kiểm tra hiện có vẫn cần được đánh giá thêm, không thể khẳng định chống được mọi tấn công.

### D. Quyền, bảo mật và nâng cấp

**22. SUPER_ADMIN khác OWNER thế nào?**  
SUPER_ADMIN là quyền toàn nền tảng. OWNER thuộc một app; RBAC chung xem SUPER_ADMIN như OWNER khi kiểm tra quyền app.

**23. ADMIN có xóa app không? EDITOR có đổi cấu trúc không?**  
Xóa app yêu cầu OWNER hoặc quyền SUPER_ADMIN tương ứng. Đổi cấu trúc qua refine/Copilot yêu cầu tối thiểu ADMIN; EDITOR tập trung thao tác dữ liệu và hành động được cấp.

**24. Nếu người dùng tự gọi action thay vì bấm nút thì sao?**  
Server vẫn kiểm tra phiên, vai trò và phạm vi/ràng buộc đã được tích hợp. Tuy nhiên có những cờ chỉ áp dụng ở UI; cần nêu đúng giới hạn tại phần 7.

**25. Làm sao giữ dữ liệu khi thêm hoặc sửa trường?**  
Giữ định danh, so sánh đặc tả trước/sau với dữ liệu hiện có và chặn thay đổi không tương thích. Snapshot lưu cấu trúc trước thay đổi ở các luồng hỗ trợ.

**26. Khôi phục AppSpec có lấy lại record bị xóa không?**  
Không. Đây là khôi phục cấu trúc/cấu hình, không phải backup toàn bộ dữ liệu nghiệp vụ.

**27. Public form khác portal thế nào?**  
Public form cho khách gửi các trường được công khai mà không cần tài khoản. Portal cho người có tài khoản tham gia app với VIEWER/EDITOR và dùng trong phạm vi được cấp.

**28. Có mã mời hoặc đúng tên miền email là đã xác minh người dùng chưa?**  
Đó là điều kiện tham gia đang được kiểm tra. Kiểm tra tên miền email hiện chưa chứng minh quyền sở hữu email bằng bước xác minh gửi thư.

### E. Nghiệp vụ, kiểm thử và mở rộng

**29. Kéo Kanban có tương đương quy trình phê duyệt đầy đủ không?**  
Không. Kanban hiện kiểm tra cặp trạng thái ở giao diện. Với quy tắc bắt buộc về vai trò và điều kiện, cần hành động nghiệp vụ được server thực thi; chưa mô tả workflow như một hệ BPM hoàn chỉnh.

**30. Hai người cùng chốt một đơn có trừ kho hai lần không?**  
Luồng chốt kho có transaction, kiểm tra phiên bản và dấu ghi nhận chốt để hạn chế chạy lặp. Kết luận này áp dụng cho luồng đó; không suy rộng mọi CRUD đều có cùng bảo vệ đồng thời.

**31. Transaction để làm gì?**  
Đảm bảo các thay đổi liên quan cùng thành công hoặc cùng hủy. Ví dụ chốt đơn không được ghi nhận thành công trong khi cập nhật tồn kho thất bại.

**32. Hệ thống chịu được bao nhiêu người dùng?**  
Chỉ trả số đã đo. Nếu chưa kiểm thử tải, nói rõ chưa kết luận được; nêu thiết kế index, phân trang và các điểm cần đo, không lấy số giới hạn truy vấn làm số người dùng đồng thời.

**33. Em kiểm thử thế nào?**  
Nêu kiểm tra kiểu, lint, unit test và các action được mock; minh họa một test quyền bị từ chối hoặc tương thích schema. Chỉ báo số test/kết quả có log kiểm chứng, phân biệt kiểm thử tự động với demo tích hợp.

**34. Làm sao đánh giá chất lượng AI?**  
Chuẩn bị bộ yêu cầu có tiêu chí mong đợi, đo tỷ lệ JSON hợp lệ, đúng entity/quan hệ, dùng được nghiệp vụ, số lần sửa, độ trễ và chi phí. Nếu chưa thực hiện, trình bày đây là phương pháp đề xuất, không phải kết quả đã có.

**35. Hạn chế lớn nhất và ưu tiên cải tiến là gì?**  
Chọn theo góc hỏi: giới hạn biểu đạt của runtime; validation/quyền chưa đồng đều; hoặc quy mô thống kê. Nêu một hạn chế cụ thể và cách cải tiến tương ứng, thay vì kể hàng loạt hướng phát triển không liên quan.

## 7. Các câu dễ bị hỏi tiếp: phải phân biệt thật rõ

| Không nên khẳng định | Cách nói đúng hiện trạng |
|---|---|
| “AI tạo được mọi loại phần mềm” | AI tạo cấu hình trong phạm vi schema/runtime hỗ trợ |
| “Toàn hệ thống chỉ có hai bảng” | Hai bảng nghiệp vụ động, ngoài ra có tài khoản và membership |
| “Zod bảo đảm đúng nghiệp vụ” | Zod kiểm tra hợp đồng; ngữ nghĩa và yêu cầu thực tế cần kiểm tra thêm |
| “Mọi CRUD đều validation đầy đủ ở server” | Một số nhánh chung chưa áp toàn bộ field Zod; có kiểm tra riêng ở các luồng đã tích hợp |
| “Ẩn nút xóa là đã khóa quyền xóa” | `editorCanDelete` hiện dùng ở UI, action xóa chưa cưỡng chế cờ này |
| “Có `viewerCanExport` là đã chặn export” | Cờ có trong schema, chưa thấy được dùng để chặn xuất |
| “Workflow luôn kiểm tra vai trò trên server” | `canTransition` dùng tại Kanban; hành động nghiệp vụ có kiểm tra server riêng |
| “Đã triển khai PostgreSQL RLS” | Phạm vi record hiện được server chuyển thành điều kiện Prisma |
| “Dashboard luôn tính toàn bộ dữ liệu” | Dashboard tính từ records đã tải; cần chú ý giới hạn truy vấn |
| “AI không nhận dữ liệu nào của app” | Tùy tính năng, server có gửi ngữ cảnh; cần đánh giá dữ liệu gửi ra ngoài |
| “Mời thành viên là gửi email” | Hiện gán membership theo email tài khoản đã tồn tại |
| “Có quyền app thì mọi tệp cũng riêng tư” | Dịch vụ lưu hiện trả URL công khai; quyền tệp cần cơ chế riêng |
| “Khôi phục phiên bản là khôi phục toàn bộ database” | Snapshot hiện khôi phục AppSpec khi còn tương thích |
| “Rate limit dùng chung mọi máy chủ” | Bộ đếm nằm trong bộ nhớ mỗi tiến trình/instance |
| “Chống trùng public form là unique tuyệt đối” | Kiểm tra hiện chưa là ràng buộc unique động nguyên tử của database |
| “Test đã chứng minh an toàn và mở rộng vô hạn” | Test chứng minh các tình huống được kiểm tra; cần đo tải và đánh giá bổ sung |

Không cần đưa toàn bộ bảng này vào bài giới thiệu. Đây là phần phải hiểu để không trả lời vượt bằng chứng khi hội đồng hỏi sâu.

## 8. Bộ tự kiểm tra và chuẩn bị cuối cùng

### 8.1. Mười câu tự vấn đáp không nhìn tài liệu

1. Dự án giúp ai và giải quyết việc gì trong hai câu?
2. Vẽ luồng tạo app và chỉ đúng chỗ AI tham gia?
3. Vẽ riêng luồng mở lại app, không đi qua AI?
4. Phân biệt AppSpec, entity, field và record bằng một ví dụ?
5. Vì sao JSONB; đánh đổi lớn nhất là gì?
6. Ai được đổi cấu trúc, nhập dữ liệu và xóa app?
7. AI sai JSON khác AI hiểu sai nghiệp vụ thế nào?
8. Một record đi từ form xuống database qua các kiểm tra nào?
9. Chứng minh một thay đổi cấu trúc vẫn đọc được dữ liệu cũ thế nào?
10. Nêu hai hạn chế thực tế và cách cải tiến có liên quan?

Mỗi câu: **2 điểm** nếu giải thích được và có ví dụ; **1 điểm** nếu mới nói được ý chính; **0 điểm** nếu phải nhìn tài liệu. Đây chỉ là thang tự ôn, không phải tiêu chí chấm của hội đồng. Ưu tiên học lại mọi câu 0 điểm trước khi ôn thêm tính năng phụ.

### 8.2. Chuẩn bị bản demo

- Một app đúng kịch bản, có dữ liệu ngắn gọn, dễ nhìn và không chứa thông tin nhạy cảm thực tế.
- Hai tài khoản sẵn có với quyền phù hợp; phân biệt rõ tài khoản thật và chế độ xem trước.
- Một prompt, một bản ghi mẫu, một thao tác nghiệp vụ và một thay đổi cấu trúc đã tập trước.
- Một tình huống bị từ chối đúng để giải thích kiểm tra quyền/điều kiện.
- Ảnh hoặc video dự phòng; khi dùng phải nói rõ là dữ liệu chuẩn bị hoặc bản ghi lại.
- Kết quả kiểm thử/đo lường định dùng trên slide có bằng chứng tương ứng.
- Giao diện mở sẵn ở vị trí cần demo, tắt thông báo riêng tư và không mở file chứa bí mật cấu hình.

### 8.3. Trước khi bắt đầu nói

Chọn đúng bản 3/5/10 phút. Giữ một nghiệp vụ và ba thông điệp. Khi thao tác, nói **người dùng đang làm gì và kết quả có ý nghĩa gì**; chỉ mở code hoặc giải thích tên hàm khi câu hỏi cần đến.

Kết thúc bài giới thiệu có thể dùng câu:

> “Qua ví dụ vừa rồi, hệ thống đã nối được mô tả nhu cầu với một ứng dụng có thể nhập và lưu dữ liệu, phân quyền sử dụng và nâng cấp cấu trúc có kiểm tra. Phạm vi đồ án hiện tập trung vào ứng dụng quản trị theo các thành phần mà nền tảng hỗ trợ.”
