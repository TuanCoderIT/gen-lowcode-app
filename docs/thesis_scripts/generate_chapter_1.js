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
// First line: 1 cm (567 dxa), Left: 0, Right: 0
// Before: 6 pt (120 dxa), After: 6 pt (120 dxa)
// Line spacing: 1.5 lines (360 dxa)
// Regular Times New Roman 13pt, NO bold, NO italic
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

// Bullet for short list items only (same exact spacing, font, 1cm first line)
function makeBulletPara(text) {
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

function makeHeading2(text) {
  return `
<w:p>
  <w:pPr>
    <w:pStyle w:val="Heading2"/>
    <w:spacing w:before="240" w:after="120" w:line="360" w:lineRule="auto"/>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:b/><w:bCs/>
      <w:sz w:val="28"/><w:szCs w:val="28"/>
    </w:rPr>
  </w:pPr>
  <w:r>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:b/><w:bCs/>
      <w:sz w:val="28"/><w:szCs w:val="28"/>
    </w:rPr>
    <w:t xml:space="preserve">${escapeXml(text)}</w:t>
  </w:r>
</w:p>`;
}

function makeHeading3(text) {
  return `
<w:p>
  <w:pPr>
    <w:pStyle w:val="Heading3"/>
    <w:spacing w:before="180" w:after="120" w:line="360" w:lineRule="auto"/>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:b/><w:bCs/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
  </w:pPr>
  <w:r>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:b/><w:bCs/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
    <w:t xml:space="preserve">${escapeXml(text)}</w:t>
  </w:r>
</w:p>`;
}

function makeImageWithCaption(rId, docPrId, captionText) {
  return `
<w:p>
  <w:pPr>
    <w:pStyle w:val="NormalWeb"/>
    <w:spacing w:before="120" w:after="120" w:line="360" w:lineRule="auto"/>
    <w:jc w:val="center"/>
  </w:pPr>
  <w:r>
    <w:drawing>
      <wp:inline distT="0" distB="0" distL="0" distR="0">
        <wp:extent cx="5500000" cy="3070000"/>
        <wp:effectExtent l="0" t="0" r="0" b="0"/>
        <wp:docPr id="${docPrId}" name="Picture ${docPrId}"/>
        <wp:cNvGraphicFramePr>
          <a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/>
        </wp:cNvGraphicFramePr>
        <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
          <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
            <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
              <pic:nvPicPr>
                <pic:cNvPr id="${docPrId}" name=""/>
                <pic:cNvPicPr/>
              </pic:nvPicPr>
              <pic:blipFill>
                <a:blip r:embed="${rId}"/>
                <a:stretch><a:fillRect/></a:stretch>
              </pic:blipFill>
              <pic:spPr>
                <a:xfrm>
                  <a:off x="0" y="0"/>
                  <a:ext cx="5500000" cy="3070000"/>
                </a:xfrm>
                <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
              </pic:spPr>
            </pic:pic>
          </a:graphicData>
        </a:graphic>
      </wp:inline>
    </w:drawing>
  </w:r>
</w:p>
<w:p>
  <w:pPr>
    <w:pStyle w:val="NormalWeb"/>
    <w:spacing w:before="60" w:after="120" w:line="360" w:lineRule="auto"/>
    <w:jc w:val="center"/>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:b/><w:bCs/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
  </w:pPr>
  <w:r>
    <w:rPr>
      <w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>
      <w:b/><w:bCs/>
      <w:sz w:val="26"/><w:szCs w:val="26"/>
    </w:rPr>
    <w:t xml:space="preserve">${escapeXml(captionText)}</w:t>
  </w:r>
</w:p>`;
}

function buildChapter1Content() {
  const parts = [];

  // Intro
  parts.push(makeAcademicPara(
    'Chương này trình bày bối cảnh phát triển các ứng dụng phục vụ công tác quản trị, những khó khăn của phương thức phát triển phần mềm truyền thống và nhu cầu ứng dụng trí tuệ nhân tạo tạo sinh trong quá trình tạo lập ứng dụng. Trên cơ sở đó, chương xác định mục tiêu, đối tượng, phạm vi, bài toán nghiên cứu, phương pháp thực hiện, ý nghĩa của đề tài “Xây dựng nền tảng low-code hướng lược đồ tích hợp AI tạo sinh”, đồng thời khảo sát một số ứng dụng liên quan tiêu biểu trên thị trường hiện nay.'
  ));

  // 1.1. Bối cảnh của đề tài
  parts.push(makeHeading2('1.1. Bối cảnh của đề tài'));
  parts.push(makeAcademicPara(
    'Trong quá trình chuyển đổi số, các tổ chức ngày càng có nhu cầu sử dụng nhiều ứng dụng phục vụ quản lý công việc, khách hàng, nhân sự, hàng hóa, yêu cầu hỗ trợ và các hoạt động nội bộ khác. Mỗi đơn vị thường có quy trình nghiệp vụ, biểu mẫu thu thập dữ liệu và cách theo dõi công việc riêng. Vì vậy, nhu cầu xây dựng các ứng dụng quản trị có tính linh hoạt và khả năng điều chỉnh nhanh ngày càng trở nên cần thiết.'
  ));
  parts.push(makeAcademicPara(
    'Theo phương thức phát triển phần mềm truyền thống, việc xây dựng một ứng dụng thường cần sự tham gia của đội ngũ phân tích, thiết kế, lập trình và kiểm thử. Người dùng nghiệp vụ phải trình bày yêu cầu, sau đó chờ đội ngũ kỹ thuật chuyển hóa yêu cầu đó thành phần mềm. Khi quy trình nghiệp vụ thay đổi, phần mềm cũng cần được điều chỉnh tương ứng. Quy trình này có thể kéo dài, phát sinh chi phí và tạo khoảng cách giữa nhu cầu thực tế của người sử dụng với sản phẩm được triển khai.'
  ));
  parts.push(makeAcademicPara(
    'Các nền tảng phát triển ứng dụng ít mã ra đời nhằm giảm bớt khối lượng lập trình thủ công, cho phép người dùng tạo biểu mẫu, bảng dữ liệu và quy trình đơn giản thông qua thao tác cấu hình. Tuy nhiên, việc cấu hình vẫn có thể đòi hỏi người dùng hiểu về dữ liệu, quy tắc nghiệp vụ và cách tổ chức giao diện. Đây là rào cản đáng kể đối với nhóm người dùng không có chuyên môn kỹ thuật.'
  ));
  parts.push(makeAcademicPara(
    'Sự phát triển của trí tuệ nhân tạo tạo sinh mở ra khả năng tương tác với hệ thống bằng ngôn ngữ tự nhiên. Người dùng có thể mô tả nhu cầu theo cách gần với công việc hằng ngày, chẳng hạn như “quản lý danh sách khách hàng”, “theo dõi đơn hàng” hoặc “quản lý yêu cầu hỗ trợ”. Từ mô tả đó, hệ thống có thể hỗ trợ đề xuất cấu trúc ứng dụng phù hợp. Đây là cơ sở để nghiên cứu một nền tảng giúp rút ngắn khoảng cách giữa ý tưởng nghiệp vụ và quá trình tạo lập ứng dụng.'
  ));

  // 1.2. Lý do chọn đề tài
  parts.push(makeHeading2('1.2. Lý do chọn đề tài'));
  parts.push(makeAcademicPara(
    'Đề tài được lựa chọn từ nhu cầu thực tế trong việc phát triển nhanh các ứng dụng quản trị có quy mô nhỏ và vừa. Nhiều đơn vị cần các công cụ quản lý phù hợp với quy trình nội bộ, trong khi nguồn lực phát triển phần mềm chuyên nghiệp còn hạn chế. Việc mỗi yêu cầu nhỏ đều cần triển khai một hệ thống riêng có thể làm tăng thời gian, chi phí và khó khăn trong bảo trì.'
  ));
  parts.push(makeAcademicPara(
    'Bên cạnh đó, người dùng nghiệp vụ thường hiểu rõ quy trình công việc và dữ liệu cần quản lý, nhưng không có khả năng tự xây dựng ứng dụng bằng các công cụ lập trình truyền thống. Một nền tảng có thể tiếp nhận yêu cầu bằng ngôn ngữ tự nhiên, hỗ trợ tạo cấu trúc dữ liệu và giao diện quản lý phù hợp sẽ giúp người dùng chủ động hơn trong việc số hóa hoạt động của mình.'
  ));
  parts.push(makeAcademicPara(
    'Đề tài cũng có ý nghĩa trong việc nghiên cứu cách khai thác AI tạo sinh một cách có kiểm soát trong phát triển phần mềm. Thay vì chỉ sử dụng AI để tạo nội dung hoặc trả lời hội thoại, AI có thể được định hướng để hỗ trợ chuyển đổi yêu cầu nghiệp vụ thành các thành phần có cấu trúc, phục vụ quá trình tạo ứng dụng.'
  ));

  // 1.3. Mục tiêu của đề tài (formerly 1.4)
  parts.push(makeHeading2('1.3. Mục tiêu của đề tài'));
  parts.push(makeHeading3('1.3.1. Mục tiêu tổng quát'));
  parts.push(makeAcademicPara(
    'Đề tài hướng đến xây dựng một nền tảng phát triển ứng dụng ít mã có tích hợp trí tuệ nhân tạo tạo sinh, giúp người dùng có thể chuyển đổi nhu cầu quản trị được mô tả bằng ngôn ngữ tự nhiên thành một ứng dụng quản lý dữ liệu có thể sử dụng. Nền tảng cần hỗ trợ quá trình tạo lập, điều chỉnh và khai thác ứng dụng, đồng thời giảm sự phụ thuộc của người dùng không chuyên vào thao tác lập trình thủ công.'
  ));

  parts.push(makeHeading3('1.3.2. Mục tiêu cụ thể'));
  parts.push(makeAcademicPara('Để đạt được mục tiêu tổng quát, đề tài đặt ra các mục tiêu cụ thể sau:'));
  parts.push(makeBulletPara('Nghiên cứu và xác định các thành phần cần thiết của một ứng dụng quản trị dữ liệu, bao gồm thông tin cần quản lý, biểu mẫu nhập liệu, danh sách dữ liệu và các hình thức theo dõi tổng quan.'));
  parts.push(makeBulletPara('Xây dựng cơ chế tiếp nhận yêu cầu bằng ngôn ngữ tự nhiên và ứng dụng AI tạo sinh để hỗ trợ chuyển hóa yêu cầu đó thành cấu trúc ứng dụng phù hợp.'));
  parts.push(makeBulletPara('Xây dựng chức năng tạo và quản lý dữ liệu cơ bản, hỗ trợ người dùng nhập mới, tra cứu, tìm kiếm, chỉnh sửa và xóa dữ liệu.'));
  parts.push(makeBulletPara('Hỗ trợ nhiều hình thức khai thác dữ liệu như biểu mẫu, bảng dữ liệu, thống kê trực quan, bảng theo dõi công việc và biểu mẫu thu thập dữ liệu công khai.'));
  parts.push(makeBulletPara('Cho phép người dùng điều chỉnh ứng dụng theo nhu cầu phát sinh trong quá trình sử dụng, đồng thời duy trì dữ liệu đã được lưu trữ.'));
  parts.push(makeBulletPara('Bổ sung các chức năng hỗ trợ vận hành, gồm tạo dữ liệu thử, kiểm tra chất lượng dữ liệu, lưu cách hiển thị dữ liệu và đề xuất cải tiến ứng dụng.'));
  parts.push(makeBulletPara('Kiểm thử và đánh giá hệ thống thông qua các tình huống quản trị dữ liệu phổ biến, từ đó xác định mức độ đáp ứng mục tiêu của đề tài.'));

  // 1.4. Đối tượng, phạm vi và bài toán nghiên cứu (merged 1.3 into 1.5, split into level 3)
  parts.push(makeHeading2('1.4. Đối tượng, phạm vi và bài toán nghiên cứu'));
  parts.push(makeAcademicPara(
    'Để định hình rõ ràng ranh giới và trọng tâm giải quyết của đề tài, tiểu mục này làm rõ đối tượng nghiên cứu, phạm vi ứng dụng thực tế và bài toán kỹ thuật cốt lõi được đặt ra.'
  ));

  parts.push(makeHeading3('1.4.1. Đối tượng nghiên cứu'));
  parts.push(makeAcademicPara(
    'Đối tượng nghiên cứu của đề tài là các nền tảng phát triển ứng dụng ít mã, phương pháp tạo ứng dụng từ yêu cầu bằng ngôn ngữ tự nhiên và khả năng ứng dụng AI tạo sinh trong hỗ trợ phát triển phần mềm.'
  ));

  parts.push(makeHeading3('1.4.2. Phạm vi nghiên cứu'));
  parts.push(makeAcademicPara(
    'Phạm vi của đề tài tập trung vào các ứng dụng quản trị dữ liệu có cấu trúc, chẳng hạn như quản lý khách hàng, nhân sự, hàng hóa, công việc, yêu cầu hỗ trợ, sự kiện hoặc thông tin học viên. Hệ thống hướng đến việc hỗ trợ tạo ứng dụng ở mức cơ bản đến trung bình, phù hợp với nhu cầu quản lý nội bộ.'
  ));
  parts.push(makeAcademicPara(
    'Đề tài chưa tập trung vào các nội dung như quản lý phân quyền phức tạp theo nhiều cấp, xử lý dữ liệu quy mô rất lớn, tích hợp sâu với nhiều hệ thống bên ngoài, quản lý quy trình nghiệp vụ nhiều bước hoặc thay thế hoàn toàn quy trình phát triển phần mềm chuyên nghiệp.'
  ));

  parts.push(makeHeading3('1.4.3. Bài toán nghiên cứu'));
  parts.push(makeAcademicPara(
    'Bài toán đặt ra là làm thế nào để hỗ trợ người dùng không chuyên về kỹ thuật có thể tạo một ứng dụng quản trị cơ bản từ mô tả bằng ngôn ngữ tự nhiên, đồng thời vẫn bảo đảm tính nhất quán của dữ liệu và khả năng mở rộng khi nhu cầu nghiệp vụ thay đổi.'
  ));
  parts.push(makeAcademicPara('Từ bài toán tổng quát trên, đề tài tập trung giải quyết các nội dung sau:'));
  parts.push(makeBulletPara('Tiếp nhận và làm rõ yêu cầu tạo ứng dụng từ ngôn ngữ tự nhiên. Hỗ trợ xác định các nhóm dữ liệu, thông tin cần thu thập và cách tổ chức quản lý dữ liệu.'));
  parts.push(makeBulletPara('Hỗ trợ tạo các giao diện cơ bản phục vụ nhập liệu, tra cứu, theo dõi và thống kê.'));
  parts.push(makeBulletPara('Cho phép người dùng cập nhật yêu cầu ứng dụng trong quá trình sử dụng.'));
  parts.push(makeBulletPara('Bảo đảm dữ liệu đã nhập vẫn được duy trì khi cấu trúc ứng dụng được điều chỉnh.'));
  parts.push(makeBulletPara('Hỗ trợ người dùng đánh giá dữ liệu, khai thác thông tin tổng quan và chia sẻ biểu mẫu thu thập dữ liệu khi cần thiết.'));

  // 1.5. Phương pháp thực hiện (formerly 1.6)
  parts.push(makeHeading2('1.5. Phương pháp thực hiện'));
  parts.push(makeAcademicPara('Đề tài được thực hiện theo các phương pháp chính sau:'));
  parts.push(makeBulletPara('Nghiên cứu tài liệu về phát triển ứng dụng ít mã, AI tạo sinh và các phương pháp xây dựng ứng dụng dựa trên cấu hình.'));
  parts.push(makeBulletPara('Khảo sát các nhóm chức năng phổ biến trong ứng dụng quản trị nhằm xác định nhu cầu dữ liệu, biểu mẫu và hình thức hiển thị.'));
  parts.push(makeBulletPara('Phân tích yêu cầu để xác định các chức năng cần thiết của nền tảng.'));
  parts.push(makeBulletPara('Thiết kế và xây dựng thử nghiệm hệ thống theo từng nhóm chức năng.'));
  parts.push(makeBulletPara('Kiểm thử hệ thống bằng các tình huống tạo và sử dụng ứng dụng quản trị.'));
  parts.push(makeBulletPara('Đánh giá kết quả dựa trên khả năng đáp ứng yêu cầu, tính thuận tiện khi sử dụng và mức độ phù hợp với bài toán đặt ra.'));

  // 1.6. Ý nghĩa của đề tài (formerly 1.7)
  parts.push(makeHeading2('1.6. Ý nghĩa của đề tài'));
  parts.push(makeHeading3('1.6.1. Ý nghĩa khoa học'));
  parts.push(makeAcademicPara(
    'Về mặt lý thuyết, đề tài góp phần tìm hiểu khả năng kết hợp giữa nền tảng phát triển ứng dụng ít mã và trí tuệ nhân tạo tạo sinh trong quá trình phát triển phần mềm. Kết quả nghiên cứu có thể là cơ sở tham khảo cho các hướng tiếp cận hỗ trợ người dùng không chuyên tham gia vào quá trình xây dựng ứng dụng.'
  ));
  parts.push(makeHeading3('1.6.2. Ý nghĩa thực tiễn'));
  parts.push(makeAcademicPara(
    'Về mặt thực tiễn, đề tài hướng đến việc giảm thời gian tạo lập các ứng dụng quản trị cơ bản, giúp người dùng dễ dàng chuyển hóa nhu cầu nghiệp vụ thành công cụ hỗ trợ công việc. Nền tảng cũng tạo điều kiện cho việc thử nghiệm nhanh các ý tưởng quản lý trước khi đầu tư phát triển hệ thống chuyên sâu.'
  ));

  // 1.7. Một số ứng dụng liên quan đến đề tài (NEW SECTION)
  parts.push(makeHeading2('1.7. Một số ứng dụng liên quan đến đề tài'));
  parts.push(makeAcademicPara(
    'Nhằm làm rõ tính mới và vị trí của đề tài trong bức tranh công nghệ hiện đại, tiểu mục này tiến hành khảo sát và phân tích ba nền tảng tiêu biểu đại diện cho các hướng tiếp cận phát triển ứng dụng ít mã và không mã phổ biến hiện nay gồm Airtable, Retool và Google AppSheet.'
  ));

  // 1.7.1. Airtable
  parts.push(makeHeading3('1.7.1. Nền tảng Airtable'));
  parts.push(makeAcademicPara(
    'Airtable là nền tảng quản trị cơ sở dữ liệu cộng tác trực tuyến kết hợp giao diện thân thiện của bảng tính điện tử với sức mạnh lưu trữ của cơ sở dữ liệu quan hệ. Nền tảng cho phép người dùng định nghĩa các trường dữ liệu đa dạng gồm văn bản, số học, lựa chọn đơn, lựa chọn nhiều, ngày tháng, tệp đính kèm và quan hệ liên kết giữa các bảng. Bên cạnh chế độ xem bảng lưới truyền thống, Airtable hỗ trợ linh hoạt các chế độ xem như bảng Kanban, lịch biểu, thư viện ảnh và biểu mẫu thu thập dữ liệu trực tuyến. Gần đây, Airtable đã tích hợp tính năng AI hỗ trợ tóm tắt và phân loại thông tin.'
  ));
  parts.push(makeAcademicPara(
    'Ưu điểm nổi bật của Airtable là trải nghiệm người dùng trực quan, khả năng cộng tác nhóm theo thời gian thực và hệ sinh thái tích hợp đa dạng. Tuy nhiên, hạn chế của nền tảng là chi phí bản quyền định kỳ khá cao đối với các doanh nghiệp vừa và nhỏ, khả năng tùy biến quy trình logic phức tạp còn gò bó, và người dùng vẫn phải tự tay thiết kế thủ công các bảng dữ liệu cùng mối liên kết từ đầu thay vì được sinh tự động thông qua ngôn ngữ tự nhiên như hệ thống trong đề tài.'
  ));
  parts.push(makeImageWithCaption('rId20', '9001', 'Hình 1.1. Giao diện quản trị cơ sở dữ liệu và bảng công việc của nền tảng Airtable'));

  // 1.7.2. Retool
  parts.push(makeHeading3('1.7.2. Nền tảng Retool'));
  parts.push(makeAcademicPara(
    'Retool là nền tảng phát triển ứng dụng ít mã chuyên sâu dành cho kỹ sư phần mềm nhằm xây dựng nhanh chóng các công cụ quản trị nội bộ và bảng điều khiển vận hành. Retool cung cấp thư viện phong phú gồm hơn một trăm thành phần giao diện kéo thả chuẩn hóa như bảng dữ liệu, biểu mẫu, nút bấm, biểu đồ thống kê và trình duyệt tệp. Các thành phần này có thể kết nối trực tiếp tới nhiều nguồn dữ liệu doanh nghiệp khác nhau như cơ sở dữ liệu PostgreSQL, MySQL, MongoDB và các dịch vụ giao tiếp qua REST API hoặc GraphQL.'
  ));
  parts.push(makeAcademicPara(
    'Điểm mạnh vượt trội của Retool nằm ở khả năng tùy biến sâu, cho phép lập trình viên viết mã JavaScript trực tiếp trên từng thành phần và tích hợp trực tiếp vào hạ tầng dữ liệu sẵn có của đơn vị. Mặc dù vậy, nhược điểm lớn nhất là nền tảng đòi hỏi người xây dựng ứng dụng phải có chuyên môn lập trình vững chắc về câu lệnh truy vấn dữ liệu và ngôn ngữ kịch bản web, do đó không phù hợp cho người dùng nghiệp vụ thuần túy. Ngược lại, hệ thống của đề tài tập trung vào việc tự động hóa toàn diện từ ngôn ngữ tự nhiên sang ứng dụng hoàn chỉnh cho đối tượng người dùng không chuyên.'
  ));
  parts.push(makeImageWithCaption('rId21', '9002', 'Hình 1.2. Môi trường phát triển công cụ nội bộ và bảng điều khiển của nền tảng Retool'));

  // 1.7.3. Google AppSheet
  parts.push(makeHeading3('1.7.3. Nền tảng Google AppSheet'));
  parts.push(makeAcademicPara(
    'Google AppSheet là nền tảng phát triển ứng dụng không mã thuộc hệ sinh thái Google Workspace, cho phép người dùng chuyển hóa nhanh chóng các bảng tính Google Sheets, bảng dữ liệu Excel hoặc cơ sở dữ liệu đám mây thành các ứng dụng di động và ứng dụng web. AppSheet tự động phân tích cấu trúc cột của bảng tính nguồn để suy diễn kiểu dữ liệu tương ứng, sau đó đề xuất các giao diện xem danh sách, bản đồ vị trí, lịch làm việc và biểu mẫu nhập liệu.'
  ));
  parts.push(makeAcademicPara(
    'Ưu điểm của AppSheet là sự gắn kết chặt chẽ với các dịch vụ văn phòng của Google, hỗ trợ xuất sắc môi trường thiết bị di động và khả năng làm việc khi không có kết nối mạng. Tuy nhiên, khả năng tùy biến giao diện web trên máy tính còn đơn điệu và tuân thủ cứng nhắc theo các mẫu dựng sẵn, đồng thời việc khởi tạo ứng dụng phụ thuộc chặt chẽ vào việc người dùng phải chuẩn bị sẵn cấu trúc bảng tính hợp lệ từ trước. Nền tảng của đề tài mang lại sự linh hoạt cao hơn khi chỉ yêu cầu mô tả ý tưởng bằng lời văn tự nhiên và hệ thống tự động sinh toàn bộ mô hình dữ liệu, biểu mẫu động và bảng Kanban tương tác.'
  ));
  parts.push(makeImageWithCaption('rId22', '9003', 'Hình 1.3. Giao diện thiết kế ứng dụng No-code của nền tảng Google AppSheet'));

  // 1.8. Cấu trúc báo cáo
  parts.push(makeHeading2('1.8. Cấu trúc báo cáo'));
  parts.push(makeAcademicPara(
    'Báo cáo tốt nghiệp được cấu trúc thành ba chương nội dung chính cùng phần kết luận và hướng phát triển, phản ánh toàn diện quá trình nghiên cứu, thiết kế, triển khai và đánh giá đề tài:'
  ));
  parts.push(makeAcademicPara(
    'Chương 1 trình bày tổng quan về đề tài, phân tích bối cảnh phát triển ứng dụng quản trị trong chuyển đổi số, lý do lựa chọn hướng nghiên cứu, xác định mục tiêu tổng quát và cụ thể, đối tượng, phạm vi cùng bài toán kỹ thuật cần giải quyết, phương pháp thực hiện, ý nghĩa khoa học và thực tiễn, đồng thời khảo sát các nền tảng công nghệ liên quan trên thị trường.'
  ));
  parts.push(makeAcademicPara(
    'Chương 2 trình bày cơ sở lý thuyết, các công nghệ nền tảng được lựa chọn, phân tích chi tiết yêu cầu chức năng và yêu cầu phi chức năng của hệ thống. Trên cơ sở đó, chương mô tả chi tiết thiết kế kiến trúc tổng thể, mô hình dữ liệu bán cấu trúc JSONB, cấu trúc đặc tả ứng dụng AppSpec, thiết kế giao diện động và luồng xử lý tự động hóa tích hợp AI tạo sinh.'
  ));
  parts.push(makeAcademicPara(
    'Chương 3 trình bày chi tiết quá trình xây dựng, kiểm thử và đánh giá hệ thống. Nội dung bao gồm môi trường và công cụ phát triển, quá trình hiện thực hóa các phân hệ chức năng cốt lõi, kết quả kiểm thử chức năng theo kịch bản thực tế, kiểm tra chất lượng mã nguồn, đồng thời phân tích những ưu điểm đạt được và các điểm hạn chế cần hoàn thiện.'
  ));
  parts.push(makeAcademicPara(
    'Phần Kết luận và Hướng phát triển tổng kết lại các kết quả đạt được về mặt học thuật và thực tiễn của đề tài, thẳng thắn nhìn nhận những mặt hạn chế hiện tại, đồng thời đề xuất các định hướng nghiên cứu và giải pháp nâng cấp mở rộng hệ thống trong tương lai.'
  ));

  return parts.join('\n');
}

module.exports = {
  buildChapter1Content
};

