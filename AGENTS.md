# GenLCDP Agent Handbook

## Quy tắc tiên quyết

1. Đọc `RULES.md` ở thư mục root trước khi đọc, sửa hoặc tạo bất kỳ mã nguồn nào.
2. Xác định mục tiêu, phạm vi file và hợp đồng dữ liệu trước khi giao việc.
3. Không triển khai tính năng hoặc thay đổi kiến trúc nếu yêu cầu chưa xác định rõ file sở hữu và tiêu chí nghiệm thu.

## Repo Map

### Hợp đồng dữ liệu và persistence

- `prisma/schema.prisma` định nghĩa hai model cố định `AppDefinition` và `AppDataRecord`.
- `lib/schemas/appSpecSchema.ts` định nghĩa `FieldSchema`, `EntitySchema`, `AppSpecSchema`, `SavedViewsConfigSchema`, `NarrativeInsightSchema`, `SchemaAdviceSchema`, `WorkflowSchema`, `LocaleSchema`, `FormUxAdviceSchema` và các type dùng chung.
### Hợp đồng dữ liệu, types và persistence

- `prisma/schema.prisma` định nghĩa hai model cố định `AppDefinition` và `AppDataRecord` cùng các model hỗ trợ xác thực.
- `lib/schemas/appSpecSchema.ts` định nghĩa `FieldSchema`, `EntitySchema`, `AppSpecSchema`, `SavedViewsConfigSchema`, `NarrativeInsightSchema`, `SchemaAdviceSchema`, `WorkflowSchema`, `LocaleSchema`, `FormUxAdviceSchema` và các runtime Zod schema.
- `types/` chứa các TypeScript type tập trung: `types/appSpec.ts`, `types/auth.ts` và export qua `types/index.ts`.
- `lib/validation/buildRuntimeZod.ts` dựng runtime validation schema từ metadata field mới và cũ.
- `server/db/prisma.ts` cung cấp Prisma singleton.

### Server Modules (server/)

- `server/actions/aiActions.ts` chứa `generateAppAction`, `refineAppAction` và `generateMockDataAction`.
- `server/actions/runtimeActions.ts` chứa `getRecords`, `createRecord`, `updateRecord`, `deleteRecord` và `submitPublicRecordAction` cho dữ liệu JSONB.
- `server/actions/authActions.ts` xử lý đăng ký tài khoản và phân quyền.
- `server/actions/memberActions.ts` quản lý thành viên và vai trò ứng dụng.
- `server/actions/insightActions.ts` tạo narrative insight từ aggregate đã tính sẵn.
- `server/actions/savedViewActions.ts` lưu cấu hình `savedViews` trong `AppDefinition.spec`.
- `server/actions/advisorActions.ts` tạo đề xuất cải tiến AppSpec qua Zod.
- `server/actions/workflowActions.ts` lưu workflow vào `AppDefinition.spec`.
- `server/actions/scenarioActions.ts` tạo AppSpec và dữ liệu cho demo một lần bấm.
- `server/actions/uxAdvisorActions.ts` tạo đề xuất UX biểu mẫu bằng Zod.
- `server/security/rbac.ts` kiểm tra vai trò người dùng (OWNER, ADMIN, EDITOR, VIEWER).
- `server/security/rateLimiter.ts` bảo vệ ứng dụng và API khỏi spam/bot.
- `server/services/logger.ts` ghi nhận audit log và sự kiện hệ thống.
- `server/services/triggerWebhook.ts` kích hoạt webhook sự kiện dữ liệu.

### Dynamic Components

- `components/dynamic/AppClientView.tsx` là shell client của ứng dụng động và điều phối entity, records, refine và các view.
- `components/dynamic/DynamicForm.tsx` render form từ `FieldSpec` bằng React Hook Form và Zod runtime schema.
- `components/dynamic/DynamicTable.tsx` render bảng, tìm kiếm, sắp xếp, phân trang và thao tác record.
- `components/dynamic/DynamicDashboard.tsx` tính KPI và render biểu đồ từ metadata cùng records đã tải.
- `components/dynamic/DynamicKanban.tsx` render các lane trạng thái và cập nhật record qua callback kéo-thả.
- `components/dynamic/LandingPromptForm.tsx` nhận prompt khởi tạo ứng dụng.
- `components/dynamic/PublicFormGuard.tsx` render form công khai với cơ chế chống bot, hết hạn và duplicate.
- `components/dynamic/PublicShareButton.tsx` tạo link, QR code và mở public form.
- `components/dynamic/WorkspaceRoleBar.tsx` thanh chuyển đổi và xem trước quyền người dùng.
- `components/dynamic/DataQualityCenter.tsx` hiển thị điểm chất lượng và cảnh báo dữ liệu.
- `components/dynamic/AiNarrativePanel.tsx` hiển thị nhận xét xu hướng do người dùng chủ động yêu cầu.
- `components/dynamic/SavedViewsBar.tsx` quản lý view đã lưu và export CSV/JSON.
- `components/dynamic/SchemaAdvisorDrawer.tsx` hiển thị và áp dụng đề xuất schema.
- `components/dynamic/WorkflowConfigModal.tsx` cấu hình transition workflow.
- `components/dynamic/FormUxAdvisorModal.tsx` phân tích và áp dụng tối ưu UX form.
- `components/dynamic/AppMembersModal.tsx` quản lý phân quyền thành viên trong App.
- `components/dynamic/AuditLogDrawer.tsx` xem lịch sử thao tác dữ liệu.
- `components/dynamic/ImportDataWizard.tsx` wizard import dữ liệu Excel/CSV với Zod validation.
- `components/dynamic/fields/` chứa các field nâng cao, conditional form và relation select.
- `components/shared/TemplateGallery.tsx` hiển thị 7 mẫu ứng dụng tiếng Việt và tạo dữ liệu thử.
- `lib/templates/appTemplates.ts` chứa các AppSpec template chuẩn.
- `lib/analytics/checkDataQuality.ts` chứa pure analyzer cho dữ liệu JSONB.
- `lib/utils/exportRecords.ts` chứa helper export CSV/JSON phía client.
- `lib/utils/formatLocale.ts` định dạng số, tiền tệ và ngày theo locale AppSpec.
- `lib/workflow/validateTransition.ts` kiểm tra transition thuần từ workflow metadata.
- `components/ui/` chứa các primitive shadcn/ui đang dùng gồm `button`, `input`, `label`, `checkbox`, `select`, `popover`, `calendar`, `dialog` và `table`.

### App Routes và nền tảng UI

- `app/page.tsx` là landing page và danh sách ứng dụng đã tạo.
- `app/app/[appId]/page.tsx` tải App Definition, record đầu tiên và render `AppClientView`.
- `app/share/[appId]/page.tsx` tải App Definition và render public form theo các field có `isPublic`.
- `app/embed/[appId]/page.tsx` render dashboard, table hoặc public form cho iframe.
- `components/dynamic/PublicFormGuard.tsx` kiểm tra hết hạn, duplicate và thank-you message cho public form.
- `components/dynamic/ShareModal.tsx` chia sẻ link, QR và mã iframe.
- `app/layout.tsx` định nghĩa root layout, metadata và font.
- `app/globals.css` chứa Tailwind CSS 4 import và các biến style toàn cục.
- `package.json` là manifest dependency và script của dự án.

## Bộ lệnh chuẩn

Chạy từ thư mục root bằng phiên bản Node/pnpm đã được dự án cấu hình:

```bash
pnpm tsc --noEmit
pnpm lint
pnpm prisma generate
```

Các lệnh kiểm tra bổ sung:

```bash
pnpm build
pnpm prisma db push
```

Không chạy migration hoặc thao tác xóa dữ liệu khi chưa có yêu cầu rõ ràng và phạm vi an toàn tương ứng.

## Cơ chế Orchestrator điều phối Sub-agents

### 1. Contract-First

- Khi nhận yêu cầu mới, Orchestrator tự tay cập nhật `lib/schemas/appSpecSchema.ts` hoặc type/schema dùng chung trước khi giao phần implementation.
- Hợp đồng phải mô tả đầy đủ input, output, giá trị mặc định, validation và khả năng tương thích dữ liệu cũ.
- Sub-agent chỉ triển khai sau khi contract đã ổn định và được thông báo rõ.

### 2. Strict File Ownership

- Chia công việc theo module độc lập và ghi rõ danh sách file được cấp quyền cho từng Sub-agent.
- Mỗi Sub-agent chỉ được tạo hoặc sửa đúng các file được giao.
- Không hai Sub-agent cùng sửa một file trong cùng lượt làm việc.
- Orchestrator chịu trách nhiệm ghép kết quả, xử lý xung đột và giữ các file contract dùng chung nhất quán.
- Sub-agent phải báo cáo file đã sửa, thay đổi chính và lệnh kiểm tra đã chạy.

### 3. Auto-Verification

- Sau khi các Sub-agent hoàn tất, Orchestrator bắt buộc chạy `pnpm tsc --noEmit`.
- Nếu TypeScript, import hoặc contract không khớp, Orchestrator phải tự điều phối sửa dứt điểm trước khi báo cáo.
- Chạy thêm `pnpm lint` và các kiểm tra liên quan khi dependency/runtime cho phép.
- Chỉ báo hoàn tất khi đã đối chiếu thay đổi với yêu cầu, RULES.md, ownership và tiêu chí nghiệm thu.

## Mẫu báo cáo Sub-agent

Mỗi Sub-agent kết thúc bằng bốn mục ngắn:

1. File đã sửa.
2. Hành vi đã triển khai.
3. Kiểm tra đã chạy và kết quả.
4. Rủi ro hoặc phần còn phụ thuộc vào Orchestrator.
