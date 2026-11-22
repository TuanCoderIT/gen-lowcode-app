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

function escapeXml(unsafe) {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function makeWordTable(headers, rows, colWidths = []) {
  const totalWidth = colWidths.reduce((a, b) => a + b, 0) || 9000;
  
  const gridCols = colWidths.map(w => `<w:gridCol w:w="${w}"/>`).join('');

  // Header row
  const headerCells = headers.map((h, i) => {
    const w = colWidths[i] || Math.floor(totalWidth / headers.length);
    return `
      <w:tc>
        <w:tcPr>
          <w:tcW w:w="${w}" w:type="dxa"/>
          <w:shd w:val="clear" w:color="auto" w:fill="E9ECEF"/>
          <w:tcMar>
            <w:top w:w="120" w:type="dxa"/>
            <w:left w:w="140" w:type="dxa"/>
            <w:bottom w:w="120" w:type="dxa"/>
            <w:right w:w="140" w:type="dxa"/>
          </w:tcMar>
          <w:vAlign w:val="center"/>
        </w:tcPr>
        <w:p>
          <w:pPr>
            <w:spacing w:before="60" w:after="60" w:line="240" w:lineRule="auto"/>
            <w:jc w:val="center"/>
            <w:rPr>
              <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
              <w:b/><w:bCs/>
              <w:sz w:val="24"/><w:szCs w:val="24"/>
            </w:rPr>
          </w:pPr>
          <w:r>
            <w:rPr>
              <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
              <w:b/><w:bCs/>
              <w:sz w:val="24"/><w:szCs w:val="24"/>
            </w:rPr>
            <w:t xml:space="preserve">${escapeXml(h)}</w:t>
          </w:r>
        </w:p>
      </w:tc>
    `;
  }).join('');

  const headerTr = `<w:tr><w:trPr><w:tblHeader/></w:trPr>${headerCells}</w:tr>`;

  // Data rows
  const dataTrs = rows.map((row, rIdx) => {
    const bgFill = rIdx % 2 === 1 ? 'F8F9FA' : 'FFFFFF';
    const cells = row.map((cellText, i) => {
      const w = colWidths[i] || Math.floor(totalWidth / row.length);
      const isFirstCol = i === 0;
      const isLastCol = i === row.length - 1;
      const align = isFirstCol || (isLastCol && cellText.includes('PASS')) ? 'center' : 'both';
      const isBold = isFirstCol || cellText.includes('PASS');
      const textColor = cellText.includes('PASS') ? '198754' : '000000';

      return `
        <w:tc>
          <w:tcPr>
            <w:tcW w:w="${w}" w:type="dxa"/>
            <w:shd w:val="clear" w:color="auto" w:fill="${bgFill}"/>
            <w:tcMar>
              <w:top w:w="100" w:type="dxa"/>
              <w:left w:w="140" w:type="dxa"/>
              <w:bottom w:w="100" w:type="dxa"/>
              <w:right w:w="140" w:type="dxa"/>
            </w:tcMar>
            <w:vAlign w:val="center"/>
          </w:tcPr>
          <w:p>
            <w:pPr>
              <w:spacing w:before="60" w:after="60" w:line="260" w:lineRule="auto"/>
              <w:jc w:val="${align}"/>
              <w:rPr>
                <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
                ${isBold ? '<w:b/><w:bCs/>' : ''}
                ${textColor !== '000000' ? `<w:color w:val="${textColor}"/>` : ''}
                <w:sz w:val="23"/><w:szCs w:val="23"/>
              </w:rPr>
            </w:pPr>
            <w:r>
              <w:rPr>
                <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
                ${isBold ? '<w:b/><w:bCs/>' : ''}
                ${textColor !== '000000' ? `<w:color w:val="${textColor}"/>` : ''}
                <w:sz w:val="23"/><w:szCs w:val="23"/>
              </w:rPr>
              <w:t xml:space="preserve">${escapeXml(cellText)}</w:t>
            </w:r>
          </w:p>
        </w:tc>
      `;
    }).join('');

    return `<w:tr>${cells}</w:tr>`;
  }).join('');

  return `
<w:tbl>
  <w:tblPr>
    <w:tblW w:w="${totalWidth}" w:type="dxa"/>
    <w:jc w:val="center"/>
    <w:tblBorders>
      <w:top w:val="single" w:sz="6" w:space="0" w:color="B0B0B0"/>
      <w:left w:val="single" w:sz="6" w:space="0" w:color="B0B0B0"/>
      <w:bottom w:val="single" w:sz="6" w:space="0" w:color="B0B0B0"/>
      <w:right w:val="single" w:sz="6" w:space="0" w:color="B0B0B0"/>
      <w:insideH w:val="single" w:sz="4" w:space="0" w:color="D8D8D8"/>
      <w:insideV w:val="single" w:sz="4" w:space="0" w:color="D8D8D8"/>
    </w:tblBorders>
  </w:tblPr>
  <w:tblGrid>
    ${gridCols}
  </w:tblGrid>
  ${headerTr}
  ${dataTrs}
</w:tbl>`;
}

function buildChapter3Content() {
  const c = {};

  // Intro Chapter 3
  c.intro = makePara(
    'Chương này trình bày chi tiết quá trình hiện thực hóa nền tảng từ các kết quả thiết kế ở Chương 2, kết quả kiểm thử và đánh giá toàn diện hệ thống. Trước hết, chương giới thiệu môi trường và công cụ phát triển phần mềm. Tiếp theo, chương đi sâu vào từng chức năng chính đã xây dựng, kèm minh họa giao diện và luồng xử lý. Cuối cùng, hệ thống được kiểm thử thực tế theo các kịch bản cụ thể, kiểm tra chất lượng mã nguồn và đưa ra đánh giá khách quan về ưu điểm, hạn chế cùng mức độ đáp ứng mục tiêu đề ra.'
  );

  // 3.1 Môi trường và công cụ phát triển
  const p31 = [];
  p31.push(makePara(
    'Quá trình xây dựng và vận hành thử nghiệm hệ thống được thực hiện trên môi trường phát triển với các thông số kỹ thuật chuẩn hóa như sau:'
  ));
  p31.push(makeSubHeading('1. Môi trường phần cứng thử nghiệm:'));
  p31.push(makeBullet('Bộ vi xử lý (CPU):', 'Intel Core i5/i7 thế hệ mới (hoặc dòng AMD Ryzen tương đương), cấu hình tối thiểu 4 nhân 8 luồng.'));
  p31.push(makeBullet('Bộ nhớ truy cập ngẫu nhiên (RAM):', 'Dung lượng tối thiểu 8 GB (khuyến nghị 16 GB nhằm bảo đảm hiệu năng biên dịch Next.js song song cùng dịch vụ cơ sở dữ liệu).'));
  p31.push(makeBullet('Ổ đĩa lưu trữ:', 'Dung lượng trống tối thiểu 20 GB chuẩn SSD NVMe tốc độ cao.'));

  p31.push(makeSubHeading('2. Môi trường phần mềm và công nghệ phát triển:'));
  p31.push(makeBullet('Hệ điều hành:', 'Microsoft Windows 11 / Linux (Ubuntu 22.04 LTS).'));
  p31.push(makeBullet('Môi trường thực thi (Runtime):', 'Node.js phiên bản ổn định (v20+ / v24.22) kết hợp trình quản lý gói pnpm tối ưu tốc độ cài đặt và tiết kiệm dung lượng đĩa.'));
  p31.push(makeBullet('Ngôn ngữ lập trình:', 'TypeScript phiên bản 5.x với cơ chế kiểm tra kiểu tĩnh nghiêm ngặt (strict mode: true).'));
  p31.push(makeBullet('Khung phát triển ứng dụng web (Web Framework):', 'Next.js 15 (trên nền React 19) áp dụng kiến trúc App Router, khai thác tối đa sức mạnh của React Server Components (RSC) và Server Actions không trạng thái.'));
  p31.push(makeBullet('Định kiểu & Giao diện người dùng (UI & Styling):', 'Tailwind CSS v4, bộ thành phần giao diện chuẩn hóa shadcn/ui (dựa trên Radix UI primitives) và hệ thống biểu tượng Lucide Icons.'));
  p31.push(makeBullet('Hệ quản trị cơ sở dữ liệu & ORM:', 'PostgreSQL phiên bản 15+ kết hợp công cụ ánh xạ Prisma ORM, tận dụng kiểu dữ liệu nhị phân JSONB cho cấu trúc dữ liệu động.'));
  p31.push(makeBullet('Xác thực và lược đồ thời gian chạy (Schema Validation):', 'Thư viện Zod đóng vai trò động cơ thẩm định đa tầng (Runtime Zod Engine).'));
  p31.push(makeBullet('Trí tuệ nhân tạo tạo sinh (Generative AI):', 'Mô hình ngôn ngữ lớn Google Gemini, kết nối thông qua Vercel AI SDK (ai) với cơ chế sinh dữ liệu có cấu trúc (generateObject).'));
  p31.push(makeBullet('Công cụ kiểm tra mã nguồn:', 'Git, trình biên dịch TypeScript Compiler (tsc --noEmit) và ESLint.'));
  c.p31 = p31.join('');

  // 3.2 Intro
  c.p32Intro = makePara(
    'Dựa trên thiết kế kiến trúc và mô hình dữ liệu ở Chương 2, hệ thống đã hiện thực hóa toàn diện chín nhóm chức năng nghiệp vụ cốt lõi phục vụ chu trình từ khởi tạo, vận hành đến tối ưu hóa ứng dụng quản trị.'
  );

  // 3.2.1
  const p321 = [];
  p321.push(makePara(
    'Hệ thống cung cấp giao diện khởi tạo tại trang đích thông qua thành phần LandingPromptForm. Người dùng chỉ cần nhập yêu cầu quản trị dưới dạng ngôn ngữ tự nhiên bằng tiếng Việt, hoặc lựa chọn các thẻ gợi ý nghiệp vụ nhanh như Quản lý khách hàng, Nhân sự, Tuyển sinh hay Sự kiện.'
  ));
  p321.push(makePara(
    'Yêu cầu được gửi đến Server Action generateAppAction. Hệ thống đóng gói câu lệnh của người dùng kèm chỉ dẫn hệ thống (System Instruction) chi tiết, định hướng AI phân tích ngữ nghĩa để suy diễn danh sách thực thể, các trường dữ liệu, kiểu dữ liệu và quan hệ. Đầu ra được ép buộc tuân thủ chặt chẽ theo AppSpecSchema bằng Zod. Bản đặc tả hợp lệ sau đó được lưu vào bảng AppDefinition trong PostgreSQL và trình duyệt tự động điều hướng sang không gian quản trị /app/[appId].'
  ));
  p321.push(makeDemoPlaceholder('Giao diện màn hình chính tạo ứng dụng bằng câu lệnh tự nhiên'));
  c.p321 = p321.join('');

  // 3.2.2
  const p322 = [];
  p322.push(makePara(
    'Trang điều phối chính /app/[appId]/page.tsx tiếp nhận mã định danh ứng dụng, tải bản đặc tả AppSpec và khởi tạo không gian quản trị AppClientView. Hệ thống hỗ trợ đầy đủ các thao tác thêm, đọc, cập nhật và xóa (CRUD) trên dữ liệu bán cấu trúc thông qua tệp runtimeActions.ts:'
  ));
  p322.push(makeBullet('getRecords(appId, entityName, options):', 'Truy vấn danh sách bản ghi từ bảng AppDataRecord, hỗ trợ phân trang hiệu năng cao với skip/take, tìm kiếm từ khóa và sắp xếp theo dấu thời gian.'));
  p322.push(makeBullet('createRecord / updateRecord / deleteRecord:', 'Nhận dữ liệu từ phía máy khách, thẩm định tính hợp lệ thông qua schema Zod động trước khi thao tác ghi hoặc cập nhật trực tiếp vào cột JSONB của cơ sở dữ liệu.'));
  p322.push(makeDemoPlaceholder('Chi tiết cấu trúc dữ liệu và thanh điều hướng thực thể trong ứng dụng'));
  c.p322 = p322.join('');

  // 3.2.3
  const p323 = [];
  p323.push(makePara(
    'Hệ thống xây dựng hai thành phần động cốt lõi chịu trách nhiệm tương tác dữ liệu hàng ngày của người dùng:'
  ));
  p323.push(makeBullet('Biểu mẫu động (DynamicForm):', 'Được sinh động dựa trên danh sách FieldSpec của thực thể. Thành phần sử dụng React Hook Form kết hợp Zod Resolver được biên dịch tại thời gian chạy. Giao diện tự động thích ứng với từng kiểu trường: văn bản, số, tiền tệ có dấu phân cách nghìn VNĐ, bộ chọn ngày có lịch trực quan, danh sách thả xuống và thông báo lỗi trực tiếp (inline validation error) khi nhập liệu sai quy tắc.'));
  p323.push(makeDemoPlaceholder('Thao tác nhập liệu trên Biểu mẫu động'));
  p323.push(makeBullet('Bảng dữ liệu động (DynamicTable):', 'Kết xuất toàn bộ danh sách bản ghi dưới dạng bảng tương tác. Tích hợp thanh tìm kiếm văn bản toàn diện theo thời gian thực, hỗ trợ phân trang kích thước tùy chọn (10, 25, 50 dòng/trang) và sắp xếp cột hai chiều. Mỗi dòng dữ liệu cung cấp menu thao tác xem chi tiết, chỉnh sửa và xóa bản ghi với hộp thoại xác nhận an toàn.'));
  p323.push(makeDemoPlaceholder('Bảng dữ liệu tương tác kèm chức năng tìm kiếm và sắp xếp'));
  c.p323 = p323.join('');

  // 3.2.4
  const p324 = [];
  p324.push(makePara(
    'Để đa dạng hóa phương thức theo dõi tiến độ và tổng hợp số liệu, hệ thống cung cấp hai chế độ trực quan chuyên sâu:'
  ));
  p324.push(makeBullet('Bảng công việc trực quan (DynamicKanban):', 'Tự động nhận diện thực thể có trường kiểu select mang ngữ nghĩa trạng thái quy trình. Hệ thống phân chia dữ liệu thành các làn (lanes) trực quan. Người dùng có thể kéo - thả thẻ bản ghi giữa các cột; hệ thống kiểm tra tính hợp lệ của bước chuyển trạng thái (validateTransition) trước khi phát lệnh Server Action cập nhật cơ sở dữ liệu.'));
  p324.push(makeDemoPlaceholder('Kéo thả công việc trên bảng Kanban'));
  p324.push(makeBullet('Bảng thống kê trực quan (DynamicDashboard):', 'Tự động quét và tổng hợp các trường số học và tiền tệ để hiển thị các chỉ số đo lường hiệu suất chính (KPI: tổng số bản ghi, tổng tiền lũy kế, giá trị trung bình). Kết xuất biểu đồ phân bố danh mục (Pie Chart, Bar Chart) dựa trên dữ liệu thực tế giúp người quản trị nắm bắt tình hình hoạt động tức thì.'));
  p324.push(makeDemoPlaceholder('Bảng thống kê KPI và biểu đồ phân tích'));
  c.p324 = p324.join('');

  // 3.2.5
  const p325 = [];
  p325.push(makePara(
    'Hệ thống cung cấp giải pháp thu thập dữ liệu từ cộng đồng bên ngoài mà không đòi hỏi người dùng phải đăng nhập tài khoản quản trị:'
  ));
  p325.push(makeBullet('Phân quyền trường công khai:', 'Chỉ các trường dữ liệu được cấu hình isPublic: true trong FieldSpec mới xuất hiện trên biểu mẫu chia sẻ; toàn bộ các trường nội bộ và thông tin nhạy cảm của tổ chức được bảo mật tuyệt đối.'));
  p325.push(makeBullet('Thành phần chia sẻ (PublicShareButton & ShareModal):', 'Sinh đường dẫn chia sẻ độc lập (/share/[appId]), tự động tạo mã QR Code có thể tải về và cung cấp đoạn mã nhúng Iframe (/embed/[appId]) để tích hợp vào bất kỳ website nào.'));
  p325.push(makeBullet('Chốt kiểm soát bảo vệ (PublicFormGuard):', 'Tự động kiểm tra thời hạn mở biểu mẫu (expiresAt), chặn gửi trùng lặp thông tin (allowDuplicate), giới hạn tần suất gửi tin phòng chống spam và hiển thị thông điệp cảm ơn tùy biến sau khi gửi thành công.'));
  p325.push(makeDemoPlaceholder('Cửa sổ chia sẻ biểu mẫu với mã QR và liên kết'));
  p325.push(makeDemoPlaceholder('Giao diện biểu mẫu công khai trên thiết bị di động/máy tính'));
  c.p325 = p325.join('');

  // 3.2.6
  const p326 = [];
  p326.push(makePara(
    'Để hỗ trợ người dùng nhanh chóng trải nghiệm và kiểm thử hệ thống trước khi đưa vào vận hành thực tế, đề tài xây dựng hai công cụ bổ trợ:'
  ));
  p326.push(makeBullet('Sinh dữ liệu thử bằng AI (generateMockDataAction):', 'Cho phép người quản trị tạo nhanh 5, 10 hoặc 20 bản ghi dữ liệu mẫu chỉ với một thao tác bấm. AI phân tích cấu trúc thực thể để sinh dữ liệu tiếng Việt thực tế, tự nhiên và chuẩn ngữ nghĩa nghiệp vụ, tự động nạp vào bảng AppDataRecord.'));
  p326.push(makeBullet('Thư viện ứng dụng mẫu (TemplateGallery):', 'Cung cấp sẵn 7 mẫu ứng dụng tiêu chuẩn trong thực tế gồm: Quản lý khách hàng (CRM), Quản lý nhân sự và chấm công, Theo dõi đơn hàng & bán hàng, Quản lý yêu cầu hỗ trợ IT, Quản lý sự kiện & khách mời, Quản lý kho hàng & thiết bị, và Quản lý học viên & khóa đào tạo. Người dùng có thể khởi tạo ứng dụng hoàn chỉnh ngay lập tức mà không cần gọi API AI.'));
  p326.push(makeDemoPlaceholder('Thư viện ứng dụng mẫu 1-click và tính năng sinh dữ liệu thử'));
  c.p326 = p326.join('');

  // 3.2.7
  const p327 = [];
  p327.push(makePara(
    'Thành phần DataQualityCenter tích hợp bộ phân tích thuần túy checkDataQuality.ts chạy trên máy chủ, giúp người quản trị giám sát và chuẩn hóa dữ liệu định kỳ:'
  ));
  p327.push(makeBullet('Điểm số chất lượng dữ liệu:', 'Thuật toán tổng hợp đánh giá độ tin cậy của tập dữ liệu trên thang điểm từ 0 đến 100%.'));
  p327.push(makeBullet('Độ đầy đủ (Completeness):', 'Thống kê tỷ lệ rỗng của từng trường dữ liệu, cảnh báo các trường bắt buộc bị thiếu thông tin.'));
  p327.push(makeBullet('Phát hiện dị thường (Anomalies):', 'Phát hiện các giá trị sai lệch kiểu dữ liệu hoặc nằm ngoài danh mục lựa chọn hợp lệ trong JSONB.'));
  p327.push(makeBullet('Cảnh báo trùng lặp (Duplicates):', 'Phát hiện các bản ghi có sự tương đồng cao về số điện thoại hoặc email để hỗ trợ làm sạch dữ liệu.'));
  p327.push(makeDemoPlaceholder('Trung tâm kiểm tra và đánh giá chất lượng dữ liệu'));
  c.p327 = p327.join('');

  // 3.2.8
  const p328 = [];
  p328.push(makePara(
    'Nhằm tối ưu hóa năng suất làm việc của người quản trị, hệ thống cung cấp các tiện ích lưu trữ bộ lọc và xuất dữ liệu:'
  ));
  p328.push(makeBullet('Quản lý chế độ xem đã lưu (SavedViewsBar):', 'Cho phép lưu lại cấu hình xem ưa thích (dạng Table hay Kanban, từ khóa tìm kiếm, điều kiện lọc và thứ tự sắp xếp). Các cấu hình này được lưu vào trường savedViews trong AppSpec và phục hồi tự động khi người dùng truy cập lại.'));
  p328.push(makeBullet('Xuất dữ liệu linh hoạt (exportRecords.ts):', 'Hỗ trợ kết xuất tập dữ liệu đang lọc ra tệp JSON hoặc tệp bảng tính CSV. Dữ liệu CSV được mã hóa chuẩn UTF-8 kèm ký tự nhận dạng BOM (Byte Order Mark), bảo đảm hiển thị chính xác các ký tự có dấu tiếng Việt khi mở trực tiếp bằng Microsoft Excel.'));
  p328.push(makeDemoPlaceholder('Thanh quản lý chế độ xem đã lưu và chức năng xuất file CSV/JSON'));
  c.p328 = p328.join('');

  // 3.2.9
  const p329 = [];
  p329.push(makePara(
    'Khác biệt với các nền tảng thông thường, đề tài tích hợp trí tuệ nhân tạo như một chuyên gia tư vấn đồng hành cùng người quản trị:'
  ));
  p329.push(makeBullet('Nhận xét xu hướng dữ liệu (AiNarrativePanel):', 'Khi người dùng chủ động yêu cầu, AI phân tích các số liệu tổng hợp của thực thể và đưa ra bản tóm tắt nhận xét ngắn gọn, khách quan về tình hình hoạt động kinh doanh hoặc quản trị.'));
  p329.push(makeBullet('Tư vấn hoàn thiện lược đồ (SchemaAdvisorDrawer):', 'AI quét danh sách trường hiện tại và đề xuất bổ sung các trường nghiệp vụ quan trọng bị bỏ sót (ví dụ: đề xuất bổ sung trường nguồn tiếp cận cho ứng dụng CRM). Người dùng có thể duyệt và áp dụng trực tiếp vào AppSpec.'));
  p329.push(makeBullet('Tối ưu trải nghiệm biểu mẫu (FormUxAdvisorModal):', 'Phân tích cấu trúc trường và đưa ra khuyến nghị phân nhóm logic, sắp xếp lại thứ tự ưu tiên giúp giảm tỷ lệ người dùng bỏ dở khi điền biểu mẫu.'));
  p329.push(makeDemoPlaceholder('Bảng tư vấn cải tiến cấu trúc ứng dụng và phân tích xu hướng bằng AI'));
  c.p329 = p329.join('');

  // 3.3 Intro
  c.p33Intro = makePara(
    'Để kiểm chứng tính đúng đắn, độ tin cậy và khả năng đáp ứng yêu cầu thực tế của nền tảng, hệ thống đã được tiến hành kiểm thử chức năng toàn diện kết hợp kiểm tra tĩnh chất lượng mã nguồn.'
  );

  // 3.3.1 Kịch bản kiểm thử
  const p331 = [];
  p331.push(makePara(
    'Hệ thống xây dựng 10 ca kiểm thử (Test Cases) trọng yếu đại diện cho toàn bộ vòng đời vận hành của một ứng dụng quản trị:'
  ));

  const tcHeaders = ['Mã TC', 'Tên ca kiểm thử', 'Dữ liệu & Thao tác kiểm thử', 'Kết quả kỳ vọng'];
  const tcRows = [
    ['TC-01', 'Tạo ứng dụng từ câu lệnh tự nhiên', 'Nhập mô tả: "Quản lý học viên trung tâm ngoại ngữ"', 'AI sinh AppSpec chuẩn; lưu DB thành công; chuyển hướng sang /app/[appId].'],
    ['TC-02', 'Nhập liệu qua Biểu mẫu động', 'Điền đầy đủ trường bắt buộc, số điện thoại đúng định dạng', 'Dữ liệu lưu vào AppDataRecord; form tự động xóa trắng; bảng dữ liệu cập nhật dòng mới.'],
    ['TC-03', 'Xác thực biểu mẫu khi nhập sai', 'Bỏ trống trường bắt buộc, nhập sai định dạng email', 'Form ngăn chặn gửi; hiển thị thông báo lỗi màu đỏ trực tiếp dưới từng ô nhập.'],
    ['TC-04', 'Tìm kiếm & Sắp xếp trên bảng', 'Nhập từ khóa tên học viên; bấm chọn sắp xếp theo ngày', 'Danh sách lọc tức thì theo từ khóa; thứ tự hiển thị thay đổi tương ứng theo cột.'],
    ['TC-05', 'Kéo thả chuyển trạng thái Kanban', 'Kéo thẻ từ "Đang tư vấn" sang "Đã nhập học"', 'Thẻ chuyển lane mượt mà; cơ sở dữ liệu cập nhật trạng thái mới của bản ghi.'],
    ['TC-06', 'Tinh chỉnh ứng dụng qua AI (Refine)', 'Nhập yêu cầu: "Bổ sung thêm trường ngày sinh"', 'AppSpec được cập nhật trường mới; các bản ghi cũ được bảo toàn 100%, không mất dữ liệu.'],
    ['TC-07', 'Thu thập dữ liệu từ Public Form', 'Truy cập đường dẫn /share/[appId] và gửi thông tin', 'Chỉ hiển thị các trường isPublic: true; gửi thành công lưu bản ghi mới vào quản trị.'],
    ['TC-08', 'Chặn gửi trùng trên Public Form', 'Gửi lại thông tin trùng lặp khi cấu hình chặn trùng', 'Hệ thống phát hiện dữ liệu trùng; từ chối lưu và hiển thị thông báo cảnh báo.'],
    ['TC-09', 'Sinh dữ liệu thử bằng AI', 'Chọn sinh 5 bản ghi ngẫu nhiên cho thực thể', 'Sinh đủ 5 bản ghi tiếng Việt chuẩn ngữ nghĩa; bảng và dashboard cập nhật số liệu.'],
    ['TC-10', 'Xuất dữ liệu ra file CSV', 'Bấm nút xuất file CSV trên thanh công cụ', 'Tải về file .csv mở trên Microsoft Excel hiển thị đúng dấu tiếng Việt không bị lỗi font.']
  ];
  p331.push(makeWordTable(tcHeaders, tcRows, [1100, 2300, 2800, 2800]));
  p331.push(makeCaption('Bảng 3.1. Danh mục các ca kiểm thử chức năng của hệ thống'));
  c.p331 = p331.join('');

  // 3.3.2 Kết quả kiểm thử chức năng
  const p332 = [];
  p332.push(makePara(
    'Quá trình thực thi 10 ca kiểm thử chức năng trên môi trường thực tế đem lại kết quả cụ thể như sau:'
  ));

  const resHeaders = ['Mã TC', 'Kết quả thực tế ghi nhận', 'Đánh giá'];
  const resRows = [
    ['TC-01', 'Hệ thống tạo ứng dụng hoàn chỉnh trong 15-25 giây; sinh đúng các trường họ tên, email, khóa học.', 'ĐẠT (PASS)'],
    ['TC-02', 'Bản ghi lưu chính xác trong PostgreSQL dưới dạng JSONB; hiển thị ngay trên bảng và dashboard.', 'ĐẠT (PASS)'],
    ['TC-03', 'Zod Engine phát hiện lỗi ngay phía máy khách; thông báo lỗi tiếng Việt hiển thị rõ ràng, chuẩn xác.', 'ĐẠT (PASS)'],
    ['TC-04', 'Tìm kiếm phản hồi tức thì trong dưới 100ms; sắp xếp đúng thứ tự tăng/giảm của dữ liệu.', 'ĐẠT (PASS)'],
    ['TC-05', 'Transition hợp lệ được xác thực; dữ liệu đồng bộ trạng thái mới ngay lập tức trên máy chủ.', 'ĐẠT (PASS)'],
    ['TC-06', 'Cột mới xuất hiện trên bảng; bản ghi cũ nhận giá trị rỗng/mặc định an toàn, không bị mất mát.', 'ĐẠT (PASS)'],
    ['TC-07', 'Các trường nội bộ bị ẩn tuyệt đối; bản ghi gửi từ ngoài mạng được ghi nhận chính xác.', 'ĐẠT (PASS)'],
    ['TC-08', 'Cơ chế Deduplication chặn gửi thành công khi phát hiện trùng dữ liệu khóa (email/số điện thoại).', 'ĐẠT (PASS)'],
    ['TC-09', '5 bản ghi mẫu sinh ra có tên, số điện thoại và trạng thái rất tự nhiên, hoàn toàn phù hợp thực tế.', 'ĐẠT (PASS)'],
    ['TC-10', 'File CSV tải về chuẩn UTF-8 có BOM; mở trực tiếp trên Excel tiếng Việt hoàn hảo, không lỗi font.', 'ĐẠT (PASS)']
  ];
  p332.push(makeWordTable(resHeaders, resRows, [1200, 6000, 1800]));
  p332.push(makeCaption('Bảng 3.2. Kết quả thực hiện kiểm thử chức năng hệ thống'));
  p332.push(makePara(
    'Tổng hợp kết quả: Toàn bộ 10/10 ca kiểm thử chức năng đều đạt yêu cầu kỳ vọng (tỷ lệ thành công 100%), chứng minh tính sẵn sàng và độ ổn định cao của nền tảng trong các tình huống ứng dụng thực tế.'
  ));
  c.p332 = p332.join('');

  // 3.3.3 Kiểm tra tính hợp lệ và chất lượng mã nguồn
  const p333 = [];
  p333.push(makePara(
    'Bên cạnh kiểm thử chức năng hộp đen, dự án tuân thủ nghiêm ngặt quy trình kiểm tra chất lượng mã nguồn thông qua các công cụ tự động hóa:'
  ));
  p333.push(makeBullet('Kiểm tra kiểu dữ liệu tĩnh (TypeScript Strict Check):', 'Thực thi lệnh pnpm tsc --noEmit trên toàn bộ mã nguồn dự án. Kết quả ghi nhận hoàn thành với 0 lỗi kiểu (Zero Type Errors). Mọi đối tượng, hàm xử lý, tham số Server Action và cấu trúc lược đồ đều được định kiểu tĩnh tường minh.'));
  p333.push(makeBullet('Tuân thủ quy chuẩn mã nguồn (ESLint):', 'Toàn bộ các component và hooks đều tuân thủ các quy chuẩn khắt khe của React 19 và kiến trúc Next.js App Router, không có cảnh báo về rò rỉ bộ nhớ hoặc hiệu ứng phụ ngoài tầm kiểm soát.'));
  p333.push(makeBullet('Tính toàn vẹn của lược đồ Runtime:', 'Cơ chế biên dịch động từ FieldSpec sang ZodSchema được bảo vệ bằng các giá trị dự phòng an toàn (fallback defaults), loại trừ hoàn toàn nguy cơ sập ứng dụng (runtime crash) khi gặp dữ liệu không đồng nhất.'));
  c.p333 = p333.join('');

  // 3.4 Intro
  c.p34Intro = makePara(
    'Từ kết quả xây dựng và kiểm thử, hệ thống được đánh giá khách quan dựa trên mục tiêu nghiên cứu ban đầu, chỉ ra các ưu điểm nổi bật và những mặt hạn chế cần tiếp tục hoàn thiện.'
  );

  // 3.4.1 Kết quả đạt được
  const p341 = [];
  p341.push(makePara(
    'Đề tài đã hoàn thành xuất sắc tất cả các mục tiêu cụ thể đã đề ra tại Mục 1.4:'
  ));
  p341.push(makeNumberedItem('1.', 'Tự động hóa chu trình tạo lập ứng dụng:', 'Chuyển hóa thành công yêu cầu ngôn ngữ tự nhiên thành cấu trúc ứng dụng hoàn chỉnh có thể vận hành ngay.'));
  p341.push(makeNumberedItem('2.', 'Hiện thực hóa kiến trúc hướng lược đồ:', 'Xây dựng thành công cơ chế lưu trữ bán cấu trúc JSONB kết hợp kỹ thuật tiến hóa lược đồ không phá hủy, triệt tiêu nhu cầu chạy migration cơ sở dữ liệu vật lý.'));
  p341.push(makeNumberedItem('3.', 'Đa dạng hóa chế độ hiển thị dữ liệu:', 'Cung cấp trọn vẹn 5 chế độ tương tác chuyên biệt gồm DynamicForm, DynamicTable, DynamicKanban, DynamicDashboard và PublicFormGuard.'));
  p341.push(makeNumberedItem('4.', 'Tích hợp AI có kiểm soát:', 'Ứng dụng hiệu quả AI tạo sinh trong sinh dữ liệu mẫu, tư vấn cải tiến lược đồ và tóm tắt xu hướng mà vẫn bảo đảm tính xác thực tuyệt đối nhờ ép lược đồ Zod.'));
  c.p341 = p341.join('');

  // 3.4.2 Ưu điểm
  const p342 = [];
  p342.push(makePara(
    'Hệ thống sở hữu những ưu điểm vượt trội so với các phương pháp phát triển ứng dụng truyền thống:'
  ));
  p342.push(makeBullet('Tốc độ triển khai vượt bậc:', 'Rút ngắn thời gian từ khi hình thành ý tưởng đến khi có ứng dụng thực tế từ nhiều tuần xuống chỉ còn dưới 30 giây.'));
  p342.push(makeBullet('Xóa bỏ rào cản kỹ thuật:', 'Người dùng nghiệp vụ không cần hiểu về lập trình hay câu lệnh SQL vẫn có thể tự tạo lập công cụ số hóa công việc nội bộ.'));
  p342.push(makeBullet('Độ ổn định và an toàn cấu trúc:', 'Cơ chế Schema Constraint loại bỏ hoàn toàn hiện tượng sinh sai định dạng của AI. Dữ liệu lịch sử luôn được bảo toàn trọn vẹn khi thay đổi cấu trúc bảng.'));
  p342.push(makeBullet('Thân thiện với người dùng Việt Nam:', 'Giao diện thuần Việt, hỗ trợ định dạng tiền tệ VNĐ, định dạng số điện thoại trong nước và xuất file Excel tiếng Việt không bị lỗi phông chữ.'));
  c.p342 = p342.join('');

  // 3.4.3 Hạn chế
  const p343 = [];
  p343.push(makePara(
    'Bên cạnh những kết quả đạt được, hệ thống vẫn tồn tại một số hạn chế kỹ thuật cần khắc phục trong tương lai:'
  ));
  p343.push(makeBullet('Quan hệ dữ liệu nhiều - nhiều (N - N):', 'Hệ thống hiện tại mới hỗ trợ quan hệ liên kết cơ bản một - nhiều giữa các thực thể; chưa tối ưu hóa việc quản lý các bảng quan hệ phức tạp và ràng buộc xóa tầng (Cascade Delete).'));
  p343.push(makeBullet('Hiệu năng với tập dữ liệu cực lớn:', 'Khi số lượng bản ghi của một thực thể vượt quá hàng trăm nghìn dòng, việc truy vấn trên trường JSONB cần phải cấu hình thêm chỉ mục chuyên sâu GIN của PostgreSQL hoặc giải pháp tìm kiếm phân tán như Elasticsearch.'));
  p343.push(makeBullet('Phân quyền nội bộ nâng cao:', 'Hệ thống hiện phân tách giữa Người quản trị và Người dùng công khai; chưa cung cấp cơ chế phân quyền đa cấp độ chi tiết (Role-Based Access Control) cho từng phòng ban hoặc nhóm người dùng nội bộ.'));
  c.p343 = p343.join('');

  return c;
}

module.exports = {
  makeWordTable,
  buildChapter3Content
};

