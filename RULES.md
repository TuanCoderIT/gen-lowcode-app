# GenLCDP Architecture Rules

Tài liệu này là hợp đồng kiến trúc bất di bất dịch của GenLCDP. Mọi thay đổi của Orchestrator và Sub-agent phải tuân thủ các quy tắc dưới đây.

## 1. Kiến trúc Schema-driven

- GenLCDP là nền tảng low-code tạo sinh cho Citizen Developer.
- AI chỉ sinh Application Specification dạng JSON được kiểm tra bằng `AppSpecSchema` và các schema Zod liên quan.
- Runtime Engine đọc metadata đã được kiểm tra để dựng form, bảng và các view động.
- Không sinh hoặc thực thi mã nguồn `.tsx`, `.ts`, `.sql` động từ prompt người dùng.
- Không chạy vòng lặp AI Coding Agent để viết mã tự do thay cho pipeline schema và runtime hiện có.
- Mọi field mới phải được mô tả trong schema dùng chung trước khi được các lớp runtime sử dụng.

## 2. Cơ sở dữ liệu cố định

- Prisma chỉ duy trì đúng hai model nghiệp vụ hiện có:
  - `AppDefinition` ánh xạ tới `app_definitions`, lưu metadata ứng dụng trong cột `spec` dạng JSON.
  - `AppDataRecord` ánh xạ tới `app_data_records`, lưu dữ liệu bản ghi trong cột `data` dạng JSONB.
- Không tự ý tạo thêm bảng SQL, model Prisma, view, trigger hoặc hệ thống lưu trữ song song.
- Mọi truy vấn và ghi dữ liệu phải đi qua Prisma ORM và các Server Action hiện có.
- Không dùng trực tiếp Supabase JS client để query hoặc mutation bảng dữ liệu.

## 3. Bảo toàn dữ liệu khi nâng cấp

- `refineAppAction` phải giữ nguyên `fieldName` của mọi field và `entityName` đang tồn tại.
- Không đổi tên, xóa hoặc tái sử dụng `fieldName` cũ nếu việc đó có thể làm mất khả năng đọc dữ liệu JSONB hiện có.
- Khi thêm hoặc thay đổi metadata, phải bảo đảm các bản ghi cũ vẫn được đọc bởi runtime hiện tại.
- Mọi thay đổi schema có khả năng ảnh hưởng dữ liệu phải được kiểm tra bằng dữ liệu cũ trước khi nghiệm thu.

## 4. Tech stack và ngôn ngữ

- Dùng `pnpm` để cài dependency và chạy script dự án.
- Dùng Next.js 15 App Router, React 19, TypeScript, Prisma ORM, PostgreSQL JSONB, Tailwind CSS 4, shadcn/ui, Zod và Vercel AI SDK theo cấu trúc hiện có.
- UI phải dùng component shadcn/ui hiện có khi component phù hợp đã tồn tại.
- Toàn bộ nhãn giao diện, trạng thái và thông báo lỗi hiển thị cho người dùng cuối phải dùng tiếng Việt tự nhiên.
- Giữ type safety từ `AppSpecSchema` tới Server Action và Dynamic Components. Không dùng `any` để né kiểm tra kiểu.

## 5. Nguyên tắc thay đổi

- Ưu tiên tái sử dụng schema, Server Action, component và utility hiện có.
- Không thay đổi hành vi của caller hiện tại nếu yêu cầu mới không bắt buộc.
- Mỗi thay đổi phải có phạm vi file rõ ràng, được kiểm tra TypeScript trước khi báo hoàn tất.
