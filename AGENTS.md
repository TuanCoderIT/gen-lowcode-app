# GenLCDP Agent Handbook

## Quy tắc tiên quyết

1. Đọc `RULES.md` ở thư mục root trước khi đọc, sửa hoặc tạo bất kỳ mã nguồn nào.
2. Xác định mục tiêu, phạm vi file và hợp đồng dữ liệu trước khi giao việc.
3. Không triển khai tính năng hoặc thay đổi kiến trúc nếu yêu cầu chưa xác định rõ file sở hữu và tiêu chí nghiệm thu.

## Repo Map

### Hợp đồng dữ liệu, types và persistence

- `prisma/schema.prisma` định nghĩa hai model cố định `AppDefinition` và `AppDataRecord` cùng các model hỗ trợ xác thực.
- `lib/schemas/appSpecSchema.ts` định nghĩa `FieldSchema`, `EntitySchema`, `AppSpecSchema`, `SavedViewsConfigSchema`, `NarrativeInsightSchema`, `SchemaAdviceSchema`, `WorkflowSchema`, `LocaleSchema`, `FormUxAdviceSchema` và các runtime Zod schema.
- `types/` chứa các TypeScript type tập trung: `types/appSpec.ts`, `types/auth.ts` và export qua `types/index.ts`.
- `lib/validation/buildRuntimeZod.ts` dựng runtime validation schema từ metadata field mới và cũ.
- `lib/schema-evolution/diffAppSpec.ts` chứa `findBreakingChanges` và `applyRefinePolicy` để bảo toàn `fieldName`/`entityName` khi refine.
- `lib/public-form/publicForm.ts` chứa logic thuần của biểu mẫu công khai: bật/tắt, hết hạn, trường công khai và `validatePublicSubmission`.
- `lib/uploads/allowedFiles.ts` chứa danh sách định dạng tệp được phép (kèm Content-Type do máy chủ quyết định) và `allowsPublicFileUpload`.
- `server/db/prisma.ts` cung cấp Prisma singleton.
- Các thực thể bắt đầu bằng `__` (`__system_audit`, `__spec_history`) là dữ liệu hệ thống trong `AppDataRecord`, chỉ được ghi từ mã phía máy chủ.

### Server Modules (server/)

- `server/actions/aiActions.ts` chứa `createAppFromTemplateAction`, `generateAppAction`, `refineAppAction`, `deleteAppAction`, `generateMockDataAction` và `generateAllMockDataAction`.
- `server/actions/runtimeActions.ts` chứa `getRecords`, `createRecord`, `updateRecord`, `deleteRecord`, `bulkImportRecordsAction`, `getAuditLogsAction`, `uploadFileAction` và `submitPublicRecordAction` cho dữ liệu JSONB.
- `server/actions/publicFormActions.ts` đọc/lưu cấu hình biểu mẫu công khai (ADMIN).
- `server/actions/specHistoryActions.ts` khôi phục AppSpec phiên bản trước (ADMIN).
- `server/actions/appCopilotActions.ts` trợ lý AI nâng cấp ứng dụng đang chạy (ADMIN).
- `server/actions/requirementChatActions.ts` hội thoại AI phân tích yêu cầu trước khi tạo ứng dụng.
- `server/actions/adminActions.ts` thống kê, quản lý người dùng và ứng dụng cho SUPER_ADMIN.
- `server/actions/profileActions.ts` hồ sơ cá nhân, ảnh đại diện và đổi mật khẩu.
- `server/actions/authActions.ts` xử lý đăng ký tài khoản và phân quyền.
- `server/actions/memberActions.ts` quản lý thành viên và vai trò ứng dụng.
- `server/actions/insightActions.ts` tạo narrative insight từ aggregate đã tính sẵn.
- `server/actions/savedViewActions.ts` lưu cấu hình `savedViews` trong `AppDefinition.spec`.
- `server/actions/advisorActions.ts` tạo đề xuất cải tiến AppSpec qua Zod.
- `server/actions/workflowActions.ts` lưu workflow vào `AppDefinition.spec`.
- `server/actions/scenarioActions.ts` tạo AppSpec và dữ liệu cho demo một lần bấm.
- `server/actions/uxAdvisorActions.ts` tạo đề xuất UX biểu mẫu bằng Zod.
- `server/security/rbac.ts` kiểm tra vai trò người dùng (OWNER, ADMIN, EDITOR, VIEWER). `platformRole` luôn được đọc lại từ DB, không tin giá trị trong JWT.
- `server/security/rateLimiter.ts` giới hạn tần suất trong bộ nhớ: `checkRateLimit`, `checkPublicFormRateLimit` và `checkAiRateLimit` (10 lượt AI/phút/người dùng). Mọi action gọi AI mới phải gọi `checkAiRateLimit` sau bước kiểm tra quyền.
- `server/security/clientIp.ts` lấy IP người gửi từ header proxy.
- `server/security/auth.ts` cấu hình NextAuth v5 (Credentials, JWT); `middleware.ts` chặn `/admin`, `/app`, `/profile` khi chưa đăng nhập.
- `server/services/specHistory.ts` lưu snapshot AppSpec vào thực thể `__spec_history`.
- `server/services/fileStorage.ts` (`storeFile`) là nơi duy nhất lưu tệp: Supabase Storage, hoặc `public/uploads` khi không chạy trên Vercel. Không ghi tệp trực tiếp bằng `fs` ở nơi khác.
- `server/services/triggerWebhook.ts` gửi webhook sau phản hồi (`after`) và chặn URL trỏ vào mạng nội bộ qua `lib/security/privateAddress.ts`.
- `app/api/health/route.ts` kiểm tra kết nối DB; Vercel Cron (`vercel.json`) gọi mỗi ngày để Supabase Free không bị tạm dừng.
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
- `components/dynamic/PublicFieldSettings.tsx` chọn trường thu thập qua biểu mẫu công khai.
- `components/dynamic/RestoreSpecButton.tsx` khôi phục AppSpec phiên bản trước.
- `components/dynamic/AppCopilotDock.tsx` khung trợ lý AI nâng cấp và sửa lỗi ứng dụng.
- `components/dynamic/AiRequirementChatModal.tsx` hội thoại AI phân tích nghiệp vụ trước khi tạo app.
- `components/dynamic/NotificationBell.tsx` thông báo biến động dữ liệu từ audit log.
- `components/dynamic/DeleteAppButton.tsx` và `components/dynamic/UserProfileMenu.tsx` xóa app và menu tài khoản.
- `components/dynamic/fields/` chứa các field nâng cao, conditional form và relation select. `FileUpload` phải nhận `appId` để máy chủ kiểm tra quyền tải tệp.
- `components/admin/` và `app/admin/` là khu vực quản trị hệ thống (SUPER_ADMIN); `components/profile/` và `app/profile/` là hồ sơ cá nhân.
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
pnpm test
pnpm prisma generate
```

`pnpm test` chạy Vitest trên `tests/**/*.test.ts`. Test logic thuần (`buildRuntimeZod`, `diffAppSpec`, `publicForm`, `allowedFiles`, `rateLimiter`) không cần cơ sở dữ liệu. Test `rbac` và `runtimeActions` mock `@/server/security/auth`, `@/server/db/prisma` và `next/*` bằng `vi.mock`. Khi thêm hoặc sửa server action có kiểm tra quyền, bổ sung test từ chối truy cập tương ứng.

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
