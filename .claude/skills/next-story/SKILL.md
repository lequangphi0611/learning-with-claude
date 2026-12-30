---
name: next-story
description: Ra bài toán tiếp theo cho khóa đang học, dựa trên lộ trình, tiến độ và nghiệp vụ. Dùng khi người học muốn bài mới, làm tiếp, hoặc vừa xong một story.
argument-hint: "[slug] [yêu cầu thêm]"
---

# Story tiếp theo: $ARGUMENTS

1. **Chọn khóa.** Theo slug, hoặc khóa active duy nhất; nhiều khóa thì hỏi. Nếu `currentStory` chưa xong, hỏi người học muốn làm tiếp hay bỏ.
2. **Chọn khái niệm** từ `roadmap.md` và `progress.json`:
   - Có khái niệm `weak` và story gần nhất không phải ôn tập: ra story ôn khái niệm đó trong tình huống khác.
   - Còn lại: khái niệm `new` đầu tiên đã đủ tiền đề.
   - Hết khái niệm: đề xuất story tổng hợp hoặc đổi `status` sang `done`.
3. **Ra đề.** Gọi subagent `story-writer` với đường dẫn khóa, mã khái niệm, trình độ và những chỗ người học từng vướng.
4. **Kiểm đề.** Đọc lại và trả về làm lại nếu: giải được mà không cần khái niệm đích; phải học thêm khái niệm thứ hai; vấn đề không gây hậu quả cho actor nào; hoặc đề đã gợi sẵn cách làm.
5. **Dựng phần của Claude** cho story: UI, API, dữ liệu mẫu, kiểu, test nghiệm thu. Test chỉ kiểm hành vi nhìn từ ngoài. Tên test, tên file và comment không được lộ khái niệm.
6. **Kiểm chứng.** Chạy test: phần Claude phải pass, test nghiệm thu phải fail vì đúng lý do (chưa có lời giải, không phải lỗi cấu hình).
7. Cập nhật `currentStory` và đặt khái niệm thành `learning` (khái niệm đang ôn thì giữ `weak`), chạy validate, commit phần của Claude.
8. **Giao đề.** Đưa nội dung `story.md`, nói file nào thuộc phần người học và lệnh để chạy thử. Kết thúc bằng câu: "Bạn định giải thế nào, và vì sao?"

Khi người học nêu hướng giải: hỏi một câu vào điểm yếu nhất của hướng đó, rồi để họ code. Hướng sai vẫn cho làm, nếu cái sai sẽ lộ ra khi chạy; đó thường là lúc học được nhiều nhất.
