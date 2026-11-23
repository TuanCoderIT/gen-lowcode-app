const fs = require('fs');
const path = require('path');
const {
  makePara,
  makeBullet,
  makeNumberedItem,
  makeSubHeading,
  makeCaption,
  makeDemoPlaceholder,
  makeCodeBox
} = require('./generate_section_2_3');

function buildSection23Content() {
  const parts = [];

  // --- Intro for 2.3 ---
  parts.push(makePara(
    'Dựa trên kết quả phân tích yêu cầu tại Mục 2.2, phần này trình bày chi tiết thiết kế hệ thống của nền tảng. Nội dung thiết kế bao gồm: kiến trúc tổng thể, luồng sinh ứng dụng tự động bằng AI có kiểm soát, mô hình dữ liệu bán cấu trúc, cấu trúc đặc tả ứng dụng (AppSpec), cơ chế kết xuất giao diện động và giải pháp bảo toàn tính toàn vẹn dữ liệu khi tiến hóa lược đồ.'
  ));

  // --- Heading 2.3.1 ---
  // Heading 2.3.1 XML is already in document.xml, we will insert content right after it!
  const p231 = [];
  p231.push(makePara(
    'Hệ thống được thiết kế theo mô hình kiến trúc phân tầng hiện đại trên nền tảng khung ứng dụng Next.js (App Router), kết hợp tối ưu giữa kết xuất phía máy chủ (Server Components / Server Actions) và khả năng tương tác trực quan cao tại phía máy khách (Client Components). Kiến trúc tổng thể được tổ chức thành bốn tầng chính:'
  ));

  p231.push(makeNumberedItem(
    '1.',
    'Tầng giao diện người dùng (Presentation Layer):',
    'Được xây dựng trên nền thư viện React, kết hợp phong cách định kiểu Tailwind CSS và hệ thống thành phần giao diện chuẩn hóa shadcn/ui. Tầng này phân tách thành hai không gian trải nghiệm: không gian quản trị chuyên sâu dành cho người quản trị ứng dụng (điều phối tập trung qua AppClientView bao gồm Biểu mẫu, Bảng dữ liệu, Bảng Kanban và Dashboard) và không gian thu thập dữ liệu công khai thân thiện (PublicFormClient kết hợp PublicFormGuard).'
  ));

  p231.push(makeNumberedItem(
    '2.',
    'Tầng xử lý nghiệp vụ và Động cơ thời gian chạy (Application & Runtime Engine Layer):',
    'Đóng vai trò điều phối lõi thông qua hệ thống Next.js Server Actions không trạng thái (aiActions, runtimeActions, advisorActions, insightActions). Trọng tâm của tầng là Runtime Schema Engine, chịu trách nhiệm chuyển đổi trực tiếp bản đặc tả trừu tượng AppSpec thành các lược đồ kiểm thực Zod tại thời gian chạy (buildRuntimeZod), phục vụ cho cả tác vụ kiểm tra biểu mẫu lẫn xác thực dữ liệu trả về từ AI.'
  ));

  p231.push(makeNumberedItem(
    '3.',
    'Tầng tích hợp trí tuệ nhân tạo (Generative AI Integration Layer):',
    'Đảm nhiệm vai trò trợ lý thông minh, giao tiếp với các mô hình ngôn ngữ lớn (tiêu biểu là Google Gemini qua giao thức chuẩn hóa của Vercel AI SDK). Tầng này thiết lập cơ chế ép buộc đầu ra (Structured Outputs / Schema Constraint) dựa trên Zod Schema, loại bỏ hoàn toàn rủi ro sinh sai cú pháp JSON hoặc sai lệch cấu trúc trường nghiệp vụ.'
  ));

  p231.push(makeNumberedItem(
    '4.',
    'Tầng lưu trữ và truy xuất dữ liệu (Persistence Layer):',
    'Sử dụng hệ quản trị cơ sở dữ liệu quan hệ PostgreSQL với công cụ ánh xạ Prisma ORM. Hệ thống áp dụng mô hình lưu trữ lai (Hybrid Schema): các bảng cố định lưu siêu dữ liệu ứng dụng kết hợp cột dữ liệu JSONB tối ưu hóa nhị phân để lưu trữ cấu trúc động và các bản ghi nghiệp vụ.'
  ));

  const archDiagramLines = [
    'graph TD',
    '    subgraph PresentationLayer ["1. Tầng Giao Diện (Presentation Layer)"]',
    '        UI_Admin["Giao diện Quản trị viên (AppClientView: Form, Table, Kanban, Dashboard)"]',
    '        UI_Public["Giao diện Biểu mẫu Công khai (PublicFormClient & PublicFormGuard)"]',
    '    end',
    '',
    '    subgraph EngineLayer ["2. Tầng Nghiệp vụ & Runtime Engine"]',
    '        SA["Server Actions (aiActions, runtimeActions, advisorActions)"]',
    '        ZodEngine["Runtime Schema Engine (Biên dịch AppSpec -> Dynamic Zod Validator)"]',
    '        DQ["Bộ kiểm tra chất lượng dữ liệu (checkDataQuality Analyzer)"]',
    '    end',
    '',
    '    subgraph AILayer ["3. Tầng Trí tuệ nhân tạo (GenAI Layer)"]',
    '        Gemini["Mô hình ngôn ngữ lớn (Google Gemini)"]',
    '        SchemaConstraint["Bộ ràng buộc cấu trúc đầu ra (Zod Output Schema Constraint)"]',
    '    end',
    '',
    '    subgraph PersistenceLayer ["4. Tầng Lưu trữ dữ liệu (Persistence Layer)"]',
    '        Prisma["Prisma ORM"]',
    '        Postgres[("PostgreSQL Database (Bảng AppDefinition & AppDataRecord - JSONB)")]',
    '    end',
    '',
    '    UI_Admin -->|Gọi Server Action| SA',
    '    UI_Public -->|Gửi bản ghi công khai| SA',
    '    SA --> ZodEngine',
    '    SA --> DQ',
    '    SA <-->|Yêu cầu tạo/tinh chỉnh lược đồ| SchemaConstraint',
    '    SchemaConstraint <--> Gemini',
    '    SA --> Prisma',
    '    Prisma --> Postgres'
  ];
  p231.push(makeCodeBox(archDiagramLines));
  p231.push(makeCaption('Hình 2.3. Sơ đồ kiến trúc tổng thể hệ thống nền tảng Low-code'));

  // --- Heading 2.3.2 ---
  const p232 = [];
  p232.push(makePara(
    'Quy trình chuyển đổi một câu lệnh mô tả nghiệp vụ bằng ngôn ngữ tự nhiên từ người dùng thành một ứng dụng quản trị hoàn chỉnh được thực hiện thông qua quy trình bốn giai đoạn tuần tự nghiêm ngặt, bảo đảm tính xác thực và không phá hủy hệ thống:'
  ));

  p232.push(makeBullet(
    'Giai đoạn 1 - Tiếp nhận và bổ sung ngữ cảnh:',
    'Người dùng nhập yêu cầu qua giao diện LandingPromptForm. Hệ thống đóng gói yêu cầu cùng System Instruction chi tiết, quy định rõ nguyên tắc thiết kế thực thể, quy ước đặt tên kỹ thuật (snake_case), các kiểu trường được phép sử dụng và các quy tắc kiểm tra tương ứng.'
  ));

  p232.push(makeBullet(
    'Giai đoạn 2 - Sinh đặc tả có cấu trúc:',
    'Yêu cầu được chuyển đến mô hình ngôn ngữ lớn (Google Gemini) kèm ràng buộc cấu trúc schema chặt chẽ. AI phân tích ngữ nghĩa, suy diễn ra danh sách thực thể, các trường dữ liệu, kiểu dữ liệu phù hợp, trạng thái quy trình làm việc và cấu hình biểu mẫu công khai.'
  ));

  p232.push(makeBullet(
    'Giai đoạn 3 - Thẩm định cú pháp và lưu trữ:',
    'Dữ liệu JSON sinh ra từ AI được đưa qua bộ kiểm tra AppSpecSchema.parse() của Zod. Nếu vượt qua kiểm tra, hệ thống lưu bản ghi mới vào bảng AppDefinition trong cơ sở dữ liệu và trả về mã định danh appId. Nếu có lỗi cấu trúc, hệ thống ghi nhận lỗi và yêu cầu AI tái sinh hoặc thông báo cho người dùng.'
  ));

  p232.push(makeBullet(
    'Giai đoạn 4 - Khởi tạo môi trường thời gian chạy (Runtime):',
    'Trình duyệt được chuyển hướng đến đường dẫn /app/[appId]. Tại đây, Runtime Engine đọc cấu hình spec, tự động dựng form nhập liệu, bảng tra cứu, bảng Kanban và bảng thống kê chỉ trong một lần tải.'
  ));

  const seqDiagramLines = [
    'sequenceDiagram',
    '    autonumber',
    '    actor Admin as Người quản trị',
    '    participant UI as Giao diện Landing (LandingPromptForm)',
    '    participant SA as Server Action (generateAppAction)',
    '    participant AI as Gemini AI Service',
    '    participant Engine as Runtime Zod Engine',
    '    participant DB as Cơ sở dữ liệu (PostgreSQL)',
    '',
    '    Admin->>UI: Nhập mô tả nghiệp vụ (VD: "Quản lý tuyển sinh...")',
    '    UI->>SA: Gửi prompt yêu cầu',
    '    SA->>AI: Truyền prompt kèm System Instruction & AppSpecSchema',
    '    Note over AI: Phân tích thực thể, các trường,<br/>kiểu dữ liệu và quan hệ',
    '    AI-->>SA: Trả về cấu trúc JSON AppSpec',
    '    SA->>Engine: Thẩm định cú pháp AppSpec qua AppSpecSchema.parse()',
    '    alt Đặc tả hợp lệ',
    '        SA->>DB: Lưu AppDefinition (name, description, spec)',
    '        DB-->>SA: Trả về appId được tạo',
    '        SA-->>UI: Phản hồi thành công kèm chuyển hướng',
    '        UI->>Admin: Điều hướng sang không gian ứng dụng /app/[appId]',
    '    else Đặc tả sai định dạng',
    '        SA-->>UI: Báo lỗi và ghi log hệ thống',
    '        UI->>Admin: Thông báo yêu cầu thử lại hoặc làm rõ mô tả',
    '    end'
  ];
  p232.push(makeCodeBox(seqDiagramLines));
  p232.push(makeCaption('Hình 2.4. Sơ đồ tuần tự luồng tạo lập ứng dụng bằng AI'));

  // --- Heading 2.3.3 ---
  const p233 = [];
  p233.push(makePara(
    'Khác với các hệ thống quản trị truyền thống đòi hỏi phải khởi tạo bảng vật lý mới mỗi khi có nghiệp vụ phát sinh, đề tài thiết kế mô hình dữ liệu bán cấu trúc (Semi-structured Storage) dựa trên hai thực thể cốt lõi trong PostgreSQL. Mô hình này triệt tiêu hoàn toàn nhu cầu chạy migration cơ sở dữ liệu khi cấu trúc ứng dụng thay đổi.'
  ));

  const erdLines = [
    'erDiagram',
    '    AppDefinition ||--o{ AppDataRecord : "chứa các bản ghi dữ liệu"',
    '    ',
    '    AppDefinition {',
    '        String id PK "Mã định danh ứng dụng (cuid)"',
    '        String name "Tên ứng dụng quản trị"',
    '        String description "Mô tả mục đích ứng dụng"',
    '        Json spec "Đặc tả cấu trúc AppSpec (JSONB)"',
    '        DateTime createdAt "Thời điểm khởi tạo"',
    '        DateTime updatedAt "Thời điểm cập nhật gần nhất"',
    '    }',
    '',
    '    AppDataRecord {',
    '        String id PK "Mã định danh bản ghi dữ liệu"',
    '        String appId FK "Khóa ngoại liên kết AppDefinition"',
    '        String entityName "Tên thực thể trong AppSpec"',
    '        Json data "Dữ liệu nghiệp vụ thực tế (JSONB)"',
    '        DateTime createdAt "Thời điểm tạo bản ghi"',
    '        DateTime updatedAt "Thời điểm cập nhật bản ghi"',
    '    }'
  ];
  p233.push(makeCodeBox(erdLines));
  p233.push(makeCaption('Hình 2.5. Sơ đồ quan hệ thực thể mức vật lý của hệ thống'));

  p233.push(makeSubHeading('Chi tiết các bảng dữ liệu mức vật lý:'));
  p233.push(makeNumberedItem(
    '1.',
    'Bảng AppDefinition:',
    'Lưu trữ siêu dữ liệu định nghĩa ứng dụng. Cột id sử dụng kiểu chuỗi định danh duy nhất (CUID). Cột name lưu tên hiển thị của ứng dụng. Cột description lưu tóm tắt mục tiêu nghiệp vụ. Cột spec có kiểu JSONB lưu trữ toàn bộ cây cấu trúc AppSpec (danh sách thực thể, định nghĩa trường, bộ lọc đã lưu, cấu hình form công khai và quy trình chuyển đổi trạng thái).'
  ));

  p233.push(makeNumberedItem(
    '2.',
    'Bảng AppDataRecord:',
    'Lưu trữ dữ liệu nghiệp vụ thực tế do người dùng nhập hoặc gửi từ biểu mẫu công khai. Cột id là khóa chính của bản ghi. Cột appId đóng vai trò khóa ngoại liên kết tới AppDefinition. Cột entityName lưu chuỗi định danh thực thể (ví dụ: "hoc_vien", "lop_hoc"). Cột data có kiểu JSONB lưu trữ đối tượng dữ liệu thực tế gồm các cặp khóa - giá trị. Cơ sở dữ liệu được cấu hình chỉ mục kép @@index([appId, entityName]) giúp tối ưu hóa hiệu năng truy vấn và lọc dữ liệu hàng triệu bản ghi.'
  ));

  // --- Heading 2.3.4 ---
  const p234 = [];
  p234.push(makePara(
    'Đặc tả ứng dụng (AppSpec) là thành phần hạt nhân mô tả toàn bộ cấu trúc dữ liệu, quy tắc logic và giao diện hiển thị dưới dạng cấu trúc JSON chuẩn hóa. Cấu trúc đặc tả này độc lập với cơ sở dữ liệu và công nghệ giao diện, tạo điều kiện thuận lợi cho việc kiểm thử, nhập xuất và tiến hóa hệ thống.'
  ));

  const jsonSpecLines = [
    '{',
    '  "name": "Quản lý Đào tạo và Học viên",',
    '  "description": "Theo dõi học viên, khóa học và điểm danh lớp học",',
    '  "entities": [',
    '    {',
    '      "name": "hoc_vien",',
    '      "label": "Học viên",',
    '      "primaryField": "ho_ten",',
    '      "fields": [',
    '        {',
    '          "name": "ho_ten",',
    '          "label": "Họ và tên",',
    '          "type": "text",',
    '          "required": true,',
    '          "isPublic": true',
    '        },',
    '        {',
    '          "name": "email",',
    '          "label": "Địa chỉ Email",',
    '          "type": "email",',
    '          "required": true,',
    '          "isPublic": true',
    '        },',
    '        {',
    '          "name": "so_dien_thoai",',
    '          "label": "Số điện thoại",',
    '          "type": "phone",',
    '          "required": true,',
    '          "isPublic": true',
    '        },',
    '        {',
    '          "name": "trang_thai",',
    '          "label": "Trạng thái học tập",',
    '          "type": "select",',
    '          "required": true,',
    '          "options": ["Đang tư vấn", "Đã nhập học", "Đã tốt nghiệp", "Bảo lưu"],',
    '          "defaultValue": "Đang tư vấn",',
    '          "isPublic": false',
    '        },',
    '        {',
    '          "name": "hoc_phi",',
    '          "label": "Học phí đã đóng",',
    '          "type": "currency",',
    '          "required": false,',
    '          "isPublic": false',
    '        }',
    '      ]',
    '    }',
    '  ],',
    '  "publicFormConfig": {',
    '    "isEnabled": true,',
    '    "allowDuplicate": false,',
    '    "thankYouMessage": "Cảm ơn bạn đã gửi thông tin đăng ký học viên!"',
    '  }',
    '}'
  ];
  p234.push(makeCodeBox(jsonSpecLines));
  p234.push(makeCaption('Bản thể hiện cấu trúc JSON điển hình của đặc tả AppSpec'));

  p234.push(makeSubHeading('Các thuộc tính cốt lõi của trường dữ liệu (FieldSpec):'));
  p234.push(makeBullet(
    'name:',
    'Khóa định danh kỹ thuật (chuỗi snake_case), ánh xạ trực tiếp thành thuộc tính trong JSONB của bản ghi.'
  ));
  p234.push(makeBullet(
    'label:',
    'Tên hiển thị bằng tiếng Việt thân thiện với người sử dụng trên form và tiêu đề cột bảng.'
  ));
  p234.push(makeBullet(
    'type:',
    'Kiểu dữ liệu cơ sở gồm: text (văn bản ngắn), textarea (đoạn văn), number (số), currency (tiền tệ), date (ngày tháng), select (danh sách chọn một), boolean (đúng/sai), email (thư điện tử), phone (số điện thoại) và relation (quan hệ liên kết thực thể).'
  ));
  p234.push(makeBullet(
    'required:',
    'Giá trị boolean quy định trường bắt buộc phải có dữ liệu khi tạo mới hoặc cập nhật bản ghi.'
  ));
  p234.push(makeBullet(
    'isPublic:',
    'Cờ phân quyền thu thập dữ liệu công khai. Chỉ những trường có isPublic: true mới xuất hiện trên biểu mẫu chia sẻ bên ngoài, bảo đảm an toàn dữ liệu nội bộ.'
  ));
  p234.push(makeBullet(
    'options / defaultValue:',
    'Danh sách các giá trị hợp lệ đối với trường kiểu select và giá trị mặc định được tự động gán khi khởi tạo bản ghi.'
  ));
  p234.push(makeBullet(
    'validation:',
    'Các điều kiện kiểm tra mở rộng như giá trị số nhỏ nhất (min), lớn nhất (max), hoặc biểu thức chính quy (pattern) đi kèm thông báo lỗi tùy biến (message).'
  ));

  // --- Heading 2.3.5 ---
  const { buildSection235Wireframes } = require('./generate_wireframe_section');
  const p235 = [buildSection235Wireframes()];

  // --- Heading 2.3.6 ---
  const p236 = [];
  p236.push(makePara(
    'Một trong những thách thức kỹ thuật lớn nhất của nền tảng phát triển ứng dụng ít mã là quản trị sự tiến hóa của lược đồ (Schema Evolution) khi người dùng yêu cầu chỉnh sửa, bổ sung hoặc loại bỏ trường dữ liệu sau khi hệ thống đã vận hành và lưu trữ dữ liệu thực tế. Đề tài giải quyết triệt để thách thức này bằng hai cơ chế chuyên sâu:'
  ));

  p236.push(makeSubHeading('1. Biên dịch lược đồ tại thời gian chạy (Runtime Schema Compilation - buildRuntimeZod)'));
  p236.push(makePara(
    'Thay vì dựa vào các schema tĩnh được biên dịch cứng trước khi chạy ứng dụng, hệ thống xây dựng cơ chế phân tích danh sách FieldSpec của thực thể và động hóa việc sinh đối tượng kiểm thực Zod (z.object({...})) trong bộ nhớ máy chủ:'
  ));
  p236.push(makeBullet(
    'Ép kiểu an toàn (Type Coercion):',
    'Các trường số hoặc tiền tệ được bao bọc bởi z.coerce.number() nhằm tự động chuẩn hóa dữ liệu đầu vào từ chuỗi văn bản của form HTTP sang kiểu số học hợp lệ trước khi thẩm định logic.'
  ));
  p236.push(makeBullet(
    'Quy tắc tương thích ngược (Backward Compatibility):',
    'Các trường không bắt buộc (required: false) tự động được gán các thuộc tính .optional().nullable(). Khi bổ sung một trường mới vào ứng dụng, các bản ghi cũ vốn chưa có trường này vẫn vượt qua kiểm tra hợp lệ mà không phát sinh lỗi ngoại lệ.'
  ));
  p236.push(makeBullet(
    'Kiểm tra định dạng chuyên biệt:',
    'Các trường dạng email và phone được tích hợp sẵn các biểu thức chính quy chuẩn hóa định dạng thư điện tử và cấu trúc số điện thoại di động tại Việt Nam.'
  ));

  p236.push(makeSubHeading('2. Chiến lược tiến hóa lược đồ không phá hủy (Non-destructive Evolution)'));
  p236.push(makePara(
    'Khi người dùng tương tác với AI để cập nhật ứng dụng (thông qua tính năng Refine - refineAppAction):'
  ));
  p236.push(makeBullet(
    'Bảo toàn khóa dữ liệu lịch sử:',
    'Hệ thống chuyển giao cấu trúc AppSpec hiện tại cho AI kèm chỉ thị ưu tiên giữ nguyên danh sách các trường và tên khóa (name) đã có. Các thay đổi chỉ tập trung vào việc bổ sung thêm trường mới, cập nhật nhãn hiển thị hoặc tinh chỉnh danh mục lựa chọn.'
  ));
  p236.push(makeBullet(
    'Lợi thế của kiến trúc tài liệu JSONB:',
    'Do các bản ghi được lưu trữ dưới dạng đối tượng JSONB độc lập trong PostgreSQL, việc thay đổi lược đồ trong spec không làm thay đổi cấu trúc vật lý của cơ sở dữ liệu. Bản ghi cũ giữ nguyên các giá trị ban đầu; khi hiển thị trên giao diện, những trường mới bổ sung sẽ nhận giá trị rỗng hoặc giá trị mặc định được quy định trong spec.'
  ));
  p236.push(makeBullet(
    'Đánh giá và kiểm soát chất lượng dữ liệu (Data Quality Analyzer):',
    'Hệ thống cung cấp công cụ phân tích tự động checkDataQuality. Thuật toán quét toàn bộ bản ghi JSONB hiện có của thực thể để tính toán điểm chất lượng dữ liệu (từ 0 đến 100), thống kê tỷ lệ thiếu dữ liệu của từng trường, phát hiện các giá trị ngoại lai hoặc xung đột kiểu dữ liệu, đồng thời cảnh báo các bản ghi có dấu hiệu trùng lặp để người quản trị kịp thời xử lý.'
  ));

  return {
    intro: parts.join(''),
    p231: p231.join(''),
    p232: p232.join(''),
    p233: p233.join(''),
    p234: p234.join(''),
    p235: p235.join(''),
    p236: p236.join('')
  };
}

module.exports = {
  buildSection23Content
};

