---
name: new-course
description: Dựng một khóa học mới - phỏng vấn người học, nghiên cứu lộ trình, thiết kế nghiệp vụ và tạo repo nhỏ trong courses/. Dùng khi người học nói muốn học một công nghệ hoặc kỹ năng lập trình chưa có khóa.
argument-hint: "[muốn học gì]"
---

# Dựng khóa: $ARGUMENTS

Không tạo file nào trước khi người học duyệt ở bước 4.

## 1. Phỏng vấn

Đọc `learner.md` nếu có, không hỏi lại điều đã biết. Dùng AskUserQuestion, tối đa 4 câu mỗi lượt, hỏi tiếp dựa trên câu trả lời. Cần biết:

- **Đích**: học xong muốn tự làm được việc gì. "Biết React" chưa đủ; "tự dựng được form nhiều bước có lưu nháp" thì đủ.
- **Ranh giới**: phần nào tự code, phần nào giao Claude. Đây là đầu vào của `learnerZone`.
- **Vai trò** của người học và các vai Claude đóng (đồng đội BE/FE, PO, khách hàng...). Người học không chọn thì tự đề xuất.
- **Nghiệp vụ**: lĩnh vực họ thích hoặc quen, hay để Claude đề xuất.
- **Nền và ràng buộc**: stack, môi trường, thời gian mỗi buổi. Nếu công nghệ cần API trả phí, nói rõ trước là sẽ tốn tiền.

Nếu tên công nghệ có thể hiểu nhiều nghĩa (ví dụ "Claude SDK"), làm rõ trước mọi câu khác.

## 2. Đo trình độ

Không dựa vào tự đánh giá. Hỏi 3-5 câu ngắn, từng câu một, dạng đọc đoạn code và đoán hành vi, hoặc chọn cách xử lý một tình huống. Đúng thì tăng độ khó, sai hai câu liên tiếp thì dừng. Không giảng giải lúc này. Kết luận: đã vững gì, hổng gì, bắt đầu từ đâu.

## 3. Nghiên cứu

Gọi song song hai subagent `course-researcher`, đưa đủ kết quả phỏng vấn và trình độ:

- Nhiệm vụ A, kiến thức: 6-12 khái niệm theo thứ tự phụ thuộc, tiêu chí đạt, lỗi hay gặp, nguồn chính thức.
- Nhiệm vụ B, nghiệp vụ: 2-3 lĩnh vực mà các khái niệm đó xuất hiện tự nhiên.

Tự ghép kết quả: với mỗi khái niệm, viết được một câu "nghiệp vụ này sẽ gặp vấn đề gì khiến phải cần nó". Khái niệm nào phải gượng ép thì đổi nghiệp vụ hoặc bỏ khái niệm.

## 4. Người học duyệt

Trình bày gọn trong chat: nghiệp vụ và actors, ai làm gì, `learnerZone`, danh sách khái niệm. Nêu rõ điểm bạn thấy rủi ro. Chờ đồng ý. Lưu ý: danh sách khái niệm được xem công khai, chỉ mối liên hệ story nào ứng với khái niệm nào là giữ kín.

## 5. Dựng

1. Tạo `courses/<slug>/` từ `templates/course/` (đổi `gitignore` thành `.gitignore`), điền hết chỗ `{{...}}`. Giữ `status: "setup"`.
2. Trong `app/`, dựng khung chạy được với phạm vi nhỏ nhất: phần Claude phụ trách chạy thật, chỗ gọi vào phần người học báo rõ "chưa làm". Kiểu và hợp đồng đặt ngoài `learnerZone`. Để `learnerZone` trống, không để lại code mẫu có lời giải.
3. Tra docs chính thức cho phiên bản thư viện đang cài. Không viết API theo trí nhớ.
4. Chạy app và test khung. Viết `app/README.md` ngắn: cách cài, chạy, test.
5. Tạo hoặc cập nhật `learner.md` từ `templates/learner.md`.
6. Đổi `status` thành `active`, chạy `node scripts/validate-course.mjs courses/<slug>`, sửa đến khi pass.
7. `git init` trong `courses/<slug>/` và commit khung.

Xong thì báo cách chạy app và đề nghị bắt đầu story đầu tiên.
