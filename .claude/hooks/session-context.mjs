// SessionStart: nạp danh sách khóa, story đang làm và hồ sơ người học.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
const out = [];

const coursesDir = path.join(root, 'courses');
const slugs = existsSync(coursesDir)
  ? readdirSync(coursesDir).filter((d) => existsSync(path.join(coursesDir, d, 'course.json')))
  : [];

if (!slugs.length) {
  out.push('Chưa có khóa học nào. Khi người học nói muốn học gì, dùng skill new-course.');
} else {
  out.push('Các khóa hiện có:');
  for (const slug of slugs) {
    const dir = path.join(coursesDir, slug);
    try {
      const c = readJson(path.join(dir, 'course.json'));
      const p = existsSync(path.join(dir, 'progress.json')) ? readJson(path.join(dir, 'progress.json')) : {};
      const items = Object.entries(p.concepts ?? {});
      const ids = (s) => items.filter(([, v]) => v.status === s).map(([k]) => k).join(', ') || 'không';
      out.push(
        `- ${slug} [${c.status}] ${c.title}. Người học: ${c.learnerRole}. ` +
        `Story đang làm: ${p.currentStory ?? 'chưa có'}. Vững: ${ids('solid')}. Còn yếu: ${ids('weak')}. ` +
        `Vùng Claude không được sửa: ${(c.learnerZone ?? []).join(', ')}`,
      );
    } catch (err) {
      out.push(`- ${slug}: không đọc được cấu hình (${err.message})`);
    }
  }
  out.push('Nếu có nhiều khóa active mà người học chưa nói khóa nào, hỏi lại trước khi làm.');
}

const learner = path.join(root, 'learner.md');
if (existsSync(learner)) out.push('', 'Hồ sơ người học (learner.md):', readFileSync(learner, 'utf8').slice(0, 6000));

console.log(out.join('\n'));
