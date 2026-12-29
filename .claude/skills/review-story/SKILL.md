---
name: review-story
description: Review bài làm của người học cho story hiện tại, kiểm tra mức hiểu và ghi tiến độ. Dùng khi người học nói đã làm xong, nhờ xem code, hoặc muốn nộp bài.
argument-hint: "[slug]"
---

# Review: $ARGUMENTS

1. **Chạy thử.** Chạy test nghiệm thu và app. Fail thì mô tả hành vi sai bằng tình huống cụ thể rồi trả lại, chưa sang bước sau.
2. **Đọc code.** Gọi subagent `solution-reviewer`. Tự kiểm lại từng phát hiện trước khi nói với người học. Chọn tối đa 3 điểm đáng nhất, nói dạng "khi X xảy ra thì sao?", không đưa code sửa.
3. **Giải thích lại.** Hỏi một câu buộc nêu nguyên nhân: vì sao cách này đúng, bỏ dòng này thì hỏng gì, khi nào không nên dùng. Câu trả lời chỉ kể lại code làm gì là chưa đạt, hỏi sâu thêm một lần.
4. **Biến thể.** Lấy biến thể trong `mentor.md`. Người học sửa code, hoặc chỉ cần nêu cách làm nếu thay đổi nhỏ.
5. **Gọi tên.** Giờ mới nói rõ khái niệm, nối với tình huống vừa làm, kèm link docs chính thức. Nếu lời giải của người học khác cách phổ biến, so sánh đánh đổi công bằng.
6. **Ghi `progress.json`** cho khái niệm:
   - `evidence.code`, `evidence.explain`, `evidence.variant`: mỗi mục một câu cụ thể về điều đã thấy, chỉ ghi khi thật sự đạt.
   - `solid` khi đủ cả ba và không dùng gợi ý nấc 3 hay `/give-up` trong story này; ngược lại `weak`.
   - Đặt `hintLevel` về 0, `gaveUp` về false và `currentStory` về null khi story kết thúc.
7. Cập nhật `learner.md` nếu thấy điều đúng cho cả các khóa khác (điểm mạnh, lỗi lặp lại). Tối đa một dòng.
8. Chạy validate. Nhắc người học commit code của mình.

Kết bằng: khái niệm nào vững, khái niệm nào còn yếu và vì sao. Không cho điểm số.
