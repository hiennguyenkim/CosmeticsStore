# Kế Hoạch Nâng Cấp Hệ Thống Lá Xanh Cosmetics

Dựa trên yêu cầu "thực hiện tất cả" các đề xuất nâng cấp từ kiến trúc đến giao diện, dưới đây là lộ trình triển khai chi tiết:

## Giai đoạn 1: Chuẩn hóa Giao diện cốt lõi (Color & Typography)
- **Mục tiêu:** Mang lại cảm giác "mỹ phẩm thiên nhiên", sang trọng và sạch sẽ.
- **Công việc:** 
  - Cập nhật `public/css/variables.css`: Đổi tông màu chủ đạo sang Xanh lá thiên nhiên, thêm bảng màu Neutral cho text và background.
  - Cập nhật font chữ Google (Inter hoặc Roboto) để tăng tính hiện đại.
  - Tinh chỉnh bóng đổ (shadows), góc bo tròn (border-radius) chuẩn e-commerce.

## Giai đoạn 2: Tối ưu Trải nghiệm Tương tác (UX/Micro-interactions)
- **Mục tiêu:** Cải thiện cảm giác mượt mà khi người dùng tương tác.
- **Công việc:**
  - Nâng cấp `public/js/toast.js` và `public/css/components.css` để có Toast Message chuẩn mực, vuốt mượt mà.
  - Cập nhật luồng "Thêm vào giỏ hàng": Thêm hiệu ứng loading, đổi trạng thái nút khi thêm thành công, và làm nổi bật icon giỏ hàng trên Header.
  - Bổ sung Skeleton Loading cho các trang tải danh sách sản phẩm.

## Giai đoạn 3: Nâng cấp Giao diện Sản phẩm & Mobile First
- **Mục tiêu:** Tối ưu hóa chuyển đổi mua hàng và trải nghiệm trên điện thoại.
- **Công việc:**
  - Cập nhật Product Card (`public/css/products.css`): Làm đẹp hình ảnh, thêm nút "Thêm vào giỏ" ngay trên card khi hover.
  - Giao diện Mobile (`public/css/responsive.css`): Bổ sung Bottom Navigation Bar cho màn hình nhỏ giúp người dùng dễ dàng chuyển trang (Trang chủ, Danh mục, Giỏ hàng, Tài khoản).
  - Cải thiện trang Chi tiết sản phẩm (`product-detail.html`): Căn chỉnh layout rõ ràng hơn, thêm hiệu ứng phóng to ảnh cơ bản.

## Giai đoạn 4: Tối ưu Luồng Thanh toán (Checkout)
- **Mục tiêu:** Giảm tỷ lệ bỏ giỏ hàng, giao diện tin cậy.
- **Công việc:**
  - Chỉnh sửa `checkout.html` và `public/css/cart.css` thành layout thanh toán 1 trang (One-page Checkout) dạng lưới 2 cột hiện đại trên desktop, 1 cột trên mobile.
  - Format lại toàn bộ hiển thị tiền tệ (₫) rõ ràng.

## Giai đoạn 5: Tách biệt Logic Khởi tạo (Smart Seeder)
- **Mục tiêu:** Giảm tải `server.js`, quản lý dữ liệu mẫu chuyên nghiệp.
- **Công việc:** 
  - Đưa logic `seedDatabase()` từ `server.js` ra tệp `scripts/seed.js` riêng biệt và chỉ chạy khi cần thiết (qua lệnh npm).
  
---
*Vui lòng phản hồi "Đồng ý" để tôi bắt đầu triển khai ngay Giai đoạn 1!*