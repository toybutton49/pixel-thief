import fs from 'fs';
import path from 'path';
import { transform } from 'esbuild';

const MAX_LINES = 500;
const SRC_ROOT = path.resolve('src');

function walkFiles(dir) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

function hasEmoji(text) {
  for (let i = 0; i < text.length; i++) {
    const cp = text.codePointAt(i);
    if (cp >= 0x1f300 && cp <= 0x1faff) {
      return true;
    }
  }
  return false;
}

function checkCodeRules(filePath, content) {
  const issues = [];
  const rel = path.relative(process.cwd(), filePath);
  const lower = content.toLowerCase();

  if (rel.endsWith('.ts') || rel.endsWith('.tsx')) {
    issues.push(`TYPESCRIPT_FORBIDDEN: ${rel}`);
  }

  const lines = content.split('\n').length;
  if ((rel.endsWith('.js') || rel.endsWith('.jsx')) && lines > MAX_LINES) {
    issues.push(`LINE_LIMIT_EXCEEDED (${lines}/${MAX_LINES}): ${rel}`);
  }

  if (content.includes('\u2014')) {
    issues.push(`EM_DASH_FOUND: ${rel}`);
  }

  if (hasEmoji(content)) {
    issues.push(`EMOJI_FOUND: ${rel}`);
  }

  if (content.includes('RegExp') || content.includes('.match(')) {
    issues.push(`REGEX_API_FOUND: ${rel}`);
  }

  if (lower.includes('godot') || lower.includes('gdscript')) {
    issues.push(`GODOT_REFERENCE_FOUND: ${rel}`);
  }

  if (lower.includes('bribe')) {
    issues.push(`BRIBE_REFERENCE_FOUND: ${rel}`);
  }

  if (lower.includes('logtown')) {
    issues.push(`OLD_TOWN_NAME_FOUND: ${rel}`);
  }

  return issues;
}

async function run() {
  const allSrc = walkFiles(SRC_ROOT);
  const errors = [];

  const htmlPath = path.resolve('index.html');
  if (fs.existsSync(htmlPath)) {
    errors.push(...checkCodeRules(htmlPath, fs.readFileSync(htmlPath, 'utf8')));
  }

  for (const file of allSrc) {
    const content = fs.readFileSync(file, 'utf8');
    errors.push(...checkCodeRules(file, content));

    if (file.endsWith('.js') || file.endsWith('.jsx')) {
      const loader = file.endsWith('.jsx') ? 'jsx' : 'js';
      try {
        await transform(content, {
          loader,
          jsx: 'automatic',
          sourcefile: file,
        });
      } catch (err) {
        errors.push(`SYNTAX_ERROR in ${path.relative(process.cwd(), file)}: ${err.message}`);
      }
    }
  }

  if (errors.length > 0) {
    console.error('Lint failed with issues:\n' + errors.join('\n'));
    process.exit(1);
  }

  console.log(`Lint passed: ${allSrc.length} files verified (pure JS/JSX, <=500 lines, zero regex/emoji/em-dash/Godot/bribe).`);
}

run();
