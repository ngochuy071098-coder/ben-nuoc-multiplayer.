# 🎣 Bến Nước - Multiplayer câu cá (tối đa 7 người)
 
Game web câu cá vui nhộn, nhiều người chơi cùng một hồ theo thời gian thực. Backend Node.js + Socket.IO; frontend HTML/CSS/Canvas.
 
## Tính năng bản 1
- Một hồ online, tối đa 7 người chơi.
- Thấy vị trí, tên, điểm và trạng thái của những người chơi khác.
- Di chuyển quanh bờ hồ bằng WASD / phím mũi tên.
- Thả cần, chờ cá cắn, kéo cá; cá rô, chép, trắm, lóc, trê và cá trùm.
- Vật phẩm: chè xanh, thuốc lá (buff bình tĩnh); tạt nước, ném dép, vung cần (làm đối thủ choáng); quăng phao cướp cá.
- Sự kiện ngẫu nhiên: cá dữ, cá trùm, nhân đôi điểm.
- Chat trực tiếp và bảng xếp hạng.
 
> Đây là bản nền để anh em chơi thử. Vật lý dây câu, xuồng, bản đồ mở rộng, âm thanh và lưu tài khoản sẽ được phát triển ở các phiên bản sau.
 
## Chạy trên máy tính
Cần Node.js 20 trở lên.
 
```bash
npm install
npm start
```
 
Mở http://localhost:3000
 
## Đưa lên GitHub
1. Tạo repository mới, ví dụ `ben-nuoc-multiplayer`.
2. Giải nén bộ mã nguồn này.
3. Đưa toàn bộ file bên trong thư mục vào repository.
4. Commit và push lên GitHub.
 
## Deploy lên Render
1. Đăng nhập Render, chọn **New + → Web Service**.
2. Kết nối repository GitHub vừa tạo.
3. Runtime: Node; Build Command: `npm install`; Start Command: `npm start`.
4. Chọn gói Free để thử nghiệm, sau đó nhấn **Create Web Service**.
5. Chờ deploy thành công, mở URL Render. Đường dẫn `/health` phải trả về JSON có `ok: true`.
 
Có thể dùng `render.yaml` để Render tự nhận cấu hình.
 
## Ghép vào website Render Static Site hiện tại
Nếu muốn mở game từ website `van-dao-dai-son`:
1. Deploy backend này thành một Web Service riêng, ví dụ `https://ben-nuoc-game.onrender.com`.
2. Đưa thư mục `public` vào website static hiện tại hoặc copy `index.html`, `style.css`, `game.js` sang một thư mục con, ví dụ `/cau-ca/`.
3. Trong `game.js`, thay dòng `const socket = io();` bằng:
   ```js
   const socket = io("https://ben-nuoc-game.onrender.com");
   ```
   Thay bằng URL Web Service thực tế của bạn.
4. Trong `index.html`, giữ dòng tải thư viện:
   ```html
   <script src="https://cdn.socket.io/4.8.1/socket.io.min.js"></script>
   ```
   và bỏ dòng `<script src="/socket.io/socket.io.js"></script>` khi frontend nằm ở Static Site.
5. Đảm bảo `server.js` giữ CORS cho Socket.IO. Nếu sau này muốn giới hạn bảo mật, đổi `origin: "*"` thành domain website của bạn.
 
**Lưu ý:** Render Free có thể đưa Web Service vào trạng thái ngủ khi không có truy cập; lượt vào đầu tiên có thể phải chờ máy chủ thức dậy. Trạng thái ván chơi trong bản này lưu trong RAM, vì vậy khi máy chủ khởi động lại, phòng chơi và điểm sẽ reset. Người chơi phải vào cùng URL game để gặp nhau.
 
## Điều khiển
- WASD / phím mũi tên: di chuyển.
- Nút Thả cần: thả dây.
- Nút Kéo cá: kéo khi có cá cắn.
- Chè xanh / thuốc lá: buff.
- Tạt nước / ném dép / vung cần: làm người gần nhất choáng.
- Cướp cá: thử giành con cá đối thủ đang kéo.
