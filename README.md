# 🎣 Bến Nước – Multiplayer câu cá (tối đa 7 người)

 

## Chạy local

Yêu cầu Node.js 20 trở lên:

```bash

npm install

npm start

```

Mở http://localhost:3000

 

## Deploy Render

- Tạo Web Service từ repository GitHub.

- Build Command: `npm install`

- Start Command: `npm start`

- Node runtime, gói Free để thử nghiệm.

- Kiểm tra `/health`.

 

## Tính năng hiện tại

- Hồ online tối đa 7 người, đồng bộ vị trí, điểm, trạng thái và chat.

- 30 loài cá với điểm số và độ hiếm tăng dần; xác suất gặp cá hiếm thấp hơn.

- Đàn cá hoạt hình bơi liên tục dưới mặt hồ.

- Câu cá tăng nhẹ điểm thư giãn theo thời gian; câu thành công được cộng thêm.

- Bốn trạng thái tâm trạng: Thư giãn (75–100), Thở dài (50–74), Quạu (25–49), Tức giận (0–24).

- Bị đánh làm giảm điểm thư giãn; bị cướp cá giảm mạnh hơn.

- Thuốc lá là vật phẩm hư cấu trong game: tăng điểm thư giãn, tạo hiệu ứng khói bay.

- Chè xanh tăng sức mạnh kéo cá, giảm độ căng dây và giải choáng.

- Mồi đặc biệt tăng cơ hội cá hiếm; phao xịn ổn định dây; lưới vớt hỗ trợ thu cá; ô chắn đỡ một đòn.

- Tạt nước, ném dép, vung cần và cướp cá để tương tác trực tiếp.

- Sự kiện đàn cá, cá trùm và nhân đôi điểm.

 

## Điều khiển

- WASD / phím mũi tên: di chuyển.

- Thả cần, Kéo cá: câu và thu cá.

- Các nút vật phẩm: dùng vật phẩm tương ứng.

- Chat: trò chuyện với người cùng hồ.

 

## Lưu ý

Bản hiện tại lưu trạng thái phòng trong RAM; khi Render khởi động lại, trận đấu reset. Render Free có thể ngủ khi không có truy cập. Chưa có tài khoản, cơ sở dữ liệu hoặc lưu tiến trình lâu dài.
