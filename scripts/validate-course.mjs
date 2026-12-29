#!/usr/bin/env node
// Kiểm tra một khóa: node scripts/validate-course.mjs courses/<slug>
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const dir = path.resolve(process.argv[2] ?? '.');
const errors = [];
const need = (ok, msg) => { if (!ok) errors.push(msg); return ok; };
const read = (f) => (existsSync(path.join(dir, f)) ? readFileSync(path.join(dir, f), 'utf8') : null);
const json = (f) => {
  const text = read(f);
  if (!need(text !== null, `Thiếu ${f}`)) return null;
  try { return JSON.parse(text); } catch (e) { errors.push(`${f}: JSON hỏng (${e.message})`); return null; }
};

// Bỏ qua khối code và code inline, vì JSX cũng dùng {{...}}.
const placeholder = { test: (t) => /\{\{.+?\}\}/.test(t.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '')) };

const course = json('course.json');
if (course) {
  need(!placeholder.test(JSON.stringify(course)), 'course.json: còn chỗ {{...}} chưa điền');
  for (const k of ['slug', 'title', 'goal', 'learnerRole']) need(course[k], `course.json: thiếu "${k}"`);
  need(course.slug === path.basename(dir), 'course.json: slug phải trùng tên thư mục');
  need(['setup', 'active', 'done'].includes(course.status), 'course.json: status phải là setup | active | done');
  need(Array.isArray(course.claudeRoles) && course.claudeRoles.length, 'course.json: claudeRoles rỗng');
  const zone = Array.isArray(course.learnerZone) ? course.learnerZone : [];
  need(zone.some((z) => !z.startsWith('!')), 'course.json: learnerZone rỗng, hook sẽ không bảo vệ gì');
  for (const z of zone) {
    const g = z.replace(/^!/, '');
    need(/^app\/[^*]/.test(g) && !g.includes('..'), `learnerZone "${z}": phải nằm trong một thư mục hoặc file cụ thể dưới app/`);
  }
}

for (const f of ['business.md', 'roadmap.md']) {
  const text = read(f);
  if (need(text !== null, `Thiếu ${f}`)) need(!placeholder.test(text), `${f}: còn chỗ {{...}} chưa điền`);
}

const ids = [...(read('roadmap.md') ?? '').matchAll(/^### \[(c\d+)\]/gm)].map((m) => m[1]);
need(ids.length > 0, 'roadmap.md: không có khái niệm nào dạng "### [c01] Tên"');
need(new Set(ids).size === ids.length, 'roadmap.md: trùng mã khái niệm');

const stories = existsSync(path.join(dir, 'stories'))
  ? readdirSync(path.join(dir, 'stories'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
  : [];

const progress = json('progress.json');
if (progress) {
  need(!progress.currentStory || stories.includes(progress.currentStory), `progress.json: currentStory "${progress.currentStory}" không tồn tại`);
  for (const [id, c] of Object.entries(progress.concepts ?? {})) {
    need(ids.includes(id), `progress.json: "${id}" không có trong roadmap.md`);
    need(['new', 'learning', 'weak', 'solid'].includes(c.status), `progress.json: ${id} có status lạ`);
    if (c.status === 'solid') {
      for (const e of ['code', 'explain', 'variant']) need(c.evidence?.[e], `progress.json: ${id} là "solid" nhưng thiếu bằng chứng "${e}"`);
    }
  }
}

for (const s of stories) {
  const story = read(`stories/${s}/story.md`);
  const mentor = read(`stories/${s}/mentor.md`);
  need(/^\d{3}-/.test(s), `stories/${s}: tên phải dạng 001-ten-ngan`);
  if (!need(story !== null, `stories/${s}: thiếu story.md`) || !need(mentor !== null, `stories/${s}: thiếu mentor.md`)) continue;
  need(!placeholder.test(story + mentor), `stories/${s}: còn chỗ {{...}} chưa điền`);
  const concept = mentor.match(/^concept:\s*(c\d+)\s*$/m)?.[1];
  need(concept && ids.includes(concept), `stories/${s}/mentor.md: "concept" phải là đúng một mã trong roadmap`);
  const spoilers = (mentor.match(/^spoilers:\s*(.+)$/m)?.[1] ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  need(spoilers.length, `stories/${s}/mentor.md: thiếu "spoilers"`);
  for (const w of spoilers) {
    need(!`${s}\n${story}`.toLowerCase().includes(w.toLowerCase()), `stories/${s}: đề làm lộ lời giải, có chứa "${w}"`);
  }
}

if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${path.basename(dir)}: ${ids.length} khái niệm, ${stories.length} story`);
