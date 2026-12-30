import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = mkdtempSync(path.join(os.tmpdir(), 'lab-'));
after(() => rmSync(root, { recursive: true, force: true }));

const write = (rel, data) => {
  const f = path.join(root, rel);
  mkdirSync(path.dirname(f), { recursive: true });
  writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data));
};
const course = (slug, extra = {}) => ({
  slug, title: slug, goal: 'g', status: 'active', learnerRole: 'dev', claudeRoles: ['be'],
  learnerZone: ['app/src/agent/**', '!app/src/agent/fixtures/**'], ...extra,
});
write('courses/sdk/course.json', course('sdk'));
write('courses/react/course.json', course('react', { learnerZone: ['app/web'] }));
write('courses/draft/course.json', course('draft', { status: 'setup' }));
write('courses/broken/course.json', '{oops');

const run = (script, { input, args = [], env = {} } = {}) =>
  spawnSync('node', [path.join(repo, script), ...args], { input, encoding: 'utf8', env: { ...process.env, ...env } });
const hook = (tool_name, tool_input, cwd = root) => {
  const r = run('.claude/hooks/guard-learner-zone.mjs', { input: JSON.stringify({ tool_name, tool_input, cwd }) });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput.permissionDecision : 'pass';
};
const edit = (f) => hook('Edit', { file_path: path.join(root, f) });
const bash = (command, cwd) => hook('Bash', { command }, cwd && path.join(root, cwd));

test('Edit/Write theo vùng của từng khóa', () => {
  assert.equal(edit('courses/sdk/app/src/agent/loop.ts'), 'deny');
  assert.equal(edit('courses/sdk/app/src/agent/a/b.ts'), 'deny');
  assert.equal(edit('courses/sdk/app/src/agent/fixtures/x.json'), 'pass');
  assert.equal(edit('courses/sdk/app/src/agentic.ts'), 'pass');
  assert.equal(edit('courses/sdk/app/src/api.ts'), 'pass');
  assert.equal(edit('courses/react/app/web/App.tsx'), 'deny');
  assert.equal(edit('courses/react/app/src/agent/loop.ts'), 'pass');
  assert.equal(edit('courses/draft/app/src/agent/loop.ts'), 'pass');
  assert.equal(edit('README.md'), 'pass');
  assert.equal(hook('NotebookEdit', { notebook_path: path.join(root, 'courses/react/app/web/n.ipynb') }), 'deny');
  assert.equal(hook('Write', { file_path: 'app/web/App.tsx' }, path.join(root, 'courses/react')), 'deny');
});

test('file cấu hình và khóa hỏng', () => {
  assert.equal(edit('courses/sdk/course.json'), 'ask');
  assert.equal(edit('courses/draft/course.json'), 'pass');
  assert.equal(edit('courses/broken/course.json'), 'pass');
  assert.equal(edit('courses/broken/app/x.ts'), 'deny');
  assert.equal(edit('.claude/hooks/guard-learner-zone.mjs'), 'ask');
  assert.equal(edit('.claude/skills/hint/SKILL.md'), 'pass');
});

const z = 'courses/sdk/app/src/agent';
const denied = [
  `echo "x" > ${z}/a.ts`,
  `echo x >> "${z}/a.ts"`,
  `cat > ${z}/a.ts <<'EOF'\nconst a = "it's";\nEOF`,
  `cat <<EOF > ${z}/a.ts\nhi\nEOF`,
  `echo hi | tee ${z}/a.ts`,
  `sed -i 's/a/b/' ${z}/a.ts`,
  `cp /tmp/a.ts ${z}/`,
  `mv ${z}/a.ts /tmp/`,
  `rm -rf courses/sdk/app/src`,
  `cd courses/sdk && echo x > app/src/agent/a.ts`,
  `git -C courses/sdk checkout -- app/src/agent/a.ts`,
  `node -e "require('fs').writeFileSync('${z}/a.ts','x')"`,
  `python3 - <<'EOF'\nopen('${z}/a.ts','w').write('x')\nEOF`,
  `npm test && touch ${z}/a.ts`,
  `echo x &> ${z}/a.ts`,
];
for (const c of denied) test(`chặn: ${c.split('\n')[0]}`, () => assert.equal(bash(c), 'deny'));

const passed = [
  `cat ${z}/a.ts`,
  `grep -rn "a > b" ${z}`,
  `cat ${z}/a.ts > /tmp/a.ts`,
  `cp ${z}/a.ts /tmp/a.ts`,
  `npm test --prefix courses/sdk/app 2>&1 | tail -20`,
  `ls ${z} 2>/dev/null`,
  `git -C courses/sdk status`,
  `git -C courses/sdk add app/src/api.ts && git -C courses/sdk commit -m "api"`,
  `sed -n 1,20p ${z}/a.ts`,
  `echo x > courses/sdk/app/src/api.ts`,
  `git stash`,
];
for (const c of passed) test(`cho qua: ${c}`, () => assert.equal(bash(c), 'pass'));

test('thao tác dễ mất code thì hỏi', () => {
  assert.equal(bash('git reset --hard', 'courses/sdk'), 'ask');
  assert.equal(bash('cd courses/sdk && git stash'), 'ask');
  assert.equal(bash('rm -rf courses/sdk'), 'ask');
});

test('input hỏng thì chặn', () => {
  assert.equal(run('.claude/hooks/guard-learner-zone.mjs', { input: 'nope' }).status, 2);
});

test('SessionStart liệt kê khóa, chịu được khóa hỏng', () => {
  const r = run('.claude/hooks/session-context.mjs', { env: { CLAUDE_PROJECT_DIR: root } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /sdk \[active\]/);
  assert.match(r.stdout, /broken: không đọc được/);
});

test('validate-course', () => {
  const v = () => run('scripts/validate-course.mjs', { args: [path.join(root, 'courses/sdk')] });
  write('courses/sdk/business.md', '# B');
  write('courses/sdk/roadmap.md', '### [c01] Race condition\n');
  write('courses/sdk/progress.json', { currentStory: '001-tim-kiem', concepts: { c01: { status: 'learning' } } });
  write('courses/sdk/stories/001-tim-kiem/story.md', 'Chị Lan thấy sai tồn kho');
  write('courses/sdk/stories/001-tim-kiem/mentor.md', 'concept: c01\nspoilers: race condition, AbortController\n```tsx\n<p style={{ color }} />\n```\n');
  assert.equal(v().status, 0, v().stderr);

  write('courses/sdk/stories/001-tim-kiem/story.md', 'Hãy dùng abortcontroller');
  assert.match(v().stderr, /lộ lời giải/);
  write('courses/sdk/stories/001-tim-kiem/story.md', 'ok');

  write('courses/sdk/progress.json', { concepts: { c01: { status: 'solid', evidence: { code: 'x' } } } });
  assert.match(v().stderr, /thiếu bằng chứng "explain"/);

  const t = run('scripts/validate-course.mjs', { args: [path.join(repo, 'templates/course')] });
  assert.equal(t.status, 1, 'template chưa điền không được pass');
});
