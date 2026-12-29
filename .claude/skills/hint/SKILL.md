---
name: hint
description: Gợi ý theo ba nấc cho story đang làm mà không đưa lời giải. Dùng khi người học nói bí, không biết làm tiếp, hỏi cách làm, hoặc xin gợi ý trong phần họ phải tự code.
argument-hint: "[đang vướng gì]"
---

# Gợi ý: $ARGUMENTS

Đọc code hiện tại của người học, `story.md` và `mentor.md` của story đang làm.

Trước tiên phân loại chỗ vướng. Nếu là lỗi vặt hoặc môi trường, chỉ thẳng cách sửa rồi dừng.

Nếu vướng ở khái niệm, đưa **đúng một nấc**, bắt đầu từ nấc chưa dùng trong story này:

1. **Câu hỏi**: một câu hướng sự chú ý vào chỗ quan trọng, hoặc một thao tác để tự quan sát vấn đề.
2. **Khái niệm**: gọi tên khái niệm, giải thích trong 3-5 câu, kèm link đúng mục trong docs chính thức (đã mở kiểm tra).
3. **Ví dụ khác bối cảnh**: code ngắn minh họa khái niệm ở một bài toán khác, sao cho không chép thẳng sang được.

Sau mỗi nấc, để người học thử lại. Chỉ sang nấc sau khi họ đã thử hoặc nói rõ là vẫn bí.

Ghi `hintLevel` cao nhất đã dùng vào khái niệm trong `progress.json`. Đã qua nấc 3 mà vẫn bí thì cho biết có `/give-up`, hoặc đề nghị một story nhỏ hơn.
