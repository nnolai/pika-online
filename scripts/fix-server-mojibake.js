/**
 * Emergency repair: restore syntax by replacing corrupted string literals.
 * Prefer gitrestore matches; otherwise ASCII placeholders.
 */
const fs = require('fs');

const corrupt = fs.readFileSync('server.js', 'utf8').replace(/^\uFEFF/, '');
const git = fs.readFileSync('server.js.gitrestore', 'utf8');

function asciiCore(s) {
    return s
        .replace(/\$\{[^}]*\}/g, '${}')
        .replace(/[^\x00-\x7F]+/g, '#')
        .replace(/#+/g, '#')
        .replace(/\?+/g, '?');
}

function extract(src) {
    const out = [];
    const re = /`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/gs;
    let m;
    while ((m = re.exec(src))) {
        out.push({ raw: m[0], index: m.index, core: asciiCore(m[0]) });
    }
    return out;
}

const gitMap = new Map();
for (const g of extract(git)) {
    if (!/[^\x00-\x7F]/.test(g.raw)) continue;
    if (!gitMap.has(g.core)) gitMap.set(g.core, g.raw);
}

// Also build from BattleEngine / skill_database for more Chinese
for (const extra of ['battle/BattleEngine.js', 'skill/skill_database.js']) {
    try {
        const t = fs.readFileSync(extra, 'utf8');
        for (const g of extract(t)) {
            if (!/[^\x00-\x7F]/.test(g.raw)) continue;
            if (!gitMap.has(g.core)) gitMap.set(g.core, g.raw);
        }
    } catch (_) {}
}

let result = '';
let i = 0;
let repaired = 0;
let placeholders = 0;

// Manual scan for string-like tokens; if parsing fails due to broken quotes,
// fall back to line-based sanitization of lines with corruption markers.
function sanitizeLine(line) {
    // Fix obvious broken templates: if odd backticks, close them
    const ticks = (line.match(/`/g) || []).length;
    if (ticks % 2 === 1) {
        line = line.replace(/;?\s*$/, '`;');
        repaired++;
    }
    // Replace corrupted quoted chunks with placeholder if still has mojibake in return/message
    if (/繚|憡|嚗|韏|靽|瘨|蝔|摮|雿|憪|嚗/.test(line)) {
        // replace '...' or "..." or `...` containing mojibake
        line = line.replace(/`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g, (raw) => {
            if (!/繚|憡|嚗|韏|靽|瘨|蝔|摮|雿|憪|嚗|[^\x00-\x7F]/.test(raw)) return raw;
            const core = asciiCore(raw);
            if (gitMap.has(core)) {
                repaired++;
                return gitMap.get(core);
            }
            // keep ${} expressions inside templates if possible
            if (raw.startsWith('`')) {
                const exprs = [...raw.matchAll(/\$\{[^}]*\}/g)].map((m) => m[0]);
                placeholders++;
                if (exprs.length) return '`' + exprs.join(' ') + ' [zh]`';
                return '`[zh]`';
            }
            placeholders++;
            return raw.startsWith("'") ? "'[zh]'" : '"[zh]"';
        });
    }
    return line;
}

const lines = corrupt.split(/\n/);
const outLines = lines.map(sanitizeLine);
result = outLines.join('\n');
fs.writeFileSync('server.js', result, 'utf8');

const { execSync } = require('child_process');
try {
    execSync('node --check server.js', { stdio: 'pipe' });
    console.log('SYNTAX OK', { repaired, placeholders, good: (result.match(/位置保護|連擊|強力斬/g) || []).length });
} catch (e) {
    const err = String(e.stderr || e.message);
    console.log('SYNTAX FAIL', { repaired, placeholders });
    console.log(err.slice(0, 1000));
    const m = err.match(/server\.js:(\d+)/);
    if (m) {
        const ln = Number(m[1]);
        console.log('--- context ---');
        console.log(outLines.slice(Math.max(0, ln - 3), ln + 2).map((l, idx) => `${ln - 3 + idx + 1}| ${l}`).join('\n'));
    }
}
