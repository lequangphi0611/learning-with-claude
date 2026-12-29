// PreToolUse: Claude không được ghi vào phần code người học phải tự viết.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { bashTargets } from './lib/bash-targets.mjs';
import { classify, findCourse } from './lib/zone.mjs';

function decide(input) {
  const cwd = input.cwd ?? process.cwd();
  const ti = input.tool_input ?? {};
  if (input.tool_name !== 'Bash') {
    const file = ti.file_path ?? ti.notebook_path;
    return file ? classify(path.resolve(cwd, file)) : null;
  }
  const { targets, warnings } = bashTargets(ti.command ?? '', cwd);
  const found = targets.map((t) => classify(t.path, t)).filter(Boolean);
  for (const w of warnings) {
    if (findCourse(path.join(w.dir, '_'))) {
      found.push({ decision: 'ask', reason: `"${w.what}" có thể làm mất hoặc thay đổi code người học chưa commit.` });
    }
  }
  return found.find((f) => f.decision === 'deny') ?? found[0] ?? null;
}

try {
  const result = decide(JSON.parse(readFileSync(0, 'utf8')));
  if (result) {
    console.log(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: result.decision,
        permissionDecisionReason: result.reason,
      },
    }));
  }
} catch (err) {
  console.error(`guard-learner-zone lỗi, chặn để an toàn: ${err.message}`);
  process.exit(2);
}
