// Đoán các file mà một lệnh Bash sẽ ghi. Đây là heuristic, không phải sandbox:
// bắt các cách ghi thông thường, không chống được người cố tình lách.
import os from 'node:os';
import path from 'node:path';

const OPS = new Set(['&&', '||', ';', '|', '&', '\n', '(', ')']);

function stripHeredocs(cmd) {
  const bodies = [];
  const text = cmd.replace(
    /<<-?\s*(['"]?)([A-Za-z_]\w*)\1([^\n]*)\n([\s\S]*?)\n[ \t]*\2(?=\n|$)/g,
    (_, _q, _tag, rest, body) => { bodies.push(body); return rest; },
  );
  return { text, bodies };
}

function tokenize(cmd) {
  const out = [];
  let cur = '';
  let has = false;
  let quote = null;
  const flush = () => { if (has) out.push({ word: cur }); cur = ''; has = false; };
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (quote) {
      if (c === quote) quote = null;
      else if (c === '\\' && quote === '"' && i + 1 < cmd.length) cur += cmd[++i];
      else cur += c;
      continue;
    }
    if (c === "'" || c === '"') { quote = c; has = true; continue; }
    if (c === '\\' && i + 1 < cmd.length) {
      i++;
      if (cmd[i] !== '\n') { cur += cmd[i]; has = true; }
      continue;
    }
    if (c === ' ' || c === '\t') { flush(); continue; }
    if (c === '>') {
      if (/^\d+$/.test(cur)) { cur = ''; has = false; }
      flush();
      if (cmd[i + 1] === '>' || cmd[i + 1] === '|') i++;
      if (cmd[i + 1] === '&') { // 2>&1
        i++;
        while (/[\d-]/.test(cmd[i + 1] ?? '')) i++;
        continue;
      }
      out.push({ op: '>' });
      continue;
    }
    if (c === '&' && cmd[i + 1] === '>') { flush(); continue; } // &>file
    const two = cmd.slice(i, i + 2);
    if (two === '&&' || two === '||') { flush(); out.push({ op: two }); i++; continue; }
    if (OPS.has(c)) { flush(); out.push({ op: c }); continue; }
    cur += c;
    has = true;
  }
  flush();
  return out;
}

const PREFIX = new Set(['sudo', 'command', 'env', 'time', 'nohup', 'exec', 'builtin']);
const INTERPRETERS = new Set(['node', 'python', 'python3', 'deno', 'bun', 'tsx', 'ruby', 'perl', 'php', 'bash', 'sh', 'zsh']);
const CODE_FLAGS = new Set(['-e', '-c', '-p', '--eval', '--print']);

export function bashTargets(command, cwd) {
  const { text, bodies } = stripHeredocs(command);
  const targets = [];
  const warnings = [];
  const code = [];
  let dir = cwd;
  let words = [];

  const resolve = (p) => path.resolve(dir, p.replace(/^~(?=\/|$)/, os.homedir()));
  const add = (p, recursive = false) => targets.push({ path: resolve(p), recursive });

  const finish = () => {
    let w = words;
    words = [];
    while (w.length && (PREFIX.has(w[0]) || /^\w+=/.test(w[0]))) w = w.slice(1);
    if (!w.length) return;
    const name = path.basename(w[0]);
    const args = w.slice(1);
    const files = args.filter((a) => !a.startsWith('-'));

    if (name === 'cd') { if (files[0]) dir = resolve(files[0]); return; }
    if (name === 'tee' || name === 'touch' || name === 'truncate') files.forEach((f) => add(f));
    else if (name === 'rm' || name === 'unlink' || name === 'shred') files.forEach((f) => add(f, true));
    else if (name === 'mv') files.forEach((f, i) => add(f, i < files.length - 1));
    else if (['cp', 'install', 'ln', 'rsync'].includes(name)) { if (files.length > 1) add(files.at(-1)); }
    else if (name === 'dd') args.filter((a) => a.startsWith('of=')).forEach((a) => add(a.slice(3)));
    else if (name === 'patch') files.forEach((f) => add(f));
    else if ((name === 'sed' || name === 'perl') && args.some((a) => /^-[a-zA-Z]*i/.test(a) || a.startsWith('--in-place'))) {
      files.forEach((f) => add(f));
    } else if (name === 'git') {
      let g = args;
      let gitDir = '.';
      while (g[0]?.startsWith('-')) {
        if (g[0] === '-C') { gitDir = g[1] ?? '.'; g = g.slice(2); }
        else if (g[0] === '-c') g = g.slice(2);
        else g = g.slice(1);
      }
      const sub = g[0];
      const rest = g.slice(1);
      const paths = rest.filter((a) => !a.startsWith('-'));
      if (sub === 'restore' || sub === 'checkout' || sub === 'rm') paths.forEach((p) => add(path.join(gitDir, p), true));
      if (sub === 'apply' || sub === 'am' || sub === 'clean' ||
          (sub === 'reset' && rest.includes('--hard')) ||
          (sub === 'stash' && !['list', 'show'].includes(rest[0])) ||
          (sub === 'checkout' && rest.some((a) => a === '-f' || a === '--force'))) {
        warnings.push({ dir: resolve(gitDir), what: `git ${sub}` });
      }
    }
    if (INTERPRETERS.has(name)) {
      args.forEach((a, i) => { if (CODE_FLAGS.has(a) && args[i + 1]) code.push({ text: args[i + 1], dir }); });
      bodies.forEach((b) => code.push({ text: b, dir }));
    }
  };

  const tokens = tokenize(text);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.op === '>') {
      const next = tokens[i + 1];
      if (next?.word !== undefined) { if (!next.word.startsWith('/dev/')) add(next.word); i++; }
    } else if (t.op) finish();
    else words.push(t.word);
  }
  finish();

  // Script nhúng (node -e, python - <<EOF): nếu có lời gọi ghi file thì xét mọi chuỗi giống đường dẫn.
  for (const c of code) {
    if (!/write|unlink|rename|copyFile|rmSync|rmtree|remove|open\s*\(|>|tee|sed/i.test(c.text)) continue;
    for (const m of c.text.matchAll(/[\w@.~-]*(?:\/[\w@.~[\]-]+)+/g)) {
      targets.push({ path: path.resolve(c.dir, m[0]), recursive: false });
    }
  }
  return { targets, warnings };
}
