---
name: give-up
description: Xem lời giải của story hiện tại. Chỉ người học tự gọi.
disable-model-invocation: true
---

# Xem lời giải

Người học đã chủ động gọi lệnh này, nên không khuyên can.

1. Đưa lời giải trong chat, dựa trên code họ đang có và chỉ sửa phần cần thiết. Hook vẫn chặn ghi file: họ tự gõ lại.
2. Giải thích quyết định quan trọng nhất và chỗ hướng của họ bị kẹt.
3. Ghi vào `progress.json`: khái niệm thành `weak`, `gaveUp: true`.
4. Sau khi họ gõ xong và test pass, vẫn làm bước giải thích lại trong `review-story`. Khái niệm này sẽ quay lại ở một story khác.
