# 🚀 Deploy pixelsWIKI lên Render

## 📋 Environment Variables Cần Thiết

| Variable | Type | Value | Ghi chú |
|----------|------|-------|--------|
| `DATABASE_URL` | Secret | `postgresql://user:password@host:port/database` | PostgreSQL connection string |
| `SESSION_SECRET` | Secret | Chuỗi random 32+ ký tự | Bảo mật session người dùng |
| `ADMIN_EMAILS` | Variable | Email cách nhau bằng dấu phẩy | Quyền truy cập admin dashboard |
| `NODE_ENV` | Variable | `production` | Tự động set bởi Render |

---

## 🔑 Chi Tiết Từng Biến

### 1. DATABASE_URL (Bắt buộc)
```
postgresql://pixelwiki_user:your_secure_password@db.render.com:5432/pixelwiki_db
```

**Cách lấy:**
1. Vào  
2. Tạo PostgreSQL Database mới (free tier 0.5GB)
3. Copy "Internal Database URL" hoặc "External Database URL"
4. Paste vào Render Web Service Environment Variables

---

### 2. SESSION_SECRET (Bắt buộc)
```
a7f3k9m2x5n8b1c4d6e9h2j5k8l1m4p7q0r3s6t9u2v5w8x1y4z7a0b3c6d9
```

**Cách tạo:**
- Dùng online generator: https://generate-random.org/
- Hoặc dùng terminal: `openssl rand -hex 32`
- Tối thiểu 32 ký tự, càng random càng tốt

---

### 3. ADMIN_EMAILS (Tùy chọn)
```
pixeljstudio@gmail.com,longid98s@gmail.com
```

**Cách sử dụng:**
- Email được liệt kê sẽ có quyền truy cập `/admin` dashboard
- Cách nhau bằng dấu phẩy (không có khoảng trắng)
- Có thể thêm nhiều admin

---

## 🎯 Hướng Dẫn Deploy Từng Bước

### Bước 1: Chuẩn Bị GitHub Repository
1. Push tất cả code lên GitHub
2. Đảm bảo có file `package.json`, `server/` và `client/` trong repo

### Bước 2: Tạo PostgreSQL Database trên Render (CHI TIẾT)

#### 2.1 Vào Render Dashboard
1. Truy cập https://dashboard.render.com
2. Nếu chưa đăng nhập → Đăng nhập với GitHub

#### 2.2 Tạo PostgreSQL Database Mới
1. Click **"New +"** button (ở góc trên)
2. Chọn **"PostgreSQL"**

#### 2.3 Điền Thông Tin Database
Sẽ xuất hiện form, điền như sau:

```
Name: pixelswiki-db
(Đây chỉ là tên hiển thị trên Render)

Database: pixelwiki_db
(Tên database thực tế)

User: pixelwiki_user
(Tên user kết nối)

Password: [Để trống, Render tự tạo]
(Render sẽ tạo auto, sau này bạn sẽ nhìn thấy)

Region: Singapore
(Chọn Singapore hoặc Tokyo - gần Việt Nam)

Pricing Plan: Free
(Chọn Free - miễn phí 0.5GB)
```

#### 2.4 Click "Create Database"
- Chờ ~1-2 phút để Render setup database
- Bạn sẽ thấy trang dashboard database mới

#### 2.5 Lấy DATABASE_URL (Quan trọng!)
Khi database ready, nhìn vào trang dashboard:

**Tìm phần "Connections"** → Sẽ thấy:
```
Internal Database URL: postgresql://pixelwiki_user:xxxxxxx@dpg-xxxxx.internal/pixelwiki_db
External Database URL: postgresql://pixelwiki_user:xxxxxxx@dpg-xxxxx.render.com:5432/pixelwiki_db
```

**⚠️ QUAN TRỌNG:** 
- Dùng **"External Database URL"** (cái có `.render.com`)
- Copy toàn bộ chuỗi (từ `postgresql://` đến `/pixelwiki_db`)
- **Giữ kín** - đây là password database của bạn!

### Bước 3: Tạo Web Service trên Render
1. Click **"New +"** → **"Web Service"**
2. Chọn GitHub repository `pixelsWIKI`
3. Điền cấu hình:
   - **Name:** `pixelswiki`
   - **Environment:** Node
   - **Build Command:** `npm install --include=dev && node build.mjs`
   - **Start Command:** `npm start`
   - **Plan:** Free

**⚠️ QUAN TRỌNG - Build Command:**
```
npm install --include=dev && node build.mjs
```

**Giải thích:**
- Repository đã có file `build.mjs` để xử lý build process
- Build script này:
  1. Chạy `vite build` để build frontend
  2. Chạy `esbuild` để bundle backend server
  3. Tự động resolve paths chính xác
- Điều này tránh các lỗi path resolution trên Render

### Bước 4: Thêm Environment Variables

#### 4.1 Mở Environment Tab
1. Trong Render Web Service dashboard
2. Click tab **"Environment"** (ở dòng menu trên)

#### 4.2 Thêm DATABASE_URL
1. Click **"Add Environment Variable"**
2. Điền:
   - **Key:** `DATABASE_URL`
   - **Value:** Paste chuỗi từ bước 2.5 (cái `postgresql://...`)
   - **Mark as secret:** ✅ Tick vào (quan trọng!)
3. Click Save

**Ví dụ VALUE:**
```
postgresql://pixelwiki_user:aBc123DeF456gHi789@dpg-cmk2s2uij48c738.render.com:5432/pixelwiki_db
```
(Mỗi database sẽ khác - lấy từ Render database page của bạn)

#### 4.3 Thêm SESSION_SECRET
1. Click **"Add Environment Variable"** lần nữa
2. Điền:
   - **Key:** `SESSION_SECRET`
   - **Value:** Paste một chuỗi random (copy từ dưới)
   - **Mark as secret:** ✅ Tick vào
3. Click Save

**Sử dụng value này:**
```
a7f3k9m2x5n8b1c4d6e9h2j5k8l1m4p7q0r3s6t9u2v5w8x1y4z7a0b3c6d9e2f5g8h1
```
(Hoặc tạo random của riêng bạn)

#### 4.4 Thêm ADMIN_EMAILS
1. Click **"Add Environment Variable"** lần nữa
2. Điền:
   - **Key:** `ADMIN_EMAILS`
   - **Value:** `pixeljstudio@gmail.com,longid98s@gmail.com`
   - **Mark as secret:** ❌ KHÔNG tick (regular variable)
3. Click Save

#### 4.5 Thêm NODE_ENV (tùy chọn)
1. Click **"Add Environment Variable"**
2. Điền:
   - **Key:** `NODE_ENV`
   - **Value:** `production`
   - **Mark as secret:** ❌ KHÔNG tick
3. Click Save

**Kết quả cuối cùng sẽ nhìn như vậy:**
```
DATABASE_URL = postgresql://pixelwiki_user:aBc...@dpg-xxx.render.com:5432/pixelwiki_db [SECRET]
SESSION_SECRET = a7f3k9m2x5n8b1c4d6e9h2j5k8l1m4p7q0r3s6t9u2v5w8x1y4z7a0b3c6 [SECRET]
ADMIN_EMAILS = pixeljstudio@gmail.com,longid98s@gmail.com [REGULAR]
NODE_ENV = production [REGULAR]
```

### Bước 5: Deploy
1. Click **"Deploy"** button
2. Chờ build process hoàn thành (~3-5 phút)
3. Khi thấy ✅ "Live", ứng dụng đã sẵn sàng
4. Truy cập tại: `https://pixelswiki.onrender.com`

---

## ✅ Kiểm Tra Sau Deploy

### Các URL quan trọng:
- **Web app:** `https://pixelswiki.onrender.com`
- **Admin Dashboard:** `https://pixelswiki.onrender.com/admin`
- **API Health:** `https://pixelswiki.onrender.com/api/health` (nếu có)

### Troubleshooting:
1. **Error "DATABASE_URL not set"**
   - Kiểm tra Environment Variables có đầy đủ không
   - Restart Web Service (Deploy lại)

2. **Build failed**
   - Kiểm tra `npm run build` chạy locally OK không
   - Check Build logs trong Render dashboard

3. **App crashes sau deploy**
   - Kiểm tra logs: Render dashboard → Logs tab
   - Đảm bảo DATABASE_URL connection string chính xác

---

## 🔄 Update/Redeploy

Mỗi khi push code mới lên GitHub:
1. Render sẽ tự động detect thay đổi
2. Tự động rebuild và deploy
3. Hoặc click **"Manual Deploy"** → **"Deploy latest commit"**

---

## 💰 Chi Phí (Free Tier)
- **PostgreSQL Database:** Free (0.5GB, ngừng sau 90 ngày không dùng)
- **Web Service:** Free (ngừng sau 15 phút không request)
- **Total:** $0/tháng khi dùng free tier

---

## 📞 Support & Docs
- Render Docs: https://render.com/docs
- PostgreSQL Docs: https://www.postgresql.org/docs/
- Express.js: https://expressjs.com/

---

## 🛡️ Bảo Mật Được Kích Hoạt

Hệ thống đã bao gồm:
- **Phát hiện spam tài khoản**: Cùng IP tạo 3+ tài khoản trong 1 giờ → Cảnh báo + Ban
- **Theo dõi IP hoạt động**: Mỗi signup/login được ghi nhật ký với IP
- **Cấm tự động**: Người dùng spam sẽ bị ban vĩnh viễn sau cảnh báo thứ 2

**Mỗi user spam sẽ nhận:**
1. ⚠️ **Cảnh báo đầu tiên** (HTTP 429): "Too many account creation attempts from your IP"
2. 🚫 **Ban vĩnh viễn** (HTTP 403): Tài khoản bị khóa

---

## 🎉 Bạn Đã Hoàn Thành!
Sau khi hoàn thành các bước trên, pixelsWIKI sẽ live trên internet và có thể truy cập từ bất kỳ đâu! 🚀

**Tất cả các tính năng:**
✅ Wiki entries với hình ảnh + mô tả
✅ Xác minh & badge hệ thống
✅ Bình luận & thích
✅ Báo cáo nội dung
✅ Quản lý admin & user ban
✅ Ghi nhập đặc biệt
✅ **🛡️ Phát hiện spam IP & auto-ban**
✅ Mobile-responsive UI
