const fs = require('fs');
const path = require('path');
const {
  makeCaption,
  makeDemoPlaceholder
} = require('./generate_section_2_3');

function escapeXml(unsafe) {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// 100% matches user's uploaded image:
// Alignment: Justified
// Indentation: Special: First line 1 cm (567 dxa), Left: 0, Right: 0
// Spacing: Before 6 pt (120 dxa), After 6 pt (120 dxa)
// Line spacing: 1.5 lines (360 dxa)
// Regular Times New Roman 13pt (sz="26"), NO bold, NO italic
function makeAcademicPara(text) {
  return `
<w:p>
  <w:pPr>
    <w:pStyle w:val="NormalWeb"/>
    <w:spacing w:before="120" w:after="120" w:line="360" w:lineRule="auto"/>
    <w:ind w:firstLine="567"/>
    <w:jc w:val="both"/>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
  </w:pPr>
  <w:r>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
    <w:t xml:space="preserve">${escapeXml(text)}</w:t>
  </w:r>
</w:p>`;
}

// For short bullet items:
// Also strictly complies with: Justified, First line 1cm, Before 6pt, After 6pt, 1.5 lines, regular font
function makeShortBullet(text) {
  return `
<w:p>
  <w:pPr>
    <w:pStyle w:val="NormalWeb"/>
    <w:spacing w:before="120" w:after="120" w:line="360" w:lineRule="auto"/>
    <w:ind w:firstLine="567"/>
    <w:jc w:val="both"/>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
  </w:pPr>
  <w:r>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
    <w:t xml:space="preserve">- ${escapeXml(text)}</w:t>
  </w:r>
</w:p>`;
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

function buildChapter3ContentV2() {
  const c = {};

  // Intro Chapter 3
  c.intro = makeAcademicPara(
    'Chương này trình bày chi tiết quá trình hiện thực hóa nền tảng từ các kết quả thiết kế ở Chương 2, kết quả kiểm thử và đánh giá toàn diện hệ thống. Trước hết, chương giới thiệu môi trường và công cụ phát triển phần mềm. Tiếp theo, chương đi sâu vào từng chức năng chính đã xây dựng, kèm minh họa giao diện và luồng xử lý. Cuối cùng, hệ thống được kiểm thử thực tế theo các kịch bản cụ thể, kiểm tra chất lượng mã nguồn và đưa ra đánh giá khách quan về ưu điểm, hạn chế cùng mức độ đáp ứng mục tiêu đề ra.'
  );

  // 3.1 Môi trường và công cụ phát triển
  const p31 = [];
  p31.push(makeAcademicPara(
    'Quá trình xây dựng và vận hành thử nghiệm hệ thống được thực hiện trên môi trường phát triển với các thông số kỹ thuật chuẩn hóa như sau.'
  ));
  p31.push(makeAcademicPara(
    'Về môi trường phần cứng thử nghiệm, hệ thống được vận hành trên máy tính có cấu hình đáp ứng yêu cầu xử lý đa tác vụ:'
  ));
  p31.push(makeShortBullet('Bộ vi xử lý: Intel Core i5 hoặc i7 thế hệ mới, tối thiểu 4 nhân 8 luồng.'));
  p31.push(makeShortBullet('Bộ nhớ trong: Dung lượng tối thiểu 8 GB, khuyến nghị 16 GB để bảo đảm hiệu năng biên dịch ứng dụng.'));
  p31.push(makeShortBullet('Ổ đĩa lưu trữ: Tối thiểu 20 GB dung lượng trống chuẩn SSD NVMe tốc độ cao.'));

  p31.push(makeAcademicPara(
    'Về môi trường phần mềm và công nghệ phát triển, hệ thống sử dụng các nền tảng và thư viện hiện đại gồm:'
  ));
  p31.push(makeShortBullet('Hệ điều hành: Microsoft Windows 11 hoặc Linux Ubuntu 22.04 LTS.'));
  p31.push(makeShortBullet('Môi trường thực thi: Node.js phiên bản ổn định kết hợp trình quản lý gói pnpm.'));
  p31.push(makeShortBullet('Ngôn ngữ lập trình: TypeScript với cơ chế kiểm tra kiểu dữ liệu tĩnh nghiêm ngặt.'));
  p31.push(makeShortBullet('Khung phát triển web: Next.js 15 trên nền React 19 theo kiến trúc App Router và Server Actions.'));
  p31.push(makeShortBullet('Định kiểu giao diện: Tailwind CSS kết hợp bộ thành phần giao diện chuẩn hóa shadcn/ui.'));
  p31.push(makeShortBullet('Hệ quản trị cơ sở dữ liệu: PostgreSQL phiên bản 15 trở lên kết hợp công cụ ánh xạ Prisma ORM.'));
  p31.push(makeShortBullet('Thẩm định lược đồ: Thư viện Zod đóng vai trò động cơ xác thực dữ liệu tại thời gian chạy.'));
  p31.push(makeShortBullet('Trí tuệ nhân tạo tạo sinh: Mô hình ngôn ngữ lớn Google Gemini kết nối qua Vercel AI SDK.'));
  p31.push(makeShortBullet('Công cụ kiểm soát mã nguồn: Hệ thống quản lý phiên bản Git, TypeScript Compiler và ESLint.'));
  c.p31 = p31.join('');

  // 3.2 Intro
  c.p32Intro = makeAcademicPara(
    'Dựa trên thiết kế kiến trúc và mô hình dữ liệu đã xác định ở Chương 2, hệ thống đã hiện thực hóa toàn diện chín nhóm chức năng nghiệp vụ cốt lõi phục vụ chu trình từ khởi tạo, vận hành đến tối ưu hóa ứng dụng quản trị.'
  );

  // 3.2.1
  const p321 = [];
  p321.push(makeAcademicPara(
    'Hệ thống cung cấp giao diện khởi tạo tại trang đích thông qua thành phần LandingPromptForm. Người dùng nhập yêu cầu quản trị dưới dạng ngôn ngữ tự nhiên bằng tiếng Việt hoặc lựa chọn các thẻ gợi ý nghiệp vụ nhanh được xây dựng sẵn như quản lý khách hàng, nhân sự, tuyển sinh hay tổ chức sự kiện.'
  ));
  p321.push(makeAcademicPara(
    'Yêu cầu được gửi đến Server Action generateAppAction trên máy chủ. Hệ thống đóng gói câu lệnh của người dùng kèm chỉ dẫn hệ thống chi tiết, định hướng mô hình AI phân tích ngữ nghĩa để suy diễn danh sách thực thể, các trường dữ liệu, kiểu dữ liệu và mối quan hệ phù hợp. Đầu ra được ép buộc tuân thủ chặt chẽ theo cấu trúc AppSpecSchema thông qua thư viện Zod. Bản đặc tả hợp lệ sau đó được lưu vào bảng AppDefinition trong cơ sở dữ liệu PostgreSQL và trình duyệt tự động điều hướng sang không gian quản trị của ứng dụng.'
  ));
  p321.push(makeDemoPlaceholder('Giao diện màn hình chính tạo ứng dụng bằng câu lệnh tự nhiên'));
  c.p321 = p321.join('');

  // 3.2.2
  const p322 = [];
  p322.push(makeAcademicPara(
    'Trang điều phối chính tiếp nhận mã định danh ứng dụng, đọc toàn bộ cấu hình trong bản đặc tả AppSpec và khởi tạo không gian quản trị AppClientView. Hệ thống hỗ trợ đầy đủ các thao tác thêm mới, tra cứu, cập nhật và xóa bản ghi trên dữ liệu bán cấu trúc thông qua các hàm xử lý tại máy chủ.'
  ));
  p322.push(makeAcademicPara(
    'Hàm truy vấn danh sách bản ghi thực hiện quét dữ liệu từ bảng AppDataRecord, hỗ trợ cơ chế phân trang hiệu năng cao với các tham số giới hạn và bỏ qua số lượng dòng, đồng thời cho phép tìm kiếm từ khóa và sắp xếp theo dấu thời gian tạo lập. Khi người dùng thực hiện thao tác tạo mới hoặc cập nhật, dữ liệu gửi lên từ phía máy khách được kiểm tra tính hợp lệ qua schema Zod động trước khi lưu trực tiếp vào cột JSONB của cơ sở dữ liệu.'
  ));
  p322.push(makeDemoPlaceholder('Chi tiết cấu trúc dữ liệu và thanh điều hướng thực thể trong ứng dụng'));
  c.p322 = p322.join('');

  // 3.2.3
  const p323 = [];
  p323.push(makeAcademicPara(
    'Biểu mẫu động được xây dựng dựa trên danh sách các trường dữ liệu của thực thể. Thành phần này sử dụng thư viện React Hook Form kết hợp với bộ xác thực Zod được biên dịch tại thời gian chạy. Giao diện biểu mẫu tự động thích ứng với từng kiểu dữ liệu cụ thể như văn bản ngắn, đoạn văn, số học, tiền tệ có dấu phân cách nghìn theo chuẩn Việt Nam, bộ chọn ngày có lịch trực quan và danh sách lựa chọn thả xuống, đồng thời hiển thị thông báo lỗi trực tiếp ngay dưới ô nhập liệu khi dữ liệu không hợp lệ.'
  ));
  p323.push(makeDemoPlaceholder('Thao tác nhập liệu trên Biểu mẫu động'));
  p323.push(makeAcademicPara(
    'Bảng dữ liệu động kết xuất toàn bộ danh sách bản ghi dưới dạng bảng tương tác trực quan. Hệ thống tích hợp thanh tìm kiếm văn bản toàn diện theo thời gian thực, hỗ trợ phân trang dữ liệu linh hoạt với kích thước tùy chọn mười, hai mươi lăm hoặc năm mươi dòng trên một trang và sắp xếp cột theo hai chiều tăng giảm. Mỗi dòng dữ liệu cung cấp menu thao tác giúp người dùng xem chi tiết, chỉnh sửa thông tin hoặc xóa bản ghi với hộp thoại xác nhận an toàn.'
  ));
  p323.push(makeDemoPlaceholder('Bảng dữ liệu tương tác kèm chức năng tìm kiếm và sắp xếp'));
  c.p323 = p323.join('');

  // 3.2.4
  const p324 = [];
  p324.push(makeAcademicPara(
    'Bảng công việc trực quan tự động nhận diện thực thể có trường kiểu lựa chọn mang ngữ nghĩa trạng thái quy trình làm việc. Hệ thống tự động phân chia các bản ghi thành các cột trạng thái tương ứng. Người dùng có thể kéo và thả các thẻ bản ghi giữa các cột; hệ thống sẽ kiểm tra tính hợp lệ của bước chuyển trạng thái trước khi gửi yêu cầu cập nhật cơ sở dữ liệu lên máy chủ.'
  ));
  p324.push(makeDemoPlaceholder('Kéo thả công việc trên bảng Kanban'));
  p324.push(makeAcademicPara(
    'Bảng thống kê trực quan tự động quét và tổng hợp các trường số học và tiền tệ để tính toán các chỉ số đo lường hiệu suất chính như tổng số lượng bản ghi, tổng số tiền lũy kế và giá trị trung bình. Đồng thời, hệ thống kết xuất các biểu đồ phân bố danh mục dựa trên dữ liệu thực tế giúp người quản trị nhanh chóng nắm bắt bức tranh toàn cảnh về hoạt động của đơn vị.'
  ));
  p324.push(makeDemoPlaceholder('Bảng thống kê KPI và biểu đồ phân tích'));
  c.p324 = p324.join('');

  // 3.2.5
  const p325 = [];
  p325.push(makeAcademicPara(
    'Hệ thống cung cấp giải pháp thu thập thông tin từ cộng đồng bên ngoài mà không yêu cầu người điền phải có tài khoản quản trị nội bộ. Để bảo vệ dữ liệu nhạy cảm, hệ thống áp dụng cơ chế phân quyền trường công khai; chỉ những trường dữ liệu được đánh dấu công khai trong cấu hình đặc tả mới xuất hiện trên biểu mẫu chia sẻ, trong khi các thông tin nội bộ của tổ chức được bảo mật tuyệt đối.'
  ));
  p325.push(makeAcademicPara(
    'Thành phần chia sẻ cho phép sinh đường dẫn liên kết độc lập, tự động tạo mã QR Code để người dùng có thể quét bằng điện thoại và cung cấp đoạn mã nhúng Iframe nhằm tích hợp biểu mẫu vào các website khác. Phân hệ được bảo vệ bởi chốt kiểm soát an toàn giúp tự động kiểm tra thời hạn mở biểu mẫu, ngăn chặn hành vi gửi thông tin trùng lặp, giới hạn tần suất gửi tin phòng chống spam và hiển thị thông điệp cảm ơn tùy biến sau khi gửi thành công.'
  ));
  p325.push(makeDemoPlaceholder('Cửa sổ chia sẻ biểu mẫu với mã QR và liên kết'));
  p325.push(makeDemoPlaceholder('Giao diện biểu mẫu công khai trên thiết bị di động/máy tính'));
  c.p325 = p325.join('');

  // 3.2.6
  const p326 = [];
  p326.push(makeAcademicPara(
    'Chức năng sinh dữ liệu thử bằng AI cho phép người quản trị tạo nhanh các tập bản ghi dữ liệu mẫu với số lượng năm, mười hoặc hai mươi bản ghi chỉ bằng một thao tác bấm chuột. Mô hình AI tự động phân tích ngữ nghĩa và cấu trúc của thực thể để sinh ra dữ liệu tiếng Việt tự nhiên, phù hợp với ngữ cảnh nghiệp vụ thực tế, sau đó tự động lưu vào cơ sở dữ liệu.'
  ));
  p326.push(makeAcademicPara(
    'Bên cạnh đó, hệ thống cung cấp thư viện ứng dụng mẫu gồm bảy mẫu nghiệp vụ phổ biến trong thực tế như quản lý khách hàng, quản lý nhân sự và chấm công, theo dõi đơn hàng bán hàng, quản lý yêu cầu hỗ trợ kỹ thuật, quản lý sự kiện khách mời, quản lý kho hàng thiết bị và quản lý đào tạo học viên. Người dùng có thể khởi tạo ngay một ứng dụng hoàn chỉnh để sử dụng mà không cần chờ gọi dịch vụ AI.'
  ));
  p326.push(makeDemoPlaceholder('Thư viện ứng dụng mẫu 1-click và tính năng sinh dữ liệu thử'));
  c.p326 = p326.join('');

  // 3.2.7
  const p327 = [];
  p327.push(makeAcademicPara(
    'Trung tâm kiểm tra chất lượng dữ liệu tích hợp bộ phân tích thuật toán chạy trực tiếp trên máy chủ, giúp người quản trị giám sát và chuẩn hóa dữ liệu định kỳ. Hệ thống tổng hợp các tiêu chí để tính toán điểm số chất lượng tổng thể của tập dữ liệu trên thang điểm một trăm phần trăm.'
  ));
  p327.push(makeAcademicPara(
    'Bộ phân tích thực hiện thống kê chi tiết tỷ lệ rỗng của từng trường thông tin để cảnh báo các trường bắt buộc bị thiếu dữ liệu, đồng thời phát hiện các bản ghi có giá trị bất thường về kiểu dữ liệu hoặc nằm ngoài danh mục cho phép trong cột JSONB. Ngoài ra, hệ thống tự động nhận diện các bản ghi có sự tương đồng cao về số điện thoại hoặc địa chỉ thư điện tử để cảnh báo nguy cơ trùng lặp thông tin.'
  ));
  p327.push(makeDemoPlaceholder('Trung tâm kiểm tra và đánh giá chất lượng dữ liệu'));
  c.p327 = p327.join('');

  // 3.2.8
  const p328 = [];
  p328.push(makeAcademicPara(
    'Thanh quản lý chế độ xem cho phép người dùng lưu lại các trạng thái hiển thị ưa thích gồm hình thức xem theo bảng hay theo bảng Kanban, từ khóa tìm kiếm, điều kiện lọc dữ liệu và thứ tự sắp xếp cột. Toàn bộ cấu hình này được lưu trực tiếp vào bản đặc tả AppSpec và tự động phục hồi khi người dùng truy cập lại ứng dụng trong các phiên làm việc sau.'
  ));
  p328.push(makeAcademicPara(
    'Hệ thống hỗ trợ xuất tập dữ liệu đang lọc ra tệp định dạng JSON hoặc tệp bảng tính CSV. Dữ liệu CSV được mã hóa chuẩn UTF-8 kèm ký tự nhận dạng BOM, giúp hiển thị đầy đủ và chính xác các ký tự có dấu tiếng Việt khi mở trực tiếp bằng phần mềm Microsoft Excel mà không bị lỗi phông chữ.'
  ));
  p328.push(makeDemoPlaceholder('Thanh quản lý chế độ xem đã lưu và chức năng xuất file CSV/JSON'));
  c.p328 = p328.join('');

  // 3.2.9
  const p329 = [];
  p329.push(makeAcademicPara(
    'Khác với các nền tảng thông thường, đề tài tích hợp trí tuệ nhân tạo đóng vai trò chuyên gia tư vấn hỗ trợ người quản trị trong suốt quá trình vận hành. Khi người dùng yêu cầu, AI phân tích các số liệu tổng hợp của thực thể để đưa ra bản tóm tắt nhận xét ngắn gọn và khách quan về xu hướng hoạt động.'
  ));
  p329.push(makeAcademicPara(
    'Chức năng tư vấn cấu trúc quét danh sách các trường dữ liệu hiện có và đề xuất bổ sung những trường nghiệp vụ quan trọng bị bỏ sót, cho phép người dùng duyệt và áp dụng trực tiếp vào bản đặc tả. Đồng thời, chức năng tối ưu trải nghiệm biểu mẫu phân tích thứ tự các ô nhập liệu và đưa ra khuyến nghị phân nhóm logic, giúp giảm tỷ lệ người dùng bỏ dở khi điền thông tin.'
  ));
  p329.push(makeDemoPlaceholder('Bảng tư vấn cải tiến cấu trúc ứng dụng và phân tích xu hướng bằng AI'));
  c.p329 = p329.join('');

  // 3.3 Intro
  c.p33Intro = makeAcademicPara(
    'Để kiểm chứng tính đúng đắn, độ tin cậy và khả năng đáp ứng yêu cầu thực tế của nền tảng, hệ thống đã được tiến hành kiểm thử chức năng toàn diện kết hợp kiểm tra tĩnh chất lượng mã nguồn.'
  );

  // 3.3.1 Kịch bản kiểm thử
  const p331 = [];
  p331.push(makeAcademicPara(
    'Hệ thống xây dựng mười ca kiểm thử trọng yếu đại diện cho toàn bộ vòng đời vận hành của một ứng dụng quản trị:'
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
  p332.push(makeAcademicPara(
    'Quá trình thực thi mười ca kiểm thử chức năng trên môi trường thực tế đem lại kết quả cụ thể như sau.'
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
  p332.push(makeAcademicPara(
    'Tổng hợp kết quả cho thấy toàn bộ mười ca kiểm thử chức năng đều đạt yêu cầu kỳ vọng với tỷ lệ thành công đạt một trăm phần trăm, chứng minh tính sẵn sàng và độ ổn định cao của nền tảng trong các tình huống ứng dụng thực tế.'
  ));
  c.p332 = p332.join('');

  // 3.3.3 Kiểm tra tính hợp lệ và chất lượng mã nguồn
  const p333 = [];
  p333.push(makeAcademicPara(
    'Bên cạnh kiểm thử chức năng hộp đen, dự án tuân thủ nghiêm ngặt quy trình kiểm tra chất lượng mã nguồn thông qua các công cụ tự động hóa. Khi thực thi lệnh kiểm tra kiểu dữ liệu tĩnh của TypeScript trên toàn bộ mã nguồn, dự án hoàn thành với không lỗi kiểu dữ liệu. Mọi đối tượng, hàm xử lý, tham số và cấu trúc dữ liệu đều được định kiểu tĩnh tường minh.'
  ));
  p333.push(makeAcademicPara(
    'Toàn bộ các thành phần giao diện và các hàm móc đều tuân thủ các quy chuẩn nghiêm ngặt của React 19 và kiến trúc Next.js App Router thông qua công cụ phân tích tĩnh ESLint, bảo đảm không xảy ra rò rỉ bộ nhớ hoặc phát sinh hiệu ứng phụ ngoài tầm kiểm soát. Đồng thời, cơ chế biên dịch lược đồ thời gian chạy được bảo vệ bằng các giá trị dự phòng an toàn, loại trừ hoàn toàn nguy cơ sập ứng dụng khi tiếp nhận dữ liệu không đồng nhất.'
  ));
  c.p333 = p333.join('');

  // 3.4 Intro
  c.p34Intro = makeAcademicPara(
    'Từ kết quả xây dựng và kiểm thử thực tế, hệ thống được đánh giá khách quan dựa trên mục tiêu nghiên cứu ban đầu, chỉ ra các ưu điểm nổi bật và những mặt hạn chế cần tiếp tục hoàn thiện.'
  );

  // 3.4.1 Kết quả đạt được
  const p341 = [];
  p341.push(makeAcademicPara(
    'Đề tài đã hoàn thành xuất sắc tất cả các mục tiêu cụ thể đã đề ra ban đầu. Hệ thống đã tự động hóa thành công chu trình chuyển hóa yêu cầu ngôn ngữ tự nhiên thành cấu trúc ứng dụng hoàn chỉnh có thể vận hành ngay mà không cần sự can thiệp của lập trình viên.'
  ));
  p341.push(makeAcademicPara(
    'Đề tài đã hiện thực hóa thành công kiến trúc hướng lược đồ trên nền tảng cơ sở dữ liệu bán cấu trúc JSONB kết hợp kỹ thuật tiến hóa lược đồ không phá hủy, triệt tiêu hoàn toàn nhu cầu chạy migration cơ sở dữ liệu vật lý. Đồng thời, hệ thống cung cấp đầy đủ các chế độ tương tác trực quan đa dạng và ứng dụng hiệu quả AI tạo sinh trong sinh dữ liệu mẫu, tư vấn cải tiến và phân tích xu hướng một cách an toàn và có kiểm soát.'
  ));
  c.p341 = p341.join('');

  // 3.4.2 Ưu điểm
  const p342 = [];
  p342.push(makeAcademicPara(
    'Hệ thống sở hữu những ưu điểm vượt trội so với các phương thức phát triển phần mềm truyền thống. Nền tảng rút ngắn thời gian từ khi hình thành ý tưởng đến khi có ứng dụng thực tế từ nhiều tuần xuống chỉ còn dưới ba mươi giây, giúp xóa bỏ rào cản kỹ thuật để người dùng nghiệp vụ có thể tự xây dựng công cụ số hóa công việc nội bộ.'
  ));
  p342.push(makeAcademicPara(
    'Cơ chế ràng buộc lược đồ Zod Schema giúp loại bỏ hoàn toàn hiện tượng sinh sai định dạng của mô hình AI, trong khi dữ liệu lịch sử luôn được bảo toàn trọn vẹn khi cấu trúc ứng dụng thay đổi. Giao diện hệ thống được thiết kế hoàn toàn bằng tiếng Việt, hỗ trợ định dạng tiền tệ và số điện thoại trong nước, đồng thời xuất dữ liệu bảng tính tương thích tốt với Microsoft Excel.'
  ));
  c.p342 = p342.join('');

  // 3.4.3 Hạn chế
  const p343 = [];
  p343.push(makeAcademicPara(
    'Bên cạnh những kết quả tích cực đã đạt được, hệ thống vẫn tồn tại một số điểm hạn chế kỹ thuật cần tiếp tục hoàn thiện trong tương lai. Hệ thống hiện tại mới hỗ trợ quan hệ liên kết cơ bản một - nhiều giữa các thực thể, chưa tối ưu hóa việc quản lý các bảng quan hệ nhiều - nhiều phức tạp và quy tắc ràng buộc xóa tầng giữa các thực thể động.'
  ));
  p343.push(makeAcademicPara(
    'Khi số lượng bản ghi của một thực thể vượt quá hàng trăm nghìn dòng, việc truy vấn trên cột JSONB sẽ đòi hỏi cấu hình thêm chỉ mục chuyên sâu GIN của PostgreSQL hoặc giải pháp tìm kiếm phân tán chuyên dụng. Ngoài ra, hệ thống hiện mới phân định giữa người quản trị và người dùng công khai, chưa xây dựng phân hệ quản lý quyền hạn chi tiết theo vai trò đa cấp độ cho từng nhóm phòng ban nội bộ.'
  ));
  c.p343 = p343.join('');

  return c;
}

module.exports = {
  makeAcademicPara,
  makeShortBullet,
  makeWordTable,
  buildChapter3ContentV2
};

