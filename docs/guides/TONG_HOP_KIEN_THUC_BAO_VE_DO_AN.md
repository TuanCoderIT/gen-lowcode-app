# GenLCDP — Tài liệu kiến thức cốt lõi phục vụ bảo vệ đồ án

> Đối tượng đọc: hội đồng, người mới tìm hiểu và người thuyết trình đồ án.  
> Nội dung được đối chiếu với mã nguồn tại workspace ngày 18/12/2026. Những giới hạn triển khai được nêu riêng ở mục 12 để phân biệt khả năng hiện có với hướng phát triển.

## Mục lục

1. [Dự án giải quyết vấn đề gì?](#1-dự-án-giải-quyết-vấn-đề-gì)
2. [Các khái niệm cần hiểu](#2-các-khái-niệm-cần-hiểu)
3. [Kiến trúc và công nghệ](#3-kiến-trúc-và-công-nghệ)
4. [Dữ liệu được tổ chức như thế nào?](#4-dữ-liệu-được-tổ-chức-như-thế-nào)
5. [Ai sử dụng và có quyền gì?](#5-ai-sử-dụng-và-có-quyền-gì)
6. [Luồng từ đăng nhập đến ứng dụng hoàn chỉnh](#6-luồng-từ-đăng-nhập-đến-ứng-dụng-hoàn-chỉnh)
7. [Các chức năng chính](#7-các-chức-năng-chính)
8. [AI nằm ở đâu, làm gì?](#8-ai-nằm-ở-đâu-làm-gì)
9. [Quy trình nghiệp vụ điển hình](#9-quy-trình-nghiệp-vụ-điển-hình)
10. [Bảo mật và bảo toàn dữ liệu](#10-bảo-mật-và-bảo-toàn-dữ-liệu)
11. [Vận hành và kiểm thử](#11-vận-hành-và-kiểm-thử)
12. [Giới hạn và hướng phát triển](#12-giới-hạn-và-hướng-phát-triển)
13. [Kịch bản trình diễn](#13-kịch-bản-trình-diễn)
14. [Câu hỏi bảo vệ thường gặp](#14-câu-hỏi-bảo-vệ-thường-gặp)
15. [Bản đồ mã nguồn để tra cứu](#15-bản-đồ-mã-nguồn-để-tra-cứu)

## 1. Dự án giải quyết vấn đề gì?

**GenLCDP là nền tảng tạo và vận hành ứng dụng quản trị dữ liệu bằng mô tả ngôn ngữ tự nhiên.** Người dùng có thể mô tả nhu cầu như “Tôi cần quản lý khách hàng, sản phẩm và đơn hàng”, sau đó nhận được một ứng dụng có biểu mẫu, bảng dữ liệu và các chế độ xem phù hợp.

Đối tượng chính là **Citizen Developer**: người hiểu công việc nghiệp vụ nhưng không nhất thiết biết lập trình, chẳng hạn chủ cửa hàng, nhân viên vận hành hoặc quản lý trung tâm đào tạo.

Thông thường, để có phần mềm riêng, người dùng phải trao đổi với lập trình viên, thiết kế cơ sở dữ liệu, xây giao diện rồi triển khai. GenLCDP rút ngắn quá trình này bằng một bản thiết kế dữ liệu dùng chung và bộ giao diện động đã được lập trình sẵn.

Điểm cần nhớ khi thuyết trình:

> Người dùng mô tả nhu cầu → AI tạo bản đặc tả ứng dụng → hệ thống kiểm tra bản đặc tả → bộ máy chạy ứng dụng dựng giao diện và xử lý dữ liệu.

Ứng dụng phù hợp với quản trị nội bộ và các nghiệp vụ có thể biểu diễn bằng dữ liệu, biểu mẫu, trạng thái, quan hệ và hành động có điều kiện. Khả năng tạo ứng dụng phụ thuộc tập thành phần mà nền tảng hỗ trợ.

## 2. Các khái niệm cần hiểu

| Khái niệm | Giải thích dễ hiểu | Ví dụ |
|---|---|---|
| Low-code | Tạo phần mềm với ít thao tác lập trình thủ công | Chọn mẫu hoặc nhập yêu cầu để có app |
| Generative AI | AI tạo nội dung mới từ yêu cầu | Tạo cấu trúc quản lý đơn hàng |
| Prompt | Mô tả người dùng gửi cho AI | “Quản lý khách hàng và lịch hẹn” |
| AppSpec | Bản đặc tả, tức bản thiết kế của ứng dụng dưới dạng JSON | Tên app, bảng dữ liệu, trường nhập, quy tắc |
| Metadata | Dữ liệu mô tả cách dữ liệu khác được tổ chức và hiển thị | Trường “Số điện thoại” dùng ô nhập điện thoại |
| Entity | Một loại đối tượng nghiệp vụ, hiển thị như bảng logic | Khách hàng, Sản phẩm, Đơn hàng |
| Field | Một thuộc tính của đối tượng | Tên khách, số điện thoại |
| Record | Một bản ghi cụ thể | Một khách hàng tên Nguyễn Văn An |
| Runtime Engine | Bộ máy đọc bản thiết kế và dựng ứng dụng khi chạy | DynamicForm dựng form từ danh sách field |
| CRUD | Tạo, đọc, sửa, xóa dữ liệu | Thêm hoặc cập nhật khách hàng |
| Validation | Kiểm tra cấu trúc và giá trị có hợp lệ không | Số lượng phải là số và không âm |
| RBAC | Phân quyền theo vai trò | Người xem không được sửa dữ liệu |
| JSONB | Kiểu lưu trữ JSON của PostgreSQL, hỗ trợ truy vấn và đánh chỉ mục | Các app có tập trường khác nhau vẫn dùng cùng bảng |
| Server Action | Hàm chạy ở máy chủ được giao diện gọi để thực hiện thao tác | Kiểm tra quyền rồi lưu đơn hàng |
| Webhook | Gửi thông báo HTTP sang một hệ thống khác khi có sự kiện | Thông báo có khách gửi form mới |

**Phân biệt nền tảng và ứng dụng:** GenLCDP là hệ thống chung. “Quản lý bán hàng cửa hàng A” và “Quản lý trung tâm B” là hai ứng dụng được tạo bên trong hệ thống đó.

## 3. Kiến trúc và công nghệ

### 3.1. Nguyên lý schema-driven

Kiến trúc cốt lõi là **schema-driven**, nghĩa là bản đặc tả quyết định ứng dụng có dữ liệu gì và hiển thị ra sao.

```mermaid
flowchart TD
    U[Người dùng trên trình duyệt] --> UI[Giao diện Next.js và React]
    UI --> SA[Server Actions: xác thực, phân quyền, nghiệp vụ]
    SA --> AI[Google Gemini qua Vercel AI SDK]
    AI --> V[Parse JSON, Zod, kiểm tra ngữ nghĩa]
    V --> DB[(PostgreSQL qua Prisma)]
    SA --> DB
    DB --> SPEC[AppSpec và dữ liệu được phép đọc]
    SPEC --> RT[Runtime Engine]
    RT --> FORM[Form động]
    RT --> TABLE[Bảng dữ liệu]
    RT --> VIEWS[Dashboard, Kanban, lịch]
    SA --> FILE[Kho lưu trữ tệp]
    SA --> WH[Webhook nếu có cấu hình]
```

Nhánh AI được sử dụng khi người dùng yêu cầu tính năng AI. Việc mở ứng dụng đã lưu, nhập dữ liệu và xem bảng không cần gọi AI.

**AI tạo JSON AppSpec; hệ thống không sinh và thực thi mã TypeScript, React hoặc SQL tùy ý từ prompt.** Các thành phần giao diện, bộ xử lý nghiệp vụ và truy cập dữ liệu đều là mã có sẵn trong dự án.

### 3.2. Các lớp chính

| Lớp | Trách nhiệm | Thư mục tiêu biểu |
|---|---|---|
| Trang và điều hướng | Trang chủ, đăng nhập, trang app, chia sẻ, portal, quản trị | `app/` |
| Giao diện động | Dựng form, bảng, biểu đồ; tiếp nhận thao tác | `components/dynamic/` |
| Hợp đồng dữ liệu và logic dùng chung | Định nghĩa AppSpec, validation, quan hệ, so sánh phiên bản | `lib/`, `types/` |
| Điều phối phía máy chủ | Kiểm tra quyền, gọi AI, CRUD, cấu hình app | `server/actions/` |
| Dịch vụ nghiệp vụ và bảo mật | Phiên đăng nhập, RBAC, lịch, tồn kho, lưu tệp, audit | `server/security/`, `server/services/` |
| Lưu trữ | Prisma kết nối PostgreSQL; lưu đặc tả, dữ liệu và thành viên | `prisma/`, `server/db/` |

Đây là một ứng dụng Next.js tích hợp giao diện và xử lý máy chủ trong cùng dự án. Các module được phân chia theo trách nhiệm; dự án không triển khai thành tập microservice độc lập.

### 3.3. Công nghệ và lý do sử dụng

| Công nghệ | Vai trò trong dự án |
|---|---|
| Next.js 15, App Router | Điều hướng, render phía máy chủ, Server Actions và API route |
| React 19 | Giao diện tương tác và thành phần động |
| TypeScript | Phát hiện sai kiểu dữ liệu khi phát triển |
| Zod | Kiểm tra dữ liệu thực tế lúc chạy, bao gồm đầu ra AI |
| React Hook Form | Quản lý giá trị, lỗi và gửi biểu mẫu |
| PostgreSQL + Prisma ORM | Lưu dữ liệu, truy vấn và giao dịch cơ sở dữ liệu |
| NextAuth v5 + bcrypt | Xác thực bằng email/mật khẩu, phiên JWT, băm mật khẩu |
| Vercel AI SDK + Google Gemini | Gọi mô hình AI từ máy chủ |
| Tailwind CSS 4, shadcn/ui, Radix UI | Giao diện và các thành phần dùng lại |
| TanStack Table, Recharts | Bảng dữ liệu, biểu đồ thống kê |
| SheetJS | Đọc dữ liệu Excel/CSV cho chức năng nhập |
| Supabase Storage | Lưu tệp khi được cấu hình; cơ sở dữ liệu có thể dùng PostgreSQL trên Supabase |
| Vitest | Kiểm thử logic và các action với dữ liệu giả lập |

TypeScript bảo vệ ở thời điểm phát triển; Zod kiểm tra đầu vào thực tế. Hai công cụ bổ sung cho nhau vì dữ liệu từ AI hoặc trình duyệt vẫn có thể sai dù mã nguồn biên dịch thành công.

## 4. Dữ liệu được tổ chức như thế nào?

### 4.1. Hai bảng nghiệp vụ dùng chung

**`AppDefinition` — lưu bản thiết kế ứng dụng.** Mỗi app có `appId`, tên, mô tả, chủ sở hữu và cột `spec` chứa toàn bộ AppSpec JSON.

**`AppDataRecord` — lưu các bản ghi của ứng dụng.** Mỗi bản ghi có `id`, `appId`, `entityName`, dữ liệu JSONB, người tạo/người sửa và thời gian.

Ngoài hai bảng nghiệp vụ, dự án có **`User`** để lưu tài khoản và **`AppMember`** để gắn tài khoản với vai trò trong từng app. Vì vậy, “hai bảng nghiệp vụ” không có nghĩa toàn cơ sở dữ liệu chỉ có hai bảng.

```mermaid
erDiagram
    User ||--o{ AppDefinition : "so huu"
    User ||--o{ AppMember : "tham gia"
    AppDefinition ||--o{ AppMember : "co thanh vien"
    AppDefinition ||--o{ AppDataRecord : "chua du lieu"
```

Ví dụ dữ liệu lưu trong `AppDataRecord`:

```json
{
  "appId": "app_ban_hang",
  "entityName": "Customer",
  "data": {
    "full_name": "Nguyễn Văn An",
    "phone_number": "0901234567"
  }
}
```

Ứng dụng khác có thể lưu `Student` với các trường khác nhưng vẫn sử dụng cùng bảng vật lý. `appId` phân biệt ứng dụng; `entityName` phân biệt loại dữ liệu trong ứng dụng.

### 4.2. AppSpec chứa gì?

| Nhóm | Thông tin |
|---|---|
| Nhận diện | `appId`, `appName`, `description`, `version`, `workspaceId` |
| Giao diện | Chủ đề màu, nhãn, trường hiện trên bảng, định dạng tiền/ngày |
| Dữ liệu | Danh sách entity và field, kiểu dữ liệu, thành phần nhập, lựa chọn |
| Quy tắc nhập | Bắt buộc, giới hạn giá trị/độ dài, mẫu kiểm tra, điều kiện hiển thị |
| Quan hệ | Entity đích và trường dùng để hiển thị bản ghi liên kết |
| Vận hành | Chế độ xem đã lưu, workflow, hành động nghiệp vụ |
| Nghiệp vụ mở rộng | Dòng hàng, công thức, mẫu in, đặt lịch, quyền theo nhóm |
| Truy cập | Cấu hình quyền, phạm vi bản ghi, tên gọi vai trò |
| Chia sẻ | Public form, portal người dùng cuối, URL webhook |

`tableName` trong metadata là tên mô tả bảng logic. Tạo entity mới không tạo một bảng SQL mới tương ứng. `workspaceId` cũng không tự tạo một cơ sở dữ liệu hay một hệ phân quyền workspace riêng.

### 4.3. Quan hệ và dữ liệu hệ thống

Quan hệ giữa các entity thường lưu ID bản ghi được chọn trong JSONB. Runtime tra metadata để hiển thị tên thay cho ID; máy chủ kiểm tra bản ghi liên kết và chặn xóa khi còn tham chiếu theo logic hiện có. Đây là kiểm tra ở lớp ứng dụng, khác với khóa ngoại SQL riêng cho từng trường nghiệp vụ.

Nhật ký thao tác và lịch sử AppSpec dùng các entity nội bộ như `__system_audit`, `__spec_history` trong `AppDataRecord`. CRUD thông thường chặn thao tác trực tiếp lên entity bắt đầu bằng `__`.

### 4.4. Lợi ích và đánh đổi

Thiết kế JSONB cho phép nhiều app có cấu trúc khác nhau mà không phải chạy migration mỗi lần người dùng thêm trường. Đổi lại, việc kiểm tra kiểu dữ liệu, quan hệ và quy tắc nghiệp vụ cần được thực hiện rõ ràng ở phần mềm; báo cáo phức tạp và tối ưu truy vấn cũng cần nhiều công sức hơn thiết kế bảng chuyên biệt.

## 5. Ai sử dụng và có quyền gì?

### 5.1. Hai tầng phân quyền

**Tầng nền tảng:**

| Vai trò | Phạm vi |
|---|---|
| `SUPER_ADMIN` | Quản trị toàn hệ thống: thống kê, danh sách tài khoản, đổi quyền nền tảng, quản lý/xóa người dùng và app theo các ràng buộc của action. Khi kiểm tra quyền app qua RBAC, được xem như `OWNER`. |
| `USER` | Tài khoản thông thường: tạo app của mình và dùng những app được tham gia. Không tự có quyền với app của người khác. |

**Tầng ứng dụng:** thứ bậc `OWNER > ADMIN > EDITOR > VIEWER`.

| Vai trò | Ý nghĩa nghiệp vụ |
|---|---|
| `OWNER` | Người sở hữu ứng dụng, thường là người tạo; có quyền quản trị và xóa app |
| `ADMIN` | Người được giao cấu hình, nâng cấp và quản lý app, thành viên |
| `EDITOR` | Người thao tác nghiệp vụ, nhập và cập nhật dữ liệu |
| `VIEWER` | Người đọc dữ liệu trong phạm vi được phép |

Một người có thể là OWNER ở app bán hàng, EDITOR ở app kho và VIEWER ở app báo cáo. Citizen Developer là cách gọi đối tượng sử dụng; đây không phải một enum quyền riêng trong cơ sở dữ liệu.

### 5.2. Ma trận quyền cốt lõi

Các ô “Có” vẫn chịu giới hạn phạm vi bản ghi, nhóm, trạng thái và điều kiện nghiệp vụ khi được cấu hình.

| Thao tác | OWNER | ADMIN | EDITOR | VIEWER |
|---|:---:|:---:|:---:|:---:|
| Mở app, đọc dữ liệu được cấp quyền | Có | Có | Có | Có |
| Tạo/sửa bản ghi | Có | Có | Có | Không |
| Xóa bản ghi qua action hiện tại | Có | Có | Có* | Không |
| Nhập Excel/CSV | Có | Có | Có | Không |
| Sinh dữ liệu mẫu bằng AI | Có | Có | Có | Không |
| Yêu cầu AI nhận xét số liệu tổng hợp | Có | Có | Có | Có |
| Lưu/xóa/đặt mặc định chế độ xem | Có | Có | Có | Không |
| Refine, App Copilot, cố vấn schema và UX | Có | Có | Không | Không |
| Cấu hình public form, portal, workflow, nghiệp vụ, lịch, mẫu in, nhóm | Có | Có | Không | Không |
| Mời, đổi vai trò, xóa thành viên không phải OWNER | Có | Có | Không | Không |
| Xóa ứng dụng | Có | Không | Không | Không |

\* Giao diện có thể ẩn quyền xóa của EDITOR bằng `editorCanDelete: false`; action xóa hiện kiểm tra tối thiểu EDITOR và các ràng buộc dữ liệu, chưa kiểm tra cờ này. Không mô tả cờ đó như một hàng rào bảo mật phía máy chủ đã hoàn chỉnh.

Một hành động nghiệp vụ như “Duyệt đơn” còn có `minimumRole` riêng. EDITOR có quyền sửa dữ liệu không đồng nghĩa được chạy mọi hành động. OWNER không được thay vai trò hoặc xóa khỏi app bằng chức năng quản lý thành viên thông thường; chức năng mời chỉ gán ADMIN, EDITOR hoặc VIEWER.

### 5.3. Quyền trên từng bản ghi

Ngoài vai trò chung, app có thể cấu hình:

- **Theo người tạo:** EDITOR/VIEWER chỉ đọc hoặc thao tác bản ghi do chính mình tạo, tùy phạm vi.
- **Theo người được giao:** chỉ thấy hoặc xử lý bản ghi có trường phân công trỏ đến tài khoản mình.
- **Theo nhóm/lớp:** chỉ đọc dữ liệu của nhóm đã được ghi danh; có thể áp dụng hạn chế cho EDITOR theo cấu hình.
- **Bảng ghi danh:** chỉ quản trị viên được thay đổi để người dùng không tự cấp quyền nhóm.

Các phạm vi này được phối hợp khi máy chủ tạo điều kiện truy vấn. OWNER/ADMIN có phạm vi quản trị rộng hơn. “Bảng được phép đọc chung” trong cấu hình phạm vi không đồng nghĩa công khai dữ liệu ra Internet.

### 5.4. Khách và người dùng qua portal

**Khách gửi public form:** không cần tài khoản; chỉ nhập trường được công khai và gửi dữ liệu. Link public form không cấp quyền vào toàn bộ app hay xem danh sách dữ liệu nội bộ. Có thể được đọc ID và nhãn cần thiết cho ô chọn liên kết công khai.

**Người dùng portal:** có tài khoản; tham gia app qua cổng `/portal/[appId]` khi quản trị viên mở. Cổng có thể yêu cầu tên miền email hoặc mã mời và chỉ tự cấp VIEWER/EDITOR. Sau khi tham gia, họ chịu cùng cơ chế phân quyền app và bản ghi.

**Xem trước vai trò:** thanh đổi chế độ ở giao diện giúp kiểm tra trải nghiệm từng vai trò. Thao tác này không thay tư cách thành viên thực tế hoặc nâng quyền tại máy chủ.

## 6. Luồng từ đăng nhập đến ứng dụng hoàn chỉnh

### 6.1. Bước 1 — Đăng ký và đăng nhập

1. Người dùng mở trang chủ, chọn đăng ký nếu chưa có tài khoản.
2. Máy chủ kiểm tra họ tên, email, mật khẩu, email trùng và giới hạn số lần đăng ký theo IP.
3. Mật khẩu được băm bằng bcrypt trước khi lưu vào `User`.
4. Luồng đăng ký thông thường hiện cấp SUPER_ADMIN cho tài khoản đầu tiên khi cơ sở dữ liệu chưa có người dùng; các tài khoản tiếp theo là USER. Đây là cơ chế khởi tạo cần nắm khi chuẩn bị môi trường demo.
5. Khi đăng nhập, NextAuth chuẩn hóa email, tìm người dùng và so sánh mật khẩu với bản băm.
6. Đăng nhập thành công tạo phiên theo chiến lược JWT; cấu hình hiện đặt thời hạn tối đa 7 ngày.
7. Người dùng được chuyển đến trang phù hợp hoặc quay lại đường dẫn ban đầu. Trang chủ hiển thị những app họ sở hữu hoặc tham gia; SUPER_ADMIN có góc nhìn quản trị rộng hơn.

Middleware bảo vệ `/admin`, `/app/...`, `/profile`. Các action vẫn phải kiểm tra quyền riêng; chỉ chặn đường dẫn là chưa đủ bảo vệ thao tác dữ liệu.

### 6.2. Bước 2 — Chọn cách tạo ứng dụng

| Cách | Phù hợp khi | Có gọi AI? |
|---|---|---|
| Nhập mô tả trực tiếp | Đã xác định nhu cầu | Có |
| Hội thoại phân tích yêu cầu | Cần làm rõ đối tượng, trường và quy trình trước khi tạo | Có |
| Chọn mẫu có sẵn | Muốn bắt đầu từ cấu trúc chuẩn | Việc tạo từ mẫu không cần AI; sinh dữ liệu mẫu là chức năng AI riêng |
| Tạo kịch bản demo | Muốn nhanh có app và dữ liệu trình diễn | Có |

Prompt nên nêu rõ người dùng, đối tượng dữ liệu, trường quan trọng, quan hệ và thao tác. Ví dụ: “Tạo app quản lý bán hàng gồm khách hàng, sản phẩm và đơn hàng. Đơn có danh sách sản phẩm, số lượng, đơn giá, tổng tiền; quản lý có thể chốt đơn để trừ kho.”

### 6.3. Bước 3 — AI tạo bản thiết kế và máy chủ kiểm tra

Đối với luồng tạo từ prompt:

1. `generateAppAction` xác nhận đã đăng nhập và còn lượt AI.
2. Máy chủ xây prompt gồm yêu cầu nghiệp vụ và hợp đồng AppSpec lấy từ schema dùng chung.
3. Gemini trả văn bản JSON mô tả app, các entity, field và metadata liên quan.
4. `parseAppSpecText` parse một tài liệu JSON hoàn chỉnh; cũng chấp nhận một khối code fence JSON bao ngoài.
5. Zod kiểm tra cấu trúc, kiểu dữ liệu, enum và áp dụng mặc định.
6. Hệ thống chuẩn hóa cấu trúc, quan hệ và ngữ nghĩa; kiểm tra cấu hình nghiệp vụ, công thức, lịch, nhóm và mẫu in khi có.
7. Trường công khai của app AI mới được đặt về riêng tư; quản trị viên chủ động mở chia sẻ sau.
8. Nếu lỗi JSON, lỗi validation/ngữ nghĩa hoặc hết thời gian, helper sinh AppSpec cho phép thử thêm một lần. Với lỗi validation, lần sau nhận phản hồi lỗi để sửa.
9. Chỉ khi có AppSpec hợp lệ, máy chủ mới lưu app; nếu trùng `appId`, bổ sung hậu tố để phân biệt.
10. Ghi `ownerId` và membership OWNER cho người tạo, sau đó giao diện đưa người dùng vào app.

Mỗi lượt sinh AppSpec có giới hạn 60 giây, tối đa hai lần ở helper này. Đây là thời hạn kỹ thuật; không nên cam kết mọi yêu cầu đều hoàn tất trong vài giây.

### 6.4. Bước 4 — Runtime dựng ứng dụng

1. Trang `/app/[appId]` tải `AppDefinition`.
2. Máy chủ xác định người hiện tại có quyền với app không.
3. Đọc AppSpec, chọn entity đầu tiên được hiển thị và tải dữ liệu trong phạm vi cho phép.
4. `AppClientView` nhận đặc tả, dữ liệu ban đầu và vai trò thực tế.
5. `DynamicForm` đọc field để tạo ô nhập và dựng Zod runtime cho các trường đang hiển thị.
6. `DynamicTable` đọc metadata để tạo cột, tên cột và cách hiển thị giá trị.
7. Dashboard, Kanban hoặc lịch được dùng tùy dữ liệu và cấu hình.

Vì bộ renderer đã có sẵn, app mới có thể chạy ngay sau khi lưu đặc tả mà không phải biên dịch một dự án React riêng.

### 6.5. Bước 5 — Nhập và sử dụng dữ liệu

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant F as Form động
    participant A as Server Action
    participant D as PostgreSQL
    U->>F: Điền dữ liệu và bấm lưu
    F->>F: Kiểm tra trường và giá trị
    F->>A: Gửi appId, entity và dữ liệu
    A->>A: Kiểm tra phiên, vai trò, phạm vi và ràng buộc
    A->>D: Lưu dữ liệu qua Prisma
    A->>D: Ghi nhật ký thao tác
    A-->>F: Thành công hoặc lý do từ chối
    F-->>U: Cập nhật dữ liệu hiển thị
```

Các nhánh có nghiệp vụ, chứng từ và đặt lịch có thêm kiểm tra tương ứng tại máy chủ. Webhook được kích hoạt ở các luồng đã tích hợp khi app có cấu hình URL. CRUD thông thường không gọi AI.

### 6.6. Bước 6 — Chuẩn bị app để nhiều người cùng dùng

Chủ app hoặc quản trị viên kiểm tra lại nhãn, trường bắt buộc, lựa chọn, liên kết và quy tắc; thêm dữ liệu danh mục trước dữ liệu phụ thuộc; sau đó mời thành viên, phân quyền và phân công dữ liệu nếu cần.

Nếu cần nhận dữ liệu từ bên ngoài, họ chọn trường được công khai và mở public form. Nếu cần người dùng đăng nhập và dùng app lâu dài, họ cấu hình portal và phạm vi dữ liệu. Hai hình thức có mục đích khác nhau.

### 6.7. Bước 7 — Nâng cấp khi nhu cầu thay đổi

Quản trị viên có thể yêu cầu thêm trường/entity hoặc sửa cấu hình bằng refine, hoặc trao đổi với App Copilot để nhận đề xuất cụ thể. Trước khi lưu thay đổi, hệ thống đối chiếu dữ liệu cũ, chặn thay đổi gây mất khả năng đọc và lưu snapshot tại các luồng hỗ trợ lịch sử.

Ứng dụng hoàn chỉnh trong phạm vi đồ án gồm bản thiết kế hợp lệ, dữ liệu lưu bền vững, giao diện nhập/xem, người dùng được phân quyền và quy tắc nghiệp vụ cần thiết đã được kiểm tra.

## 7. Các chức năng chính

### 7.1. Tạo và quản lý ứng dụng

- Tạo từ ngôn ngữ tự nhiên, hội thoại yêu cầu, mẫu hoặc kịch bản demo.
- Xem và mở lại app đã tạo/tham gia.
- Nâng cấp cấu trúc bằng AI, khôi phục AppSpec phiên bản trước khi tương thích.
- Chủ sở hữu hoặc SUPER_ADMIN xóa app; quan hệ cascade xóa dữ liệu và membership liên quan.

### 7.2. Form động và trường nâng cao

Hỗ trợ văn bản, email, số, ngày, checkbox, select, nhiều lựa chọn, đoạn văn, tiền tệ, điện thoại, đánh giá, địa chỉ, tệp, chữ ký, VietQR, vị trí và danh sách dòng hàng.

Metadata điều khiển nhãn, gợi ý nhập, bắt buộc, giá trị mặc định, giới hạn và điều kiện hiển thị. Trường quan hệ cho phép chọn dữ liệu từ entity khác thay vì nhập ID thủ công.

VietQR hỗ trợ hiển thị/tạo nội dung thanh toán theo cấu hình; không đồng nghĩa đã tích hợp đối soát ngân hàng. Chữ ký vẽ là dữ liệu chữ ký trên form, không nên giới thiệu như chữ ký số có chứng thư.

### 7.3. Bảng, nhập/xuất và chế độ xem

- Tạo, đọc, sửa, xóa bản ghi theo quyền và ràng buộc.
- Tìm kiếm, sắp xếp, phân trang trên bảng.
- Wizard nhập Excel/CSV: đọc file, ghép cột, kiểm tra dữ liệu rồi lưu các dòng phù hợp.
- Xuất CSV/JSON từ dữ liệu đã tải ở giao diện.
- Lưu chế độ xem gồm entity, bộ lọc, cách sắp xếp, dạng xem và cấu hình mặc định.

Saved view được lưu trong AppSpec của app, không phải một bảng tùy chọn riêng cho từng tài khoản.

### 7.4. Dashboard, Kanban và chất lượng dữ liệu

**Dashboard:** tính chỉ số và dựng biểu đồ dựa trên trường số, tiền, ngày hoặc lựa chọn cùng tập record đã tải. Tính tổng và vẽ biểu đồ là logic phần mềm; AI chỉ viết nhận xét khi người dùng yêu cầu.

**Kanban:** hiển thị bản ghi theo các lựa chọn trạng thái và hỗ trợ kéo thả. Workflow mô tả các cặp chuyển trạng thái hợp lệ; khả năng hiển thị phụ thuộc có trường Select phù hợp.

**Trung tâm chất lượng dữ liệu:** tính điểm, phát hiện thiếu trường bắt buộc, sai kiểu, lựa chọn không hợp lệ và bản ghi có nội dung trùng theo tiêu chí analyzer. Đây là bộ kiểm tra bằng quy tắc, không gọi AI.

### 7.5. Hành động nghiệp vụ

Một entity có thể định nghĩa nút như “Duyệt”, “Hoàn thành”, “Chốt đơn”. Mỗi hành động có mã, nhãn, vai trò tối thiểu, điều kiện và các phép cập nhật cho phép.

Máy chủ đọc cấu hình đã lưu để thực thi, kiểm tra quyền, điều kiện và phiên bản bản ghi. Có thể cập nhật bản ghi nguồn, tạo/cập nhật bản ghi liên quan hoặc điều chỉnh tồn kho theo cấu hình. Các thao tác liên quan được xử lý trong transaction để cùng thành công hoặc cùng hủy.

Chạy hàng loạt chỉ dành cho hành động được bật và chỉ cập nhật chính bản ghi được chọn; không áp dụng cho hành động có hiệu ứng bản ghi liên quan hoặc chốt tồn kho. Kết quả được trả theo từng bản ghi; không xem cả đợt là một transaction duy nhất.

### 7.6. Chứng từ, công thức, tồn kho và in

- Một chứng từ có thể chứa nhiều dòng hàng trong trường `line_items`.
- Công thức hỗ trợ lấy giá trị, cộng, trừ, nhân, chia và tổng hợp cột dòng hàng theo cấu trúc được phép; máy chủ tính/kiểm tra theo metadata.
- Chốt chứng từ nhập/xuất có thể cộng/trừ tồn sản phẩm liên kết và kiểm tra lượng tồn.
- Cơ chế ghi nhận chốt giúp tránh trừ/cộng kho lặp; chứng từ đã chốt bị chặn sửa/xóa theo luồng hiện tại.
- Mẫu in hỗ trợ A4 hoặc giấy hóa đơn 80 mm, trường đầu trang, dòng hàng, tổng cộng và chân trang. Người dùng có thể dùng hộp thoại in của trình duyệt để in hoặc lưu PDF.

Các khả năng này tạo nền tảng nghiệp vụ bán hàng/kho trong phạm vi cấu hình; chưa tương đương hệ thống kế toán đầy đủ.

### 7.7. Đặt lịch và quyền theo nhóm

**Đặt lịch:** xác định tài nguyên, giờ bắt đầu/kết thúc, tiêu đề và trạng thái chiếm chỗ. Có thể mở các khung giờ công khai theo ngày làm việc, giờ mở cửa, thời lượng và số ngày cho phép đặt. Máy chủ kiểm tra xung đột lịch ở các luồng ghi được tích hợp.

**Theo nhóm/lớp:** dùng entity ghi danh nối tài khoản với nhóm. Bản ghi nghiệp vụ chứa liên kết nhóm để lọc quyền. Liên kết giữa dữ liệu nhóm được kiểm tra nhằm tránh gắn bản ghi sang nhóm không phù hợp.

### 7.8. Chia sẻ công khai và portal

Public form hỗ trợ link, QR, chọn trường thu thập, bật/tắt, thời hạn, lời cảm ơn và chống trùng theo trường cấu hình. Hệ thống lọc dữ liệu gửi lên để khách không tùy ý ghi trường nội bộ.

Chế độ nhúng có form, bảng hoặc dashboard. Bảng/dashboard nhúng vẫn yêu cầu quyền thành viên; tạo iframe không tự công khai dữ liệu nội bộ.

Portal cho phép người dùng tự đăng ký/tham gia app theo chính sách. Kiểm tra tên miền email hiện là kiểm tra chuỗi email, không phải xác minh quyền sở hữu email bằng mã gửi qua thư.

### 7.9. Thành viên, nhật ký, thông báo và hồ sơ

Quản trị viên gán vai trò qua email của tài khoản đã tồn tại; thao tác này tạo/cập nhật membership trực tiếp, không phải gửi thư mời email. Có thể đặt tên hiển thị vai trò theo nghiệp vụ, nhưng tên mới không thay đổi bậc quyền.

Audit log ghi các thao tác đã được tích hợp. Chuông thông báo đọc nhật ký định kỳ khoảng 30 giây; đây là polling, không phải WebSocket. Với app có dữ liệu riêng theo phạm vi/nhóm, action nhật ký có thể trả rỗng cho EDITOR/VIEWER để tránh lộ dữ liệu.

Hồ sơ cá nhân hỗ trợ xem/cập nhật thông tin, ảnh đại diện và đổi mật khẩu. Khu quản trị hệ thống có thống kê, quản lý người dùng, ứng dụng và thông tin sử dụng.

## 8. AI nằm ở đâu, làm gì?

### 8.1. Các điểm tích hợp

| Điểm sử dụng | Đầu vào chính | Kết quả và vai trò | Quyền tối thiểu |
|---|---|---|---|
| Hội thoại phân tích yêu cầu | Tin nhắn và lịch sử hội thoại | Làm rõ yêu cầu, hỗ trợ chốt mô tả trước khi tạo | Đã đăng nhập |
| Tạo ứng dụng | Prompt nghiệp vụ và hợp đồng AppSpec | Sinh đặc tả ứng dụng | Đã đăng nhập |
| Refine | AppSpec hiện tại và yêu cầu thay đổi | Sinh AppSpec cập nhật để máy chủ kiểm tra và lưu | ADMIN |
| App Copilot | Cấu trúc app, lịch sử trao đổi, câu hỏi | Giải thích lỗi hoặc đề xuất các thao tác thay đổi để duyệt | ADMIN |
| Sinh dữ liệu mẫu | Entity, kiểu trường, lựa chọn, ngữ cảnh/liên kết cần thiết | Tạo dữ liệu thử phù hợp cấu trúc | EDITOR |
| Kịch bản demo | Mô tả kịch bản | Tạo app rồi sinh dữ liệu trình diễn | Đã đăng nhập |
| Cố vấn schema | Đặc tả ứng dụng | Gợi ý cải thiện trường, validation, hiển thị | ADMIN |
| Cố vấn UX form | Đặc tả ứng dụng | Gợi ý thứ tự, nhóm, nhãn và cách nhập | ADMIN |
| Nhận xét số liệu | Tên app và số liệu tổng hợp đã tính | Tóm tắt, xu hướng, bất thường, khuyến nghị | VIEWER |

Trong mã nguồn hiện tại, tạo/refine app dùng model ID `gemini-3.6-flash`; nhiều tác vụ hội thoại, cố vấn, dữ liệu mẫu và demo dùng `gemini-3.5-flash-lite`. Đây là chuỗi cấu hình trong repository; khả năng gọi thành công phụ thuộc API key, quota và model mà nhà cung cấp cho tài khoản sử dụng.

### 8.2. Pipeline AI có kiểm soát

```text
Yêu cầu người dùng
  → kiểm tra đăng nhập/quyền
  → giới hạn lượt AI
  → xây prompt theo hợp đồng
  → gọi Gemini trên máy chủ
  → kiểm tra đầu ra bằng schema
  → kiểm tra ngữ nghĩa/nghiệp vụ theo từng luồng
  → hiển thị tư vấn hoặc lưu kết quả hợp lệ
```

Luồng sinh AppSpec sử dụng `generateText` rồi parse JSON và Zod. Nhiều chức năng tư vấn dùng `generateObject` với schema đầu ra riêng. Không nên nói mọi chức năng AI đều có cùng cách gọi, cùng kiểm tra ngữ nghĩa hoặc cùng cơ chế thử lại.

**App Copilot có bước duyệt:** hỏi/chẩn đoán trả lời giải thích; yêu cầu sửa trả đề xuất với preview. Khi quản trị viên bấm áp dụng, máy chủ kiểm tra lại phiên bản AppSpec, hợp đồng, nghiệp vụ và dữ liệu hiện có rồi mới lưu trong transaction. Nếu đặc tả đã thay đổi từ lúc đề xuất được tạo, yêu cầu tạo đề xuất mới.

### 8.3. AI có và không có vai trò gì?

AI giúp chuyển ngôn ngữ nghiệp vụ thành metadata và hỗ trợ người dùng hiểu/cải tiến app. Việc cấp quyền, truy vấn, ghi dữ liệu, kiểm tra tồn kho và tính toán có quy tắc vẫn do mã máy chủ thực hiện.

AI không tự đăng nhập database, không tự chạy SQL và không tự quyết định người nào được sửa dữ liệu. Dự án tích hợp mô hình có sẵn qua API; không có pipeline huấn luyện một mô hình AI riêng được triển khai trong mã nguồn này.

Đối với nhận xét dashboard, số liệu được tính trước rồi gửi AI. Chất lượng nhận xét phụ thuộc dữ liệu đầu vào; câu trả lời là hỗ trợ phân tích, không phải kết luận nghiệp vụ luôn chính xác. Các prompt khác có thể gửi AppSpec, nội dung người dùng nhập hoặc thông tin liên kết cần thiết tới nhà cung cấp; không nên khẳng định toàn bộ dữ liệu luôn ở nội bộ.

Nếu API AI tạm ngừng, app đã lưu vẫn có thể vận hành CRUD và hiển thị dữ liệu khi máy chủ/cơ sở dữ liệu hoạt động. Các tính năng cần sinh nội dung AI sẽ không dùng được; vẫn có thể tạo app từ mẫu hợp lệ.

## 9. Quy trình nghiệp vụ điển hình

### 9.1. Ví dụ xuyên suốt: ứng dụng bán hàng

**Người tham gia:** chủ cửa hàng là OWNER, quản lý là ADMIN, nhân viên là EDITOR, người chỉ xem báo cáo là VIEWER, khách bên ngoài gửi form nếu được mở.

**Chuẩn bị:** tạo app có Khách hàng, Sản phẩm, Đơn hàng; cấu hình liên kết, dòng hàng, công thức và hành động chốt tồn kho. Quản trị viên kiểm tra đặc tả, nhập danh mục sản phẩm và mời thành viên.

**Tiếp nhận:** nhân viên lập đơn từ khách hàng có sẵn hoặc khách gửi public form. Các trường nội bộ như trạng thái xử lý không giao cho khách tự quyết định; máy chủ áp dụng giá trị/quy tắc được cấu hình.

**Xử lý:** người có vai trò phù hợp chạy hành động “Chốt đơn”. Máy chủ xác minh phiên bản, trạng thái nguồn, quyền bản ghi, số lượng và tồn kho; cập nhật đơn, tồn và audit trong transaction. Nếu điều kiện không đạt, toàn bộ thao tác đó bị từ chối.

**Theo dõi:** nhân viên xem bảng/Kanban, quản lý xem dashboard, yêu cầu AI nhận xét nếu cần; in chứng từ hoặc xuất dữ liệu theo giao diện hiện có. Thêm trường mới bằng refine/Copilot khi phát sinh nhu cầu.

Đây là kịch bản sử dụng các khả năng sẵn có khi đã cấu hình đúng, không phải mọi app tạo ra mặc nhiên có đủ chức năng bán hàng.

### 9.2. Luồng public form

```text
ADMIN chọn trường và mở biểu mẫu
  → khách mở link hoặc quét QR
  → chỉ thấy trường cho phép công khai
  → điền và gửi
  → máy chủ kiểm tra chống bot/tần suất
  → kiểm tra app, thời hạn, entity và trường công khai
  → kiểm tra dữ liệu, trùng lặp và nghiệp vụ liên quan
  → lưu bản ghi + nhật ký
  → hiển thị kết quả/lời cảm ơn
  → người trong app tải lại để xử lý dữ liệu mới
```

Với đặt lịch công khai, máy chủ còn kiểm tra khung giờ được mở và xung đột tài nguyên. Với ô chọn liên kết, khách chỉ nhận phần dữ liệu tối thiểu cần hiển thị lựa chọn.

### 9.3. Luồng đào tạo theo nhóm/lớp

Quản trị viên tạo lớp và dữ liệu học tập, cấu hình ghi danh tài khoản vào lớp. Người học tham gia app qua lời mời/portal, nhận vai trò phù hợp. Khi đọc dữ liệu có `groupAccess`, máy chủ lọc theo lớp đã ghi danh; việc tham gia app qua portal không tự động đồng nghĩa đã có quyền mọi lớp.

### 9.4. Luồng nâng cấp an toàn

```text
ADMIN yêu cầu thay đổi
  → AI tạo đặc tả mới hoặc đề xuất thao tác
  → người dùng duyệt nếu đi qua App Copilot
  → máy chủ kiểm tra schema và cấu hình
  → đối chiếu với bản ghi cũ
  → chặn thay đổi phá vỡ dữ liệu
  → lưu snapshot và cập nhật AppSpec
  → runtime đọc bản thiết kế mới
```

Ví dụ: đổi nhãn “Điện thoại” thành “SĐT liên hệ” vẫn có thể giữ `phone_number`, do đó dữ liệu JSONB cũ tiếp tục được tìm thấy. Đổi mã trường hoặc bỏ lựa chọn đang có dữ liệu có thể làm dữ liệu không đọc/hiển thị đúng nên phải bị kiểm tra.

## 10. Bảo mật và bảo toàn dữ liệu

### 10.1. Các lớp bảo vệ đang có

| Lớp | Cách thực hiện |
|---|---|
| Tài khoản | Băm mật khẩu bằng bcrypt, đăng nhập qua NextAuth |
| Đường dẫn | Middleware yêu cầu đăng nhập ở khu vực được bảo vệ |
| Quyền thao tác | Server Actions kiểm tra vai trò, không chỉ ẩn nút trên giao diện |
| Quyền app | Xác định theo SUPER_ADMIN, chủ sở hữu hoặc membership |
| Quyền bản ghi | Điều kiện theo người tạo, người được giao và nhóm khi cấu hình |
| Hợp đồng AI | Parse JSON, Zod và kiểm tra ngữ nghĩa/nghiệp vụ theo luồng |
| Form công khai | Kiểm tra bật/tắt, hạn dùng, whitelist trường, chống bot và giới hạn tần suất |
| Tệp | Kiểm tra quyền, kích thước và định dạng; máy chủ chọn Content-Type |
| Webhook | Kiểm tra URL/địa chỉ đích để chặn truy cập mạng nội bộ |
| Dữ liệu hệ thống | Không cho CRUD trực tiếp entity có tiền tố `__` |
| Đồng thời | Transaction và kiểm tra phiên bản ở các thao tác nghiệp vụ/Copilot liên quan |

RBAC dùng chung đọc lại tài khoản và `platformRole` từ database trước khi cấp quyền. Một số nhánh giao diện hoặc action có cách kiểm tra riêng; vì vậy không khẳng định mọi nơi đều bỏ qua hoàn toàn quyền nằm trong JWT.

Public form có honeypot (ô ẩn để nhận diện bot), kiểm tra gửi quá nhanh khi có mốc thời gian client và giới hạn mặc định 5 lượt/phút theo IP và app. Đây là các biện pháp giảm spam, không phải cơ chế chống bot tuyệt đối.

Lượt AI mặc định giới hạn 10 lượt/phút/người dùng, dùng chung cho các chức năng gọi bộ kiểm tra AI. Bộ đếm ở bộ nhớ tiến trình, mỗi instance có trạng thái riêng.

### 10.2. Bảo toàn dữ liệu khi thay đổi AppSpec

- Quy tắc kiến trúc yêu cầu giữ định danh `entityName` và `fieldName` đang dùng.
- `findBreakingChanges` so sánh đặc tả trước/sau với dữ liệu hiện có để phát hiện xóa/đổi trường, đổi kiểu không tương thích, thay liên kết hoặc bỏ lựa chọn đang được sử dụng.
- Refine giữ chính sách chia sẻ hiện tại; trường mới mặc định riêng tư, AI không được tự mở rộng phạm vi công khai qua luồng này.
- Snapshot lưu bản thiết kế trước thay đổi tại các luồng đã tích hợp.
- Khôi phục phiên bản trước cũng phải kiểm tra tương thích với dữ liệu hiện tại.

Snapshot AppSpec chỉ là lịch sử **cấu trúc/cấu hình**, không phải bản sao lưu toàn bộ bản ghi. Khôi phục AppSpec không phục hồi một bản ghi nghiệp vụ đã bị xóa.

## 11. Vận hành và kiểm thử

### 11.1. Thành phần cần có

Ứng dụng cần môi trường Node.js/pnpm, máy chủ Next.js và PostgreSQL. Các tính năng AI cần Google AI API key được cấu hình phía máy chủ. Không đưa khóa API hoặc thông tin kết nối thực tế vào tài liệu trình chiếu.

Tệp được lưu qua `storeFile`: ưu tiên Supabase Storage khi có cấu hình; có thể lưu `public/uploads` ngoài Vercel. Trên Vercel, cần kho tệp ngoài vì hệ thống không dùng ổ đĩa cục bộ làm nơi lưu bền vững.

API `/api/health` kiểm tra kết nối cơ sở dữ liệu; repository có cấu hình Vercel Cron gọi định kỳ hằng ngày. Cơ chế này hỗ trợ kiểm tra/duy trì hoạt động, không thay thế giám sát vận hành và sao lưu.

### 11.2. Kiểm tra chất lượng trong repository

| Lệnh | Mục đích |
|---|---|
| `pnpm tsc --noEmit` | Kiểm tra kiểu TypeScript |
| `pnpm lint` | Kiểm tra quy tắc mã nguồn |
| `pnpm test` | Chạy Vitest |
| `pnpm build` | Kiểm tra đóng gói ứng dụng |
| `pnpm prisma generate` | Sinh Prisma Client theo schema |

Các test hiện bao phủ nhiều nhóm: runtime validation, khác biệt AppSpec, public form, rate limit, RBAC, CRUD, quan hệ/quyền nhóm, portal, Copilot, đặt lịch, chứng từ, in và nghiệp vụ. Một số action được kiểm thử bằng cách mock phiên đăng nhập, Prisma và Next.js.

Sự tồn tại của test không đồng nghĩa đã kiểm thử tải, kiểm toán bảo mật hay thử nghiệm trực tiếp mọi tổ hợp nghiệp vụ. Các lệnh trên là cách kiểm chứng dự án; tài liệu này không tuyên bố tất cả đã chạy thành công trong mọi môi trường.

## 12. Giới hạn và hướng phát triển

### 12.1. Những điểm cần trình bày đúng hiện trạng

1. **Giới hạn biểu đạt:** AI chỉ cấu hình được chức năng mà schema và runtime hiểu. Tính năng hoàn toàn mới vẫn cần lập trình mở rộng nền tảng.
2. **AI có thể hiểu sai:** JSON đúng schema chưa bảo đảm đúng nhu cầu; vẫn cần kiểm tra quan hệ, trường và quy trình thực tế.
3. **Phụ thuộc dịch vụ AI:** tốc độ, chi phí, quota và khả dụng model ảnh hưởng các tính năng tạo sinh; CRUD của app đã lưu độc lập với lượt gọi AI.
4. **Phạm vi thống kê:** dashboard, xuất dữ liệu và nhận xét AI dựa trên tập dữ liệu được tải/cho phép đọc. Luồng `getRecords` không phân trang có trần 5.000 bản ghi; API phân trang giới hạn tối đa 200 bản ghi/trang. Không coi dashboard luôn là báo cáo toàn bộ database.
5. **Workflow và nghiệp vụ khác mức thực thi:** `canTransition` đang được dùng trong Kanban để kiểm tra cặp trạng thái. `assigneeRole`/`conditionNote` không phải bộ máy phê duyệt tự thực thi đầy đủ; quy tắc bắt buộc cần dùng hành động nghiệp vụ được kiểm tra trên server.
6. **Validation chưa đồng đều:** form có runtime Zod; public submission và các nhánh nghiệp vụ/chứng từ có kiểm tra server tương ứng. CRUD chung chưa luôn áp toàn bộ Zod field cho mọi entity, nên không khẳng định mọi dữ liệu gửi trực tiếp đều được kiểm tra đầy đủ hai phía.
7. **Cờ quyền chưa hoàn chỉnh:** `editorCanDelete` được dùng ở giao diện nhưng chưa được action xóa cưỡng chế; `viewerCanExport` có trong schema nhưng chưa thấy được dùng để chặn xuất. Cần phân biệt metadata có mặt với chính sách đã thực thi.
8. **Lịch sử có phạm vi:** snapshot chỉ lưu cấu hình ở các luồng hỗ trợ; không phải mọi thay đổi cấu hình đều có cơ chế versioning giống nhau và không phải backup dữ liệu.
9. **Bảo vệ ở mức ứng dụng:** phạm vi bản ghi là điều kiện Prisma do server xây dựng; không nên gọi đây là PostgreSQL RLS policy đã triển khai tại database.
10. **Giới hạn quy mô:** rate limit trong bộ nhớ không chia sẻ giữa nhiều instance; chống trùng public form hiện đọc/so sánh dữ liệu, chưa phải ràng buộc unique động nguyên tử ở database.
11. **Chia sẻ tệp:** dịch vụ lưu trả URL công khai; quyền vào app không tự làm URL tệp thành đường dẫn riêng tư.
12. **Thành viên và portal:** mời bằng email là gán membership cho tài khoản sẵn có; kiểm tra tên miền email chưa bao gồm quy trình xác minh email.

Các điểm này nên được trình bày như ranh giới kỹ thuật hiện tại của đồ án, cùng bằng chứng về những phần đã thực hiện, thay vì cam kết khả năng chưa được kiểm chứng.

### 12.2. Hướng phát triển phù hợp

- Cưỡng chế mọi cờ quyền và toàn bộ field validation ở server; hoàn thiện workflow theo vai trò/điều kiện.
- Dùng bộ đếm tập trung cho rate limit khi triển khai nhiều instance.
- Bổ sung aggregate phía server và truy vấn phân trang nhất quán cho tập dữ liệu lớn.
- Hoàn thiện backup dữ liệu, versioning cấu hình và thao tác khôi phục có phạm vi rõ ràng.
- Bổ sung xác minh email, quản lý lời mời và quyền truy cập tệp riêng tư.
- Đo độ chính xác AppSpec, tỷ lệ sinh thành công, độ trễ, chi phí AI và hiệu năng bằng bộ kịch bản thực nghiệm.
- Mở rộng thành phần/runtime có kiểm soát, tiếp tục giữ hợp đồng schema và tương thích dữ liệu cũ.

## 13. Kịch bản trình diễn

Nên chuẩn bị sẵn một app có dữ liệu để vẫn trình bày được runtime nếu API AI phản hồi chậm. Nội dung gợi ý cho khoảng 10–12 phút:

| Thời gian | Thao tác | Điều cần chứng minh |
|---|---|---|
| 1 phút | Giới thiệu bài toán, đăng nhập | Đúng đối tượng sử dụng và có quản lý tài khoản |
| 2 phút | Nhập prompt hoặc chốt hội thoại yêu cầu | AI chuyển nhu cầu thành bản thiết kế |
| 2 phút | Mở app, thêm/sửa dữ liệu, chọn liên kết | Runtime tự dựng giao diện và lưu dữ liệu thật |
| 1 phút | Xem bảng, dashboard, Kanban phù hợp | Nhiều góc nhìn trên cùng dữ liệu |
| 2 phút | Thực hiện hành động nghiệp vụ đã cấu hình | Có điều kiện, quyền và xử lý server |
| 1 phút | Dùng tài khoản vai trò khác hoặc xem trước | Phân biệt thao tác và phạm vi truy cập |
| 1 phút | Gửi public form hoặc dùng portal | Có luồng sử dụng ngoài nhóm quản trị |
| 1–2 phút | Copilot đề xuất thay đổi, áp dụng, kiểm tra dữ liệu cũ | Nâng cấp có kiểm soát |

Trước buổi bảo vệ, kiểm tra API key/quota, kết nối DB, dữ liệu danh mục, tài khoản từng vai trò và nội dung chia sẻ. Chọn một nghiệp vụ chính để kể xuyên suốt; các khả năng còn lại giới thiệu ngắn bằng ví dụ đã chuẩn bị.

## 14. Câu hỏi bảo vệ thường gặp

### 14.1. Đóng góp chính của đồ án là gì?

Tích hợp chuỗi từ mô tả ngôn ngữ tự nhiên đến AppSpec có kiểm tra, runtime động, lưu trữ JSONB và phân quyền/nghiệp vụ. Giá trị nằm ở việc nối tạo sinh với một ứng dụng có thể nhập, lưu, đọc và nâng cấp dữ liệu theo hợp đồng.

### 14.2. AI có viết mã nguồn ứng dụng không?

AI sinh JSON mô tả ứng dụng. Các component React và xử lý máy chủ được lập trình sẵn; runtime đọc metadata để dựng chức năng tương ứng.

### 14.3. Vì sao không tạo bảng SQL riêng cho từng app?

Vì người dùng có thể tạo/thay đổi cấu trúc liên tục. Hai bảng nghiệp vụ dùng chung giảm nhu cầu thay schema vật lý; JSONB giữ tính linh hoạt. Đánh đổi là phần mềm phải đảm nhiệm nhiều validation và kiểm tra quan hệ hơn.

### 14.4. Một app mới có cần deploy riêng không?

Không trong kiến trúc hiện tại. App là một bản đặc tả và tập bản ghi bên trong nền tảng; nó dùng chung runtime, máy chủ và database với các app khác.

### 14.5. AI trả dữ liệu sai thì sao?

Hệ thống parse và kiểm tra schema, chuẩn hóa/kiểm tra ngữ nghĩa theo luồng, và từ chối kết quả không hợp lệ. Helper sinh AppSpec thử thêm một lần với lỗi phù hợp. Đúng hợp đồng kỹ thuật vẫn cần người dùng kiểm tra đúng nghiệp vụ.

### 14.6. Có phải mở app là gọi AI không?

Không. Mở app đã có là đọc AppSpec và dữ liệu đã lưu. AI được gọi khi người dùng sử dụng chức năng tạo sinh hoặc phân tích liên quan.

### 14.7. Dashboard có phải AI tính không?

Không. Phần mềm tính chỉ số từ records đã tải; AI nhận số liệu tổng hợp để viết nhận xét khi được yêu cầu.

### 14.8. Tại sao đổi nhãn trường không làm mất dữ liệu?

Nhãn để hiển thị và mã `fieldName` để truy xuất JSONB là hai thuộc tính khác nhau. Giữ mã ổn định cho phép đổi nhãn mà dữ liệu cũ vẫn được đọc.

### 14.9. Làm sao tránh người dùng sửa dữ liệu app khác?

Máy chủ kiểm tra quan hệ với app và bậc quyền; thao tác dùng `appId`, entity và ID bản ghi phù hợp, kết hợp điều kiện phạm vi khi cấu hình. Ẩn nút chỉ là hỗ trợ trải nghiệm, không thay cho kiểm tra server.

### 14.10. EDITOR và ADMIN khác nhau thế nào?

EDITOR thao tác dữ liệu và hành động được cấp. ADMIN cấu hình/nâng cấp app, quản lý thành viên, chia sẻ và quy tắc. Xóa cả app yêu cầu OWNER hoặc quyền SUPER_ADMIN tương ứng.

### 14.11. Hai người cùng chốt một đơn có bị trừ kho hai lần không?

Luồng chốt tồn có transaction, kiểm tra phiên bản và dấu ghi nhận chốt để hạn chế chạy lặp. Cần nói cụ thể về luồng nghiệp vụ này, không suy rộng rằng mọi cập nhật trong dự án đều có cùng cơ chế đồng thời.

### 14.12. Có thể dùng cho mọi loại phần mềm không?

Phạm vi hiện phù hợp app quản trị dữ liệu và quy trình nằm trong bộ schema/runtime. Những hệ thống có giao diện, thuật toán hoặc tích hợp đặc thù cần mở rộng bằng lập trình.

### 14.13. Có tự huấn luyện mô hình không?

Không. Dự án gọi mô hình Gemini có sẵn qua API, thiết kế prompt và hợp đồng đầu ra, rồi kiểm tra kết quả trước khi sử dụng.

## 15. Bản đồ mã nguồn để tra cứu

Các đường dẫn dưới đây tính từ thư mục gốc repository.

| Nội dung cần giải thích | File/module tiêu biểu |
|---|---|
| Nguyên tắc kiến trúc | `RULES.md` |
| Stack và lệnh | `package.json` |
| Hợp đồng AppSpec | `lib/schemas/appSpecSchema.ts`, `types/appSpec.ts` |
| Mô hình database | `prisma/schema.prisma` |
| Đăng ký, điều hướng sau đăng nhập | `server/actions/authActions.ts` |
| Đăng nhập và phiên | `server/security/auth.ts`, `auth.config.ts`, `middleware.ts` |
| Phân quyền | `server/security/rbac.ts`, `server/services/groupAccess.ts`, `server/services/businessRecords.ts` |
| Tạo, refine và dữ liệu mẫu | `server/actions/aiActions.ts` |
| Gọi AI sinh AppSpec, parse, thử lại | `lib/ai/generateAppSpec.ts` |
| Chuẩn hóa, kiểm tra ngữ nghĩa | `lib/relations/relationUtils.ts`, `lib/schema-evolution/validateSemanticSpec.ts` |
| Tương thích và phiên bản | `lib/schema-evolution/diffAppSpec.ts`, `server/services/specHistory.ts`, `server/actions/specHistoryActions.ts` |
| Trang app và runtime | `app/app/[appId]/page.tsx`, `components/dynamic/AppClientView.tsx` |
| Form và validation | `components/dynamic/DynamicForm.tsx`, `lib/validation/buildRuntimeZod.ts` |
| CRUD, import, upload, public submit | `server/actions/runtimeActions.ts` |
| Bảng/dashboard/Kanban/lịch | `components/dynamic/DynamicTable.tsx`, `DynamicDashboard.tsx`, `DynamicKanban.tsx`, `DynamicBookingCalendar.tsx` |
| Hành động và tồn kho | `server/actions/businessActions.ts`, `lib/workflow/businessRules.ts`, `server/services/stockPosting.ts` |
| Chứng từ, công thức, in | `lib/validation/documentFields.ts`, `lib/print/printTemplate.ts`, `server/services/printDocument.ts` |
| Đặt lịch | `server/actions/bookingActions.ts`, `server/services/bookingRecords.ts`, `lib/booking/booking.ts` |
| Public form | `lib/public-form/publicForm.ts`, `server/actions/publicFormActions.ts`, `components/dynamic/PublicFormGuard.tsx` |
| Portal và thành viên | `server/actions/portalActions.ts`, `server/actions/memberActions.ts` |
| Hội thoại AI | `server/actions/requirementChatActions.ts`, `server/actions/appCopilotActions.ts` |
| Tư vấn và nhận xét AI | `server/actions/advisorActions.ts`, `uxAdvisorActions.ts`, `insightActions.ts` |
| Chất lượng dữ liệu | `lib/analytics/checkDataQuality.ts` |
| Lưu tệp và webhook | `server/services/fileStorage.ts`, `server/services/triggerWebhook.ts` |
| Rate limit | `server/security/rateLimiter.ts` |
| Quản trị hệ thống và hồ sơ | `server/actions/adminActions.ts`, `server/actions/profileActions.ts` |
| Kiểm thử | `tests/**/*.test.ts` |

### Đoạn giới thiệu có thể dùng khi mở đầu

> “Đồ án của em xây dựng GenLCDP, một nền tảng low-code tạo sinh dành cho người hiểu nghiệp vụ nhưng không cần biết lập trình. Người dùng mô tả nhu cầu bằng ngôn ngữ tự nhiên, AI tạo bản đặc tả ứng dụng dạng JSON và hệ thống kiểm tra trước khi lưu. Bộ máy runtime đọc bản đặc tả để dựng biểu mẫu, bảng dữ liệu và các chế độ xem phù hợp. Dữ liệu được lưu trên PostgreSQL theo cấu trúc JSONB dùng chung, có phân quyền theo ứng dụng và phạm vi bản ghi. Các ứng dụng đã tạo có thể vận hành mà không cần gọi AI ở mỗi thao tác; AI tiếp tục hỗ trợ làm rõ yêu cầu, nâng cấp cấu trúc và nhận xét số liệu khi người dùng yêu cầu.”
