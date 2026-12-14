# Personal Finance Tracker (Sổ Tài Chính)

Ứng dụng web quản lý tài chính cá nhân full-stack giúp theo dõi thu chi, phân loại giao dịch tự động, thiết lập ngân sách theo tháng và trực quan hóa dòng tiền.

## Công nghệ sử dụng

- **Frontend (`client/`)**: React 19, Vite, Tailwind CSS v4, Lucide React
- **Backend (`server/`)**: FastAPI, PyMySQL, DBUtils (`PooledDB`), Pydantic v2, PyJWT, Passlib (`bcrypt`), Pandas, OpenPyXL, xlrd
- **Database**: MySQL (`utf8mb4`)

## Cấu trúc thư mục

```text
PersonalFinanceTracker/
├── client/                         # Ứng dụng React (Vite)
│   ├── src/
│   │   ├── lib/
│   │   │   ├── api.js              # Fetch client, xử lý JWT & refresh token
│   │   │   └── format.js           # Định dạng tiền tệ VND, ngày tháng, khoảng thời gian
│   │   ├── App.jsx                 # Giao diện Tổng quan, Giao dịch, Ngân sách, Danh mục
│   │   └── index.css               # Cấu hình Tailwind CSS v4
│   └── vite.config.js              # Proxy /api -> http://127.0.0.1:8000
├── server/                         # Backend FastAPI
│   ├── app/
│   │   ├── api/
│   │   │   ├── deps.py             # Dependency get_db, get_current_user
│   │   │   └── v1/                 # Routers: auth, transactions, categories, budgets, analytics
│   │   ├── core/                   # Config (.env), security (JWT/bcrypt), exception handlers
│   │   ├── db/                     # MySQL connection pool
│   │   ├── repositories/           # Truy vấn SQL thuần (PyMySQL)
│   │   ├── schemas/                # Pydantic request/response models
│   │   ├── services/               # Business logic, auto-categorization, import/export
│   │   └── main.py                 # Khởi tạo FastAPI app & lifespan
│   ├── database/
│   │   ├── schema.sql              # DDL tạo DB, bảng và danh mục mặc định
│   │   ├── migrations/             # Script migration bổ sung
│   │   ├── seed.py                 # Nạp dữ liệu mẫu từ CSV
│   │   └── personal_finance_tracker_dataset.csv
│   ├── tests/
│   │   └── test_regressions.py     # Unit tests (unittest)
│   ├── .env.example
│   └── .env
└── requirements.txt                # Danh sách thư viện Python
```

## Tính năng chính

- **Xác thực người dùng**: Đăng ký, đăng nhập, làm mới phiên với Access Token + Refresh Token rotation (`/api/v1/auth`).
- **Tổng quan (Dashboard)**: Thống kê tổng thu nhập, tổng chi tiêu, số dư ròng, tỷ lệ tiết kiệm, biểu đồ dòng tiền, cơ cấu danh mục và giao dịch gần đây (`/api/v1/analytics`).
- **Quản lý giao dịch**: Thêm, xem danh sách (lọc theo ngày, số tiền, danh mục, từ khóa), xóa, nhập file CSV/Excel kèm tự động phân loại theo từ khóa tiếng Việt/Anh và xuất file CSV/XLSX (`/api/v1/transactions`).
- **Quản lý ngân sách**: Tạo, sửa, xóa hạn mức chi tiêu theo tháng/năm (cho từng danh mục chi tiêu hoặc toàn bộ chi tiêu) và theo dõi tiến độ sử dụng (`/api/v1/budgets`).
- **Quản lý danh mục**: Sử dụng danh mục mặc định hệ thống hoặc tạo/sửa/xóa danh mục riêng (`/api/v1/categories`).

## Hướng dẫn cài đặt & chạy dự án

### Yêu cầu môi trường

- Python 3.12+
- Node.js 18+
- MySQL Server 8.0+

### 1. Cài đặt Backend (`server/`)

Tạo môi trường ảo (nếu chưa có) và cài đặt các gói phụ thuộc từ thư mục gốc:

```bash
python -m venv server/.venv
# Windows PowerShell:
server\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source server/.venv/bin/activate

pip install -r requirements.txt
```

Cấu hình biến môi trường cho backend:

```bash
cp server/.env.example server/.env
```

Mở `server/.env` và cập nhật thông tin kết nối MySQL (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) và `SECRET_KEY`.

### 2. Khởi tạo Database

Chạy file `server/database/schema.sql` trên MySQL để tạo cơ sở dữ liệu `personal_finance_db`, các bảng và 13 danh mục mặc định:

```bash
mysql -u root -p < server/database/schema.sql
```

*(Tùy chọn)* Nếu muốn nạp dữ liệu mẫu từ `personal_finance_tracker_dataset.csv` (lưu ý cài thêm `sqlparse` nếu chưa có):

```bash
cd server
python database/seed.py
```

### 3. Chạy Backend Server

```bash
cd server
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Health check: `http://127.0.0.1:8000/health`
- API Docs (Swagger UI): `http://127.0.0.1:8000/docs`

### 4. Cài đặt & chạy Frontend (`client/`)

```bash
cd client
npm install
npm run dev
```

Mặc định Vite chạy ở `http://localhost:5173` và proxy toàn bộ request `/api` sang `http://127.0.0.1:8000`.

## Kiểm tra & Test

- **Backend unit tests** (chạy trong thư mục `server/`):
  ```bash
  python -m unittest discover -s tests -v
  ```
- **Frontend lint & build** (chạy trong thư mục `client/`):
  ```bash
  npm run lint
  npm run build
  ```
