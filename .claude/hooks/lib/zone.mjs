// Xác định một đường dẫn thuộc khóa nào và có nằm trong vùng của người học không.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export function findCourse(file) {
  let dir = path.dirname(file);
  for (;;) {
    const config = path.join(dir, 'course.json');
    if (existsSync(config)) return { dir, config };
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

export function loadCourse(config) {
  return JSON.parse(readFileSync(config, 'utf8'));
}

const toPosix = (p) => p.split(path.sep).join('/');

// Hỗ trợ `**`, `*`, `?` và thư mục trần ("app/src/agent" = cả thư mục).
function globToRegex(glob) {
  const g = glob.replace(/^\.\//, '').replace(/\/$/, '').replace(/\/\*\*$/, '');
  let re = '';
  for (let i = 0; i < g.length; i++) {
    if (g.startsWith('**/', i)) { re += '(?:.*/)?'; i += 2; }
    else if (g.startsWith('**', i)) { re += '.*'; i += 1; }
    else if (g[i] === '*') re += '[^/]*';
    else if (g[i] === '?') re += '[^/]';
    else re += g[i].replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}(?:/.*)?$`);
}

// Phần cố định của glob, trước ký tự đại diện đầu tiên.
function staticBase(glob) {
  const parts = glob.replace(/^\.\//, '').split('/');
  const i = parts.findIndex((p) => /[*?]/.test(p));
  return (i === -1 ? parts : parts.slice(0, i)).filter(Boolean).join('/');
}

export function inZone(rel, zone) {
  const include = zone.filter((z) => !z.startsWith('!'));
  const exclude = zone.filter((z) => z.startsWith('!')).map((z) => z.slice(1));
  return include.some((g) => globToRegex(g).test(rel)) && !exclude.some((g) => globToRegex(g).test(rel));
}

// Trả về { decision: 'deny' | 'ask', reason } hoặc null nếu không có gì phải chặn.
// recursive = true khi thao tác tác động cả cây thư mục (rm -r, mv, ...).
export function classify(absPath, { recursive = false } = {}) {
  const file = path.resolve(absPath);

  if (/\/\.claude\/(hooks\/|settings(\.local)?\.json$)/.test(toPosix(file))) {
    return { decision: 'ask', reason: 'File này là bộ phận bảo vệ của harness. Người học cần tự xác nhận việc thay đổi.' };
  }
  if (recursive && existsSync(path.join(file, 'course.json'))) {
    return { decision: 'ask', reason: `Thao tác này tác động cả khóa học "${path.basename(file)}", gồm code và tiến độ của người học.` };
  }

  const course = findCourse(file);
  if (!course) return null;
  const rel = toPosix(path.relative(course.dir, file));

  let cfg;
  try {
    cfg = loadCourse(course.config);
  } catch {
    // Không đọc được cấu hình thì không biết vùng nào của người học: chặn, trừ việc sửa chính file cấu hình.
    if (rel === 'course.json') return null;
    return { decision: 'deny', reason: `${course.config} không phải JSON hợp lệ. Sửa file đó trước.` };
  }

  if (cfg.status === 'setup') return null;
  if (rel === 'course.json') {
    return { decision: 'ask', reason: 'Khóa đang chạy. Đổi course.json có thể đổi vùng code của người học.' };
  }

  const zone = Array.isArray(cfg.learnerZone) ? cfg.learnerZone : [];
  const hit = inZone(rel, zone) ||
    (recursive && zone.some((g) => !g.startsWith('!') && (staticBase(g) + '/').startsWith(rel ? rel + '/' : '')));
  if (hit) {
    return {
      decision: 'deny',
      reason: `"${rel}" thuộc vùng người học tự code (learnerZone của khóa "${cfg.slug}"). ` +
        'Không tìm cách ghi khác. Hãy mô tả hành vi còn thiếu, đặt câu hỏi, hoặc dùng skill hint. ' +
        'Nếu cần khai báo kiểu hoặc hợp đồng, đặt ngoài learnerZone.',
    };
  }
  return null;
}
