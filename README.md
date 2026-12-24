# Đồ Chơi Nổi Loạn

Game vượt hầm ngục đồ chơi, chơi bằng cả người trước camera. HTML, JavaScript và three.js, không có bước build.

## Chạy trên máy

Cần Node 24.

```bash
npm install
npm start          # http://localhost:5180
npm test
node serve.mjs --phone   # https trong Wi-Fi nhà, để mở camera trên điện thoại
```

Tiến trình lưu ở `data/dochoi.sqlite`.

## Deploy lên Vercel

1. Vercel, **Add New > Project**, chọn repo này, bấm **Deploy**. Cấu hình đã có trong `vercel.json`.
2. Trong project, tab **Storage**, thêm **Turso** và nối vào project. Cần hai biến `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN`.
3. **Redeploy**. Bảng dữ liệu tự tạo ở lần gọi đầu tiên.

Chưa có Turso thì game vẫn chơi được, chỉ không lưu tiến trình.

## Thư mục

- `js/`, `sfx/`, `models/`: game
- `api/`: lưu tiến trình, dùng chung cho máy nhà và Vercel
- `art/`: script Blender dựng boss
- `clip/`: công cụ dựng clip giới thiệu
