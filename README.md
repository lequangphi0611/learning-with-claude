# learning-lab

Học lập trình bằng cách cùng Claude xây một sản phẩm nhỏ. Claude ra bài toán từ nghiệp vụ và làm phần phụ trợ; bạn tự code phần muốn học.

Cần Claude Code và Node.js 18 trở lên. Không phải cài thêm gói nào.

## Bắt đầu

```bash
git clone https://github.com/lequangphi0611/learning-with-claude.git
cd learning-with-claude
claude          # luôn mở ở thư mục này, không mở trong courses/<slug>
```

Mở trong `courses/<slug>` thì hook bảo vệ không được nạp, vì đó là git repo khác.

| Lệnh | Khi nào |
| :- | :- |
| `/new-course React` | Muốn học thứ mới. Claude phỏng vấn, đo trình độ, rồi dựng khóa |
| `/next-story` | Lấy bài toán tiếp theo |
| `/hint` | Bí. Có 3 nấc: câu hỏi, khái niệm, ví dụ khác bối cảnh |
| `/review-story` | Làm xong |
| `/give-up` | Muốn xem lời giải. Khái niệm bị ghi "còn yếu" và sẽ quay lại |

Trừ `/give-up`, bạn nói bình thường cũng được: "tôi muốn học React", "tôi bí rồi".

Học nhiều khóa song song được: vùng bảo vệ xác định theo file đang sửa, không theo "khóa hiện tại".

## Cái gì được ép, cái gì chỉ là chỉ dẫn

| Luật | Bằng gì |
| :- | :- |
| Claude không ghi file trong `learnerZone` | Hook chặn, kể cả subagent |
| Claude không ghi qua Bash (`>`, `tee`, `sed -i`, `cp`, script nhúng...) | Hook, dạng heuristic: bắt cách thông thường, không phải sandbox |
| `git reset --hard`, `stash`, `clean` trong khóa | Hook bắt hỏi bạn |
| Sửa `course.json` của khóa đang chạy, hoặc sửa hook | Hook bắt hỏi bạn |
| Đề không chứa từ lộ lời giải | `scripts/validate-course.mjs` |
| "Vững" phải đủ 3 bằng chứng | `scripts/validate-course.mjs` |
| Không đưa lời giải trong chat, gợi ý đúng nấc | Chỉ là chỉ dẫn. Thấy Claude vi phạm thì nhắc |

`stories/*/mentor.md` có lời giải. Đừng mở nếu không muốn mất hay.

## Chỉnh harness

- Giọng và cách kèm: `.claude/output-styles/mentor.md`
- Quy trình: `.claude/skills/*/SKILL.md`
- Cách ra đề: `.claude/agents/story-writer.md`
- Vùng bạn tự code: `learnerZone` trong `courses/<slug>/course.json`. Dùng `!` ở đầu để loại trừ.

Đổi hook thì chạy `node --test tests/*.test.mjs`.
