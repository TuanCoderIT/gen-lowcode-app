# GenLCDP — Lần theo mã nguồn để bảo vệ đồ án

Tài liệu này đi từ thao tác của người dùng đến đoạn code xử lý, dữ liệu được truyền và kết quả trả về. Các đoạn trích được rút gọn để luyện giải thích. Bấm vào liên kết để xem hàm đầy đủ trong mã nguồn.

Ví dụ xuyên suốt là app bán hàng có `Customer`, `Product` và `Order`. Một đơn hàng có thể chọn khách, chứa nhiều dòng sản phẩm và chốt tồn kho nếu **AppSpec của app đã cấu hình các chức năng đó**.

## 1. Mở những file nào trước?

| Nếu được hỏi | Mở code ở đâu | Tìm đoạn nào |
|---|---|---|
| Nhập prompt rồi chuyện gì xảy ra? | [LandingPromptForm.tsx](../../components/dynamic/LandingPromptForm.tsx#L53), [aiActions.ts](../../server/actions/aiActions.ts#L135) | `handleGenerate` → `generateAppAction` |
| Gemini được gọi và kiểm tra ở đâu? | [generateAppSpec.ts](../../lib/ai/generateAppSpec.ts#L56) | `generateText` → `parseAppSpecText` → `validateSpec` |
| Cấu trúc của app nằm ở đâu? | [appSpecSchema.ts](../../lib/schemas/appSpecSchema.ts#L360), [schema.prisma](../../prisma/schema.prisma#L57) | `AppSpecSchema`, `AppDefinition`, `AppDataRecord` |
| App đã lưu xuất hiện trên màn hình thế nào? | [Trang app](../../app/app/%5BappId%5D/page.tsx#L20), [AppClientView.tsx](../../components/dynamic/AppClientView.tsx#L1019) | Tải đặc tả và bản ghi đầu tiên, truyền vào các view |
| Form tự dựng và kiểm tra như thế nào? | [DynamicForm.tsx](../../components/dynamic/DynamicForm.tsx#L97), [buildRuntimeZod.ts](../../lib/validation/buildRuntimeZod.ts#L220) | `resolver`, `visibleFields.map`, `buildRuntimeZodSchema` |
| Bấm lưu thì dữ liệu đi đâu? | [AppClientView.tsx](../../components/dynamic/AppClientView.tsx#L348), [runtimeActions.ts](../../server/actions/runtimeActions.ts#L429) | `handleCreate` → `createRecord` → Prisma |
| Ai có quyền làm gì? | [rbac.ts](../../server/security/rbac.ts#L44), [groupAccess.ts](../../server/services/groupAccess.ts#L26) | `resolveAppRole`, `requireAppRole`, `recordAccessScope` |
| Nâng cấp làm sao giữ dữ liệu cũ? | [aiActions.ts](../../server/actions/aiActions.ts#L251), [diffAppSpec.ts](../../lib/schema-evolution/diffAppSpec.ts#L62) | `refineAppAction`, `findBreakingChanges` |

## 2. Đăng nhập và xác định quyền

1. Người dùng bấm đăng nhập. Trang gọi `signIn('credentials', ...)`; khi thành công, `getPostLoginRedirectAction` chọn trang đích. [Trang đăng nhập](../../app/login/page.tsx#L38), [authActions.ts](../../server/actions/authActions.ts#L109)
2. `authorize` của NextAuth chuẩn hóa email, tìm `User` qua Prisma và dùng `bcrypt.compare` so mật khẩu với bản băm. Phiên JWT cho máy chủ biết ID người dùng. Middleware bảo vệ các đường dẫn nội bộ. [auth.ts](../../server/security/auth.ts#L7), [auth.config.ts](../../auth.config.ts#L3), [middleware.ts](../../middleware.ts)
3. Khi action dùng `requireAppRole`, RBAC lấy ID từ phiên rồi đọc lại người dùng trong DB. Nếu là `SUPER_ADMIN`, trả quyền `OWNER` ở app. Nếu ID trùng `ownerId`, cũng là `OWNER`. Các trường hợp còn lại tra `AppMember` theo cặp `appId` và `userId`. Sau đó so thứ bậc vai trò với yêu cầu của action. [rbac.ts](../../server/security/rbac.ts#L34)
4. Quyền app cho biết được làm loại thao tác nào. Phạm vi bản ghi xác định được thao tác trên dòng nào, dựa trên người tạo, người được phân công hoặc nhóm khi app bật cấu hình tương ứng. [businessRecords.ts](../../server/services/businessRecords.ts#L14), [groupAccess.ts](../../server/services/groupAccess.ts#L26)

**Vấn đáp:** “Em ẩn nút lưu với VIEWER, nếu họ vẫn gửi yêu cầu lưu thì sao?” `createRecord` và `updateRecord` yêu cầu tối thiểu `EDITOR` tại server. Nút trên trình duyệt phản ánh quyền để dễ sử dụng. [runtimeActions.ts](../../server/actions/runtimeActions.ts#L445)

## 3. Từ prompt đến app được lưu

### 3.1. Trình duyệt nhận prompt và chọn nhánh

`textarea` cập nhật state `prompt`. Nút tạo ngay gọi `handleGenerate`. Hàm trim chuỗi, báo lỗi nếu rỗng và mở hội thoại tư vấn nếu dưới 15 ký tự **hoặc** dưới 3 từ. Prompt đủ dài được gửi sang server. Khi action trả thành công, trình duyệt chuyển đến `/app/<appId>`. [LandingPromptForm.tsx](../../components/dynamic/LandingPromptForm.tsx#L53)

```tsx
const res = await generateAppAction(targetPrompt);
if (res.success && res.app?.appId) {
  router.push(`/app/${res.app.appId}`);
}
```

Nếu chọn tư vấn, modal gửi tin nhắn và lịch sử tới `sendRequirementChatMessageAction`. Action gọi AI với schema phản hồi riêng cho hội thoại. Khi người dùng chốt yêu cầu, mô tả được dùng cho bước tạo app. Nhánh tạo từ mẫu đi thẳng qua `createAppFromTemplateAction` để kiểm tra và lưu AppSpec có sẵn. [AiRequirementChatModal.tsx](../../components/dynamic/AiRequirementChatModal.tsx#L145), [requirementChatActions.ts](../../server/actions/requirementChatActions.ts#L152), [aiActions.ts](../../server/actions/aiActions.ts#L53)

### 3.2. Server gọi mô hình

`generateAppAction` kiểm tra prompt, gọi `auth`, lấy `ownerId` rồi áp `checkAiRateLimit`. Sau đó lấy Google AI client và gọi `generateAppSpecText`. Prompt nghiệp vụ đi cùng hướng dẫn về entity, kiểu trường, quan hệ và các nghiệp vụ hỗ trợ. System prompt có cấu trúc rút gọn lấy từ `z.toJSONSchema(AppSpecSchema, ...)`. [aiActions.ts](../../server/actions/aiActions.ts#L135), [generateAppSpec.ts](../../lib/ai/generateAppSpec.ts#L24)

### 3.3. Bốn bước kiểm tra sau khi Gemini trả kết quả

| Bước | Đoạn thực hiện | Ví dụ cần giải thích |
|---|---|---|
| Parse JSON | `JSON.parse` trong [parseAppSpecText](../../lib/ai/generateAppSpec.ts#L33) | JSON thiếu dấu ngoặc bị lỗi trước khi vào Zod. Helper chấp nhận tài liệu JSON hoàn chỉnh hoặc một code fence bao cả nội dung. |
| Kiểm tra hình dạng AppSpec | `AppSpecSchema.safeParse(value)` trong [generateAppSpec.ts](../../lib/ai/generateAppSpec.ts#L39) | `fieldName` phải khớp quy tắc đặt tên, `dataType` và `component` phải thuộc các giá trị được khai báo. Zod cũng áp dụng các mặc định đã định nghĩa. |
| Kiểm tra quan hệ và ý nghĩa | `sanitizeGeneratedAppSpec` và `validateAndNormalizeSemanticSpec` trong [aiActions.ts](../../server/actions/aiActions.ts#L166) | Một workflow trỏ vào field trạng thái không hợp lệ có thể bị gỡ. Xem [chuẩn hóa cấu trúc](../../lib/relations/relationUtils.ts#L82) và [kiểm tra ngữ nghĩa](../../lib/schema-evolution/validateSemanticSpec.ts#L49). |
| Kiểm tra tính năng và chính sách | `hideAllFieldsFromPublic` và `assertBusinessConfig` trong [aiActions.ts](../../server/actions/aiActions.ts#L172) | App mới tắt public form và đặt các field về riêng tư. Hành động nghiệp vụ, công thức, lịch, nhóm và mẫu in được kiểm tra theo cấu hình. [businessRecords.ts](../../server/services/businessRecords.ts#L32) |

Đoạn chính trong helper là:

```ts
candidate = parseAppSpecText(result.text);
const spec = validateSpec ? validateSpec(candidate) : candidate;
return spec;
```

`result.text` đến từ `generateText`. Khi JSON hoặc kiểm tra AppSpec thất bại, hoặc hết thời gian, helper có thể gọi thêm một lần. Mỗi lần có timeout 60 giây ở luồng tạo app. Lỗi validation có thể được đưa vào prompt lần hai để sửa. Lỗi API khác đi theo nhánh trả lỗi. [generateAppSpec.ts](../../lib/ai/generateAppSpec.ts#L56)

### 3.4. Lưu thiết kế và trả về `appId`

1. Action kiểm tra trùng `appId` và thêm hậu tố khi cần.
2. `prisma.appDefinition.create` lưu tên, `ownerId` và `spec`. `prisma.appMember.upsert` ghi vai trò `OWNER` cho người tạo. Đây là hai lời gọi ghi riêng trong action hiện tại.
3. Action trả `{ success: true, app: savedApp }`. `appId` từ kết quả được dùng để mở route của app. [aiActions.ts](../../server/actions/aiActions.ts#L205)

**Vấn đáp:** “Zod xác nhận app đã đúng hoàn toàn chưa?” Zod xác nhận cấu trúc. Chuẩn hóa và kiểm tra nghiệp vụ xử lý các ràng buộc giữa những phần cấu hình. Việc mô tả có đúng nhu cầu thực tế hay chưa vẫn cần người dùng kiểm tra.

## 4. Từ AppSpec đã lưu đến màn hình app

### 4.1. Trang server tải dữ liệu ban đầu

`DynamicAppPage` lấy `appId` từ route → tìm `AppDefinition` → chuẩn hóa cấu trúc → xác định vai trò bằng `getAppUserRole` → chọn entity đầu tiên phù hợp → gọi `getRecords` → truyền `appSpec`, `initialRecords`, vai trò và người dùng vào `AppClientView`. Đường đọc trang app này dùng `sanitizeAppSpecStructure` trên spec đã lưu. Lần parse Zod của **đầu ra AI** nằm trong luồng tạo ở mục 3. [Trang app](../../app/app/%5BappId%5D/page.tsx#L20)

Khi đổi entity, `handleEntityChange` gọi `refreshRecords`. Client đổi bản ghi từ dạng `{ id, data, updatedAt, ... }` sang `{ ...data, id }` cho các view và giữ `updatedAt` riêng để dùng cho thao tác có kiểm tra phiên bản. [AppClientView.tsx](../../components/dynamic/AppClientView.tsx#L304)

### 4.2. Metadata biến thành component

Ví dụ rút gọn về field chọn khách trên đơn hàng:

```json
{
  "fieldName": "customer_id",
  "label": "Khách hàng",
  "dataType": "string",
  "component": "Select",
  "required": true,
  "relation": { "targetEntity": "Customer", "displayField": "full_name" }
}
```

`DynamicForm` lặp `visibleFields`. Nhánh field liên kết dùng `RelationSelect`, gọi `getRecords(appId, targetEntity)` để xây lựa chọn. Người dùng thấy `full_name`, còn giá trị lưu ở `customer_id` là ID bản ghi khách. Field thường được dựng theo metadata kiểu và component của nó. `visibleWhen` được tính trên giá trị form hiện tại. [DynamicForm.tsx](../../components/dynamic/DynamicForm.tsx#L159), [RelationSelect.tsx](../../components/dynamic/fields/RelationSelect.tsx#L32)

| View | Cách hoạt động trong code |
|---|---|
| Bảng | `DynamicTable` lấy những field dùng làm cột, dựng cấu hình cột từ `fieldName` và định dạng giá trị. [DynamicTable.tsx](../../components/dynamic/DynamicTable.tsx#L124) |
| Dashboard | `DynamicDashboard` tính chỉ số số học và phân bố từ `fields` và `data` được truyền vào. Khi người dùng yêu cầu nhận xét, `AiNarrativePanel` gọi action AI với số liệu đã tổng hợp. [DynamicDashboard.tsx](../../components/dynamic/DynamicDashboard.tsx#L56), [AiNarrativePanel.tsx](../../components/dynamic/AiNarrativePanel.tsx#L55) |
| Kanban | Chọn field trạng thái và tạo lane từ lựa chọn. Kéo thả gọi `canTransition`, sau đó gọi `onStatusChange` nếu hợp lệ. `AppClientView` cập nhật giao diện trước, gọi `updateRecord` và khôi phục trạng thái hiển thị nếu lưu thất bại. [DynamicKanban.tsx](../../components/dynamic/DynamicKanban.tsx#L80), [AppClientView.tsx](../../components/dynamic/AppClientView.tsx#L399) |

**Vấn đáp:** “Vì sao hai app khác nhau dùng một `DynamicForm`?” Chúng truyền các mảng `fields` khác nhau vào cùng component. Thêm một field thuộc kiểu đã hỗ trợ là thay metadata. Thêm một kiểu hoàn toàn mới cần mở rộng schema, renderer và validation tương ứng.

## 5. Từ bấm Lưu đến ghi bản ghi

### 5.1. Zod của form nằm ở resolver

`handleSubmit(onFormSubmit)` của React Hook Form chạy resolver. Resolver xác định field đang hiển thị, xây schema kiểm tra giá trị nhập và chuẩn bị dữ liệu chứng từ trước khi gọi `zodResolver`. Khi kiểm tra thành công, `onFormSubmit` chuyển dữ liệu đã xử lý cho callback tạo hoặc sửa. [DynamicForm.tsx](../../components/dynamic/DynamicForm.tsx#L97)

```ts
const visibleFields = getVisibleFields(fields, values);
const schema = buildRuntimeZodSchema(visibleFields);
// Bên trong nhánh try của resolver
return zodResolver(schema)(prepareDocumentData(visibleFields, values), context, options);
```

`buildRuntimeZodSchema` lặp metadata và tạo đối tượng có key là `fieldName`. Kiểu số, trường bắt buộc, giới hạn và điều kiện được chuyển thành quy tắc Zod. Schema này kiểm tra **giá trị record**. `AppSpecSchema` kiểm tra **bản thiết kế chứa metadata**. [buildRuntimeZod.ts](../../lib/validation/buildRuntimeZod.ts#L220)

### 5.2. Đọc, tạo, sửa và xóa phía server

| Thao tác | Chuỗi xử lý và điểm dừng khi bị hỏi |
|---|---|
| Đọc | `getRecords` kiểm tra `VIEWER`, ghép `appId`, `entityName` và phạm vi `recordAccessScope`, rồi truy vấn Prisma. Có nhánh đọc hạn chế cho lựa chọn liên kết của public form. [runtimeActions.ts](../../server/actions/runtimeActions.ts#L113) |
| Tạo | `handleCreate` truyền `appId`, `entityName`, `data`. `createRecord` chặn entity hệ thống, yêu cầu `EDITOR`, chạy kiểm tra tương ứng với nghiệp vụ, nhóm, quan hệ và lịch, rồi tạo `AppDataRecord`. Luồng ghi audit và kích hoạt webhook tại các điểm đã tích hợp. [AppClientView.tsx](../../components/dynamic/AppClientView.tsx#L348), [runtimeActions.ts](../../server/actions/runtimeActions.ts#L429) |
| Sửa | `handleUpdate` thêm ID record. `updateRecord` kiểm tra phạm vi ghi, quan hệ và các ràng buộc theo entity. Nhánh nghiệp vụ/chứng từ có thể gộp dữ liệu cũ, giữ trường do server quản lý và kiểm tra phiên bản ghi. [runtimeActions.ts](../../server/actions/runtimeActions.ts#L521) |
| Xóa | `deleteRecord` yêu cầu tối thiểu `EDITOR`, kiểm tra phạm vi, chứng từ đã chốt và tham chiếu trước khi xóa. `editorCanDelete` hiện giới hạn nút xóa ở UI, action chưa kiểm tra cờ này. [runtimeActions.ts](../../server/actions/runtimeActions.ts#L644), [AppClientView.tsx](../../components/dynamic/AppClientView.tsx#L245) |

Sau khi ghi thành công, client cập nhật state hoặc tải lại. Các nhánh nghiệp vụ, chứng từ và lịch cần đọc kết quả server vì có thể có giá trị được tính hoặc bổ sung ở đó. DB lưu `appId`, `entityName` và payload JSONB trong `AppDataRecord`. `AppDefinition.spec` giữ bản thiết kế. [AppClientView.tsx](../../components/dynamic/AppClientView.tsx#L348), [schema.prisma](../../prisma/schema.prisma#L57)

**Vấn đáp:** “Server có kiểm tra Zod giống form cho mọi CRUD không?” `prepareBusinessRecord` gọi `buildRuntimeZodSchema(...).safeParse(...)`. Public submit cũng có kiểm tra Zod riêng. Với CRUD chung, mức kiểm tra phụ thuộc nhánh xử lý. Quyền, quan hệ và validation giá trị là ba lớp kiểm tra khác nhau. [businessRecords.ts](../../server/services/businessRecords.ts#L102), [publicForm.ts](../../lib/public-form/publicForm.ts#L104)

## 6. Ba luồng nghiệp vụ dễ được hỏi sâu

### 6.1. Chốt đơn có nhiều dòng hàng

1. Khi người dùng chọn nút nghiệp vụ trong `DynamicTable`, callback do `AppClientView` truyền vào gọi `runBusinessAction`. Action nhận `appId`, `entityName`, `recordId`, `actionId` và `expectedVersion`. [AppClientView.tsx](../../components/dynamic/AppClientView.tsx#L1044), [businessActions.ts](../../server/actions/businessActions.ts#L68)
2. Trong transaction, server tải AppSpec và cấu hình hành động, kiểm tra vai trò tối thiểu, phạm vi bản ghi, lần chốt trước, `updatedAt` và điều kiện nghiệp vụ. Giá trị dòng hàng và công thức được chuẩn bị bằng `prepareDocumentData`. [businessActions.ts](../../server/actions/businessActions.ts#L113), [documentFields.ts](../../lib/validation/documentFields.ts)
3. `postStock` gom các dòng trùng sản phẩm, tìm bản ghi sản phẩm được phép cập nhật, tính tồn mới và từ chối nếu tồn âm. Sau đó server cập nhật đơn và ghi audit trong cùng transaction. Nếu một bước ném lỗi, các thay đổi trong transaction bị hủy. [stockPosting.ts](../../server/services/stockPosting.ts#L31), [businessActions.ts](../../server/actions/businessActions.ts#L143)

**Vấn đáp:** “Tại sao không kéo Kanban sang Đã chốt để thay thao tác chốt?” Kéo Kanban chủ yếu thay giá trị trạng thái. Hành động chốt thực hiện kiểm tra điều kiện, cập nhật tồn và ghi nhận chốt cùng nhau. Với field trạng thái do nghiệp vụ quản lý, `handleStatusChange` hướng người dùng sang nút hành động. [AppClientView.tsx](../../components/dynamic/AppClientView.tsx#L399)

### 6.2. Khách gửi biểu mẫu công khai

`/share/[appId]` chọn entity và field công khai từ AppSpec. `PublicFormGuard` gọi `submitPublicRecordAction`. Server kiểm tra tín hiệu chống bot và giới hạn lượt gửi, tải đặc tả rồi gọi `validatePublicSubmission`. Hàm này kiểm tra bật/tắt, hạn, entity, lọc payload theo field công khai và gọi Zod runtime. Action tiếp tục kiểm tra trùng nếu cấu hình, áp quy tắc lịch hoặc chứng từ liên quan, rồi lưu bản ghi và audit. [Trang chia sẻ](../../app/share/%5BappId%5D/page.tsx), [PublicFormGuard.tsx](../../components/dynamic/PublicFormGuard.tsx#L57), [runtimeActions.ts](../../server/actions/runtimeActions.ts#L870), [publicForm.ts](../../lib/public-form/publicForm.ts#L79)

**Vấn đáp:** “Khách tự gửi thêm field `status` có ghi được không?” Máy chủ xây payload từ các field công khai đã chọn. Các trường trạng thái do booking hoặc nghiệp vụ quản lý được loại khỏi danh sách nhập công khai. Server có thể gán trạng thái khởi tạo theo cấu hình. [publicForm.ts](../../lib/public-form/publicForm.ts#L16), [runtimeActions.ts](../../server/actions/runtimeActions.ts#L937)

### 6.3. Đặt lịch và chống trùng tài nguyên

Form công khai lấy khung giờ qua `getPublicBookingSlotsAction`. Khi gửi, `assertPublicBookingSlot` kiểm tra slot theo cấu hình và múi giờ. `assertBookingAvailable` kiểm tra thời gian, tài nguyên và lịch chiếm chỗ chồng lên khoảng yêu cầu. Việc kiểm tra và ghi lịch ở các luồng tích hợp dùng `withBookingTransaction`. Khi xem lịch nội bộ, `getBookingCalendarAction` yêu cầu `VIEWER` và áp phạm vi record. [bookingActions.ts](../../server/actions/bookingActions.ts#L16), [bookingRecords.ts](../../server/services/bookingRecords.ts#L37), [bookingActions.ts](../../server/actions/bookingActions.ts#L83)

## 7. Nâng cấp AppSpec và bảo toàn dữ liệu

### 7.1. Refine trực tiếp

`AppClientView` nhận yêu cầu sửa → `refineAppAction` yêu cầu `ADMIN` → đọc AppSpec hiện tại → gửi đặc tả hiện tại cùng yêu cầu sang Gemini → parse và chuẩn hóa kết quả → áp `applyRefinePolicy` và kiểm tra nghiệp vụ → giữ `appId` → đọc bản ghi hiện có → `findBreakingChanges` → lưu snapshot và cập nhật `AppDefinition` nếu tương thích. [AppClientView.tsx](../../components/dynamic/AppClientView.tsx#L470), [aiActions.ts](../../server/actions/aiActions.ts#L251)

```ts
const issues = findBreakingChanges(currentSpec, updatedSpec, records as ExistingRecord[]);
// Khi issues có phần tử, action trả lỗi trước khi lưu.
```

`findBreakingChanges` kiểm tra trên dữ liệu đang có, chẳng hạn **bỏ mã trạng thái đã lưu** hoặc **đổi trường có dữ liệu sang kiểu không tương thích**. Đổi `label` từ “Điện thoại” thành “SĐT liên hệ” vẫn đọc được dữ liệu nếu giữ `fieldName: phone_number`. Quy tắc giữ định danh được nêu trong prompt refine. Hàm so sánh tập trung vào thay đổi ảnh hưởng dữ liệu hiện có, nên cần giải thích đúng phạm vi khi được hỏi về một trường trống. [diffAppSpec.ts](../../lib/schema-evolution/diffAppSpec.ts#L62)

### 7.2. Copilot và khôi phục

- `sendAppCopilotMessageAction` có thể trả lời chẩn đoán hoặc chuẩn bị danh sách thay đổi và preview. Khi người dùng duyệt, `applyAppCopilotChangeAction` kiểm tra quyền và `baseUpdatedAt`, áp lại thao tác vào bản hiện tại, kiểm tra dữ liệu cũ rồi lưu spec, snapshot và audit trong transaction. [appCopilotActions.ts](../../server/actions/appCopilotActions.ts#L169), [appCopilotActions.ts](../../server/actions/appCopilotActions.ts#L331)
- `restorePreviousSpecAction` đọc snapshot mới nhất từ `__spec_history`, kiểm tra tương thích với record hiện tại rồi thay AppSpec. Giá trị restore là cấu hình ứng dụng. Record nghiệp vụ đã xóa cần cơ chế sao lưu dữ liệu riêng. [specHistoryActions.ts](../../server/actions/specHistoryActions.ts#L12)

## 8. Các luồng còn lại cần biết điểm vào

| Luồng | Mở file và lần theo |
|---|---|
| Mời hoặc đổi quyền thành viên | `inviteAppMemberAction` tìm tài khoản theo email và upsert `AppMember`. `updateAppMemberRoleAction` kiểm tra `ADMIN`, app tương ứng và vai trò đích, bảo vệ `OWNER`. [memberActions.ts](../../server/actions/memberActions.ts#L95) |
| Tham gia qua portal | `registerAndJoinPortalAction` hoặc `joinPortalExistingSessionAction` kiểm tra app bật cổng, tên miền/mã mời nếu có, rồi cấp membership theo vai trò mặc định. [portalActions.ts](../../server/actions/portalActions.ts#L123), [portalActions.ts](../../server/actions/portalActions.ts#L223) |
| Nhập Excel/CSV | Wizard ghép cột vào `fieldName`, dùng Zod runtime kiểm tra dòng, rồi gửi `bulkImportRecordsAction`. Server yêu cầu `EDITOR` và áp quy tắc bổ sung theo entity. [ImportDataWizard.tsx](../../components/dynamic/ImportDataWizard.tsx#L163), [runtimeActions.ts](../../server/actions/runtimeActions.ts#L745) |
| Lưu chế độ xem và xuất dữ liệu | `SavedViewsBar` giữ loại view, filter và sort. Các action kiểm tra `EDITOR` để sửa cấu hình view lưu trong AppSpec. Export dùng dữ liệu đã tải qua helper client. [SavedViewsBar.tsx](../../components/dynamic/SavedViewsBar.tsx), [savedViewActions.ts](../../server/actions/savedViewActions.ts#L60), [exportRecords.ts](../../lib/utils/exportRecords.ts) |
| AI nhận xét dashboard | `AppClientView` tạo aggregate → `AiNarrativePanel` gửi action khi bấm phân tích → kiểm tra `VIEWER`, giới hạn AI → `generateObject` với `NarrativeInsightSchema`. [AppClientView.tsx](../../components/dynamic/AppClientView.tsx#L270), [insightActions.ts](../../server/actions/insightActions.ts#L36) |
| Sinh dữ liệu mẫu | `generateMockDataAction` hoặc `generateAllMockDataAction` kiểm tra `EDITOR`, sinh dữ liệu theo entity và quan hệ, chuẩn bị trước khi lưu. [aiActions.ts](../../server/actions/aiActions.ts#L763) |
| Tải tệp và webhook | `uploadFileAction` kiểm tra quyền, kích thước và loại tệp rồi gọi `storeFile`. CRUD có cấu hình webhook đi qua `triggerAppWebhook`. [runtimeActions.ts](../../server/actions/runtimeActions.ts#L242), [fileStorage.ts](../../server/services/fileStorage.ts), [triggerWebhook.ts](../../server/services/triggerWebhook.ts) |

## 9. Cách ôn ngay trên IDE

Mở `LandingPromptForm` → `generateAppAction` → `generateAppSpecText` → `DynamicAppPage` → `DynamicForm` → `createRecord`. Tại mỗi bước, tập trả lời bốn câu: **đầu vào là gì, hàm nào xử lý, sai thì dừng ở đâu, đầu ra chuyển cho ai**.

Thử chỉ tay vào đúng đoạn cho các câu giáo viên có thể hỏi tiếp:

| Câu hỏi | Đoạn cần chỉ và giải thích |
|---|---|
| “Sai JSON thì lỗi trước hay sau Zod?” | `JSON.parse` đứng trước `AppSpecSchema.safeParse`. [generateAppSpec.ts](../../lib/ai/generateAppSpec.ts#L33) |
| “Field `Customer` xuất hiện ở form mà ai cũng dùng chung component?” | `visibleFields.map` và nhánh relation chọn component và nguồn dữ liệu theo metadata. [DynamicForm.tsx](../../components/dynamic/DynamicForm.tsx#L159) |
| “Trường thiếu dữ liệu bắt buộc bị báo lỗi ở đâu?” | Chỉ resolver form, rồi chỉ lại validation server của nhánh cụ thể nếu đang demo public form hoặc nghiệp vụ. [DynamicForm.tsx](../../components/dynamic/DynamicForm.tsx#L97), [businessRecords.ts](../../server/services/businessRecords.ts#L102) |
| “Quyền xem của một thành viên cùng app nhưng khác nhóm?” | `recordAccessScope` bổ sung điều kiện truy vấn theo ghi danh. [groupAccess.ts](../../server/services/groupAccess.ts#L26) |
| “Có bằng chứng kiểm tra lỗi hay từ chối quyền không?” | Xem test sinh JSON, test action từ chối trước khi gọi AI/DB, và test chốt chứng từ. [generateAppSpec.test.ts](../../tests/generateAppSpec.test.ts#L25), [appSpecGenerationAccess.test.ts](../../tests/appSpecGenerationAccess.test.ts#L18), [businessActions.test.ts](../../tests/businessActions.test.ts#L109) |

Khi luyện nói, ưu tiên giải thích đường đi của một giá trị cụ thể. Chẳng hạn `customer_id` bắt đầu là metadata của ô chọn, nhận ID khách từ `RelationSelect`, qua form resolver và kiểm tra tham chiếu của server, rồi nằm trong `AppDataRecord.data` của đơn hàng. Một ví dụ như vậy nối được kiến trúc, giao diện, validation và lưu trữ trong cùng câu trả lời.
