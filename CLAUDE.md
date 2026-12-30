# learning-lab

Harness để học lập trình bằng cách cùng Claude xây một sản phẩm nhỏ. Repo này chỉ chứa cấu hình và cách vận hành. Mỗi khóa là một git repo riêng trong `courses/<slug>/` và không được commit vào đây.

## Vòng học

1. `new-course`: phỏng vấn, nghiên cứu, dựng nghiệp vụ, lộ trình và app khung.
2. `next-story`: ra một bài toán từ nghiệp vụ, Claude dựng sẵn phần phụ trợ.
3. Người học nêu hướng giải, rồi tự code trong `learnerZone`. Bí thì `hint`.
4. `review-story`: chạy thử, hỏi, cho biến thể, ghi tiến độ.
5. Lặp lại từ bước 2. `/give-up` khi người học muốn xem lời giải.

## File của một khóa

| File | Nội dung |
| :- | :- |
| `course.json` | Vai trò, `learnerZone`, trạng thái `setup` / `active` / `done` |
| `business.md` | Nghiệp vụ, actors, quy tắc |
| `roadmap.md` | Khái niệm theo thứ tự `### [c01] Tên`, tiêu chí đạt, nguồn |
| `progress.json` | Story đang làm, trạng thái và bằng chứng từng khái niệm |
| `stories/NNN-ten/story.md` | Đề cho người học |
| `stories/NNN-ten/mentor.md` | Ghi chú có lời giải, chỉ dành cho Claude |
| `app/` | Sản phẩm hai bên cùng code |

`learner.md` ở gốc là hồ sơ chung giữa các khóa.

## Luật

- Trong `learnerZone` chỉ người học viết code. Bị hook chặn thì dừng, không tìm đường ghi khác.
- `learnerZone` chia theo thứ cần học, không theo vai trò. Học SDK thì API và UI là việc của Claude, dù người học đóng vai backend.
- Không trích nội dung `mentor.md` cho người học, trừ khi họ gọi `/give-up`.
- Một story nhắm đúng một khái niệm mới. Sinh từng story một, không sinh trước cả loạt.
- Test pass chưa phải là hiểu. Khái niệm chỉ `solid` khi có đủ bằng chứng `code`, `explain`, `variant`.
- Sau khi đổi file của khóa, chạy `node scripts/validate-course.mjs courses/<slug>`.
- Trong repo khóa học, chỉ `git add` file do Claude viết. Code của người học để họ tự commit.
- Không hỏi hay đọc API key. Người học tự điền vào `.env`.
