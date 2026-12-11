# Sổ Tài Chính

Giao diện quản lý thu chi cá nhân được xây dựng bằng React, JavaScript,
Tailwind CSS và Vite. Giao diện dùng bảng màu đơn sắc trắng, đen và xám.

## Chạy ứng dụng

1. Cấu hình MySQL và `SECRET_KEY` trong `server/.env`. Tạo khóa ngẫu nhiên dài
   tối thiểu 32 ký tự; không dùng khóa mẫu công khai.
2. Khởi động API từ thư mục `server`:

   ```powershell
   .\.venv\Scripts\Activate.ps1
   uvicorn app.main:app --reload
   ```

3. Cài dependencies và chạy giao diện từ thư mục `client`:

   ```powershell
   npm install
   npm run dev
   ```

Vite chuyển tiếp các yêu cầu `/api` đến `http://127.0.0.1:8000`. Có thể đặt
`VITE_API_BASE_URL` để dùng một API base URL khác (mặc định `/api/v1`).

## Chức năng

- Đăng ký, đăng nhập, làm mới phiên và đăng xuất.
- Tổng quan thu chi, dòng tiền và phân tích theo danh mục.
- Tạo, lọc, phân trang, nhập CSV/Excel và xuất CSV/Excel giao dịch.
- Quản lý danh mục và ngân sách; xem tiến độ ngân sách.
