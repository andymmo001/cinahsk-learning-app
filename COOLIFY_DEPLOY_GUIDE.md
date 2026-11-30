# Hướng Dẫn Deploy Hệ Thống Học Tiếng Trung CinaHSK Lên Coolify (Qua Git & WordPress)

Tài liệu này hướng dẫn từng bước triển khai toàn bộ hệ thống **CinaHSK Learning Platform & Super Admin Studio** lên **Coolify** qua Git, kết nối với **Website WordPress độc lập** chạy trên cùng hệ thống Coolify và lưu trữ học liệu trên **Cloudflare R2**.

---

## 1. Kiến Trúc Tổng Quan Trên Coolify

Trên Server Coolify của bạn sẽ có 2 dịch vụ hoạt động song song:

1. **Dịch vụ 1 — Website WordPress (Đã có sẵn trên Coolify, ví dụ `https://cinahsk.com`):**
   - Cài đặt file Plugin `wordpress-connector/hsk-learning-connector.php`.
   - Đảm nhiệm: Trang Landing Page Đăng ký / Đăng nhập học viên (bắt buộc nhập Số điện thoại & đồng ý nhận cuộc gọi xác thực), lưu trữ 100% thông tin học viên, thời lượng học, tiến độ hoàn thành vào 2 bảng MySQL (`wp_hsk_student_progress` và `wp_hsk_learning_history`).
   - **Cơ chế giới hạn Học thử:** Học viên mới đăng ký (`phone_verified = pending_call`) **chỉ được mở học thử Bài 1**. Toàn bộ Bài 2 đến Bài 16 sẽ bị khóa (`🔒 Chờ xác thực SĐT`) ở cả Frontend và Backend API cho tới khi bộ phận giáo vụ gọi điện xác thực và bấm **"📞 Đã gọi — Duyệt Xác Thực"**.

2. **Dịch vụ 2 — `cinahsk-learning-engine` (Deploy tự động từ Git lên Coolify, ví dụ `https://app.cinahsk.com`):**
   - Cung cấp Giao diện Phòng học tương tác 6 bước (`/`) và Trang Quản trị Super Admin bảo mật (`/quantrivien` — đường dẫn `/admin` cũ đã bị khóa 404).
   - Chứa thư mục `/books` (quét, đổi tên, xóa dọn dẹp và tự động giải nén file `.zip` giáo trình), kết nối Gemini AI sinh học liệu, trình biên tập bài học trực quan (No-Code cho giáo viên) và đồng bộ Cloudflare R2.

---

## 2. Bước 1: Đẩy Source Code Lên GitHub / GitLab

File `.gitignore` trong dự án đã được cấu hình sẵn để **chặn các thư mục PDF/MP3 nặng (`HSK1/`, `books/`, `*.pdf`, `*.zip`)** không bị đẩy nhầm lên Git.

Mở Terminal tại thư mục dự án `/Users/andynguyen/Desktop/App Học tiếng` và chạy các lệnh sau:

```bash
cd "/Users/andynguyen/Desktop/App Học tiếng"

git init
git add .
git commit -m "Initial commit: CinaHSK Learning Platform & Super Admin"
git branch -M main
git remote add origin <URL_GIT_REPOSITORY_CUA_BAN>
git push -u origin main
```

---

## 3. Bước 2: Tạo Service Mới Từ Git Trên Coolify

1. Đăng nhập vào bảng điều khiển **Coolify** của bạn.
2. Chọn **Projects** -> Chọn Project đang chứa WordPress của bạn (để 2 dịch vụ nằm chung mạng nội bộ) -> Bấm **+ Add New Resource**.
3. Chọn **Public Repository** hoặc **Private Repository (GitHub App / Deploy Key)** -> Chọn repo bạn vừa push lên ở Bước 1.
4. Ở mục **Build Pack**, chọn **`Dockerfile`** (Coolify sẽ tự động nhận file `Dockerfile` ở thư mục gốc của dự án, đã cài sẵn Node.js 20, Python 3, `FFmpeg`, `poppler-utils` và `unzip`).
5. Cấu hình **General Settings**:
   - **Domains:** Nhập tên miền phụ cho phòng học, ví dụ: `https://app.cinahsk.com` (Nhớ trỏ DNS bản ghi `A` hoặc `CNAME` của `app.cinahsk.com` trên Cloudflare về IP của VPS Coolify).
   - **Ports Exposes:** `3000`

---

## 4. Bước 3: Cấu Hình Biến Môi Trường (Environment Variables) Trên Coolify

Trong giao diện Service vừa tạo trên Coolify, chuyển sang tab **Environment Variables** và thêm các biến sau:

```env
PORT=3000

# 1. Bảo mật Super Admin (Chỉ 1 User Toàn Quyền tại https://app.cinahsk.com/quantrivien)
ADMIN_USERNAME=cinahsk_master
ADMIN_PASSWORD_HASH=CinaHSK@2026#Secure
ADMIN_SESSION_SECRET=Chuoi_Bi_Mat_Ky_Token_Admin_Ngau_Nhien_64_Ky_Tu

# 2. Kết nối & Ký số SSO với Website WordPress
WP_SITE_URL=https://cinahsk.com
WP_WEBHOOK_SECRET=hsk_super_secret_bridge_key_2026

# 3. Google Gemini API Key (Miễn phí từ https://aistudio.google.com/)
GEMINI_API_KEY=AIzaSy...
GEMINI_MODEL=gemini-2.5-flash

# 4. Đường dẫn lưu trữ bền vững trong Container
BOOKS_DIR=/app/books
DATA_DIR=/app/data

# 5. Cloudflare R2 Storage (Tùy chọn - Lưu MP3, PDF & Video giáo viên)
R2_ACCOUNT_ID=your_cloudflare_account_id
R2_ACCESS_KEY_ID=your_r2_access_key_id
R2_SECRET_ACCESS_KEY=your_r2_secret_access_key
R2_BUCKET_NAME=hsk-learning-storage
R2_PUBLIC_CDN_URL=https://cdn.cinahsk.com
```

> **Lưu ý quan trọng:** Giá trị của `WP_WEBHOOK_SECRET` trên Coolify phải **giống hệt** với ô *"Khóa Bảo Mật Kết Nối"* trong trang cài đặt Plugin trên WordPress.

---

## 5. Bước 4: Gắn Persistent Storage (Lưu Trữ Bền Vững) Trên Coolify

Để khi bạn `git push` cập nhật giao diện hoặc code mới, toàn bộ file giáo trình `.zip` đã giải nén trong `/app/books` và các khóa học AI đã tạo trong `/app/data` **không bao giờ bị mất khi container build lại**:

1. Trong Service trên Coolify, vào tab **Storages (Persistent Volumes)** -> Bấm **+ Add**.
2. Thêm **2 Volume** sau:
   - **Volume 1 (Lưu giáo trình gốc & file `.zip` giải nén):**
     - **Name:** `cinahsk-books-storage`
     - **Destination Path (trong Container):** `/app/books`
   - **Volume 2 (Lưu dữ liệu khóa học đã biên tập & cache):**
     - **Name:** `cinahsk-data-storage`
     - **Destination Path (trong Container):** `/app/data`
3. Bấm **Deploy** ở góc trên bên phải để Coolify tiến hành build và khởi chạy ứng dụng!

---

## 6. Bước 5: Cài Đặt Plugin Lên Website WordPress Trên Coolify

1. Nén thư mục `wordpress-connector` (chứa file `hsk-learning-connector.php`) thành file `hsk-learning-connector.zip`.
2. Đăng nhập vào `wp-admin` của Website WordPress trên Coolify (`https://cinahsk.com/wp-admin`).
3. Vào **Plugins -> Add New -> Upload Plugin** -> Chọn file `hsk-learning-connector.zip` và bấm **Activate (Kích hoạt)**.
4. Khi kích hoạt, Plugin sẽ tự động khởi tạo 2 bảng MySQL trong Database của WordPress:
   - `wp_hsk_student_progress` (Lưu SĐT, trạng thái gọi xác thực `pending_call` / `verified`, trình độ HSK 1-6, thời lượng học, điểm XP).
   - `wp_hsk_learning_history` (Lưu chi tiết từng buổi học, điểm tập viết, điểm phát âm, điểm bài kiểm tra).
5. Trong menu bên trái của `wp-admin`, bấm vào **📜 Học Viên HSK**:
   - Điền **URL Hệ Thống Bài Giảng:** `https://app.cinahsk.com`
   - Điền **Khóa Bảo Mật Kết Nối:** (Khớp với `WP_WEBHOOK_SECRET` trên Coolify).
   - Bấm **Lưu Cấu Hình**.
6. Tạo một Trang (Page) mới trên WordPress (ví dụ đường dẫn `/hoc-truc-tuyen/`) và chèn shortcode:
   ```text
   [hsk_academy_portal course="hsk1" require_login="true"]
   ```

---

## 7. Quy Trình Vận Hành Hàng Ngày (Xác Thực SĐT Học Viên & Tạo Bài Học)

1. **Khi có Học viên mới đăng ký trên WordPress (`/hoc-truc-tuyen/`):**
   - Học viên điền Họ tên, Số điện thoại, Email, chọn Trình độ HSK và tích xác nhận đồng ý nhận cuộc gọi xác thực.
   - Ngay sau khi đăng ký, tài khoản ở trạng thái **`⏳ Chờ gọi xác thực` (`pending_call`)**: Học viên **chỉ được mở học thử Bài 1 (你好 — Xin chào!)**, toàn bộ Bài 2 trở đi đều hiển thị biểu tượng khóa `🔒 Chờ xác thực SĐT`.
2. **Giáo vụ gọi điện xác thực và Mở khóa lộ trình:**
   - Giáo vụ vào `wp-admin` -> **📜 Học Viên HSK** (hoặc vào `https://app.cinahsk.com/admin`), xem Số điện thoại mới đăng ký và gọi điện xác thực với học viên.
   - Sau khi gọi xong, bấm nút **`📞 Đã gọi — Duyệt Xác Thực`**.
   - Ngay lập tức trạng thái học viên chuyển thành **`✓ Đã gọi xác thực` (`verified`)** và toàn bộ các bài học từ Bài 2 đến Bài 16 + Đề thi tổng kết được mở khóa hoàn toàn!
