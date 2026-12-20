/**
 * Single source of truth for the homepage FAQ.
 *
 * FAQSection renders this array and Index.tsx derives its FAQPage JSON-LD from
 * it. Google's FAQPage policy requires every Q&A in the markup to be visible on
 * the page, so the two must never be maintained as separate copies — markup
 * containing answers that aren't in the DOM is grounds for a structured-data
 * manual action.
 *
 * Answers must also agree with /chinh-sach-giao-hang (src/pages/PolicyPage.tsx),
 * which is the document that actually governs a sale.
 */
export const faqData = [
  // 4 câu cam kết dịch vụ (A Khoa duyệt 19/12/2026) — thay các câu cũ trùng ý về
  // phí/thời gian giao hàng và đăng ký chính chủ.
  {
    question: 'Phí giao sim và thời gian giao như thế nào?',
    answer:
      'Sim được giao miễn phí trong 30 phút tại nội thành TP.HCM. Các tỉnh áp dụng theo chính sách giao hàng.',
  },
  {
    question: 'Có được kiểm tra sim trước khi trả tiền không?',
    answer:
      'Có. Quý khách nhận sim, kiểm tra đúng số và thông tin chính chủ rồi mới trả tiền.',
  },
  {
    question: 'Đăng ký thông tin chính chủ như thế nào?',
    answer:
      'Nhân viên hỗ trợ đăng ký thông tin chính chủ tận nơi. Quý khách không cần ra cửa hàng.',
  },
  {
    question: 'Làm sao giữ số trước khi giao?',
    answer:
      'Quý khách chọn số với giá niêm yết trên web, sau đó nhắn Zalo 0933.686.666 để giữ số.',
  },
  {
    question: 'Cách mua SIM số đẹp tại CHONSOMOBIFONE.COM?',
    answer:
      'Quý khách chọn số ưng ý, nhấn "MUA NGAY", điền thông tin nhận hàng rồi chờ nhân viên liên hệ xác nhận đơn. Thanh toán khi nhận SIM (COD) hoặc chuyển khoản trước.',
  },
  {
    question: 'Có được đổi trả SIM không?',
    answer:
      'Giao sai số so với đơn đã xác nhận: đổi lại đúng số hoặc hoàn tiền 100%. SIM không kích hoạt được do lỗi kỹ thuật từ đầu: đổi SIM mới cùng số miễn phí. SIM đã kích hoạt và sử dụng bình thường thì không áp dụng đổi trả vì thay đổi ý định.',
  },
  {
    question: 'Làm sao để khiếu nại / góp ý?',
    answer:
      'Quý khách vui lòng gọi hotline 0933.686.666 (T2–T7: 8:00–17:00, CN nghỉ), nhắn Zalo 0933.686.666 hoặc gửi email hotro@chonsomobifone.com.',
  },
  {
    question: 'Địa chỉ cửa hàng ở đâu?',
    answer: 'Cửa hàng tại 43A Đường số 9, Phường Tân Hưng, TP. Hồ Chí Minh. T2–T7: 8:00–17:00 (CN nghỉ).',
  },
];
