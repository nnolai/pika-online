/**
 * Recover Chinese strings in corrupted server.js using git snapshot skeletons.
 */
const fs = require('fs');

const corrupt = fs.readFileSync('server.js', 'utf8').replace(/^\uFEFF/, '');
const good = fs.readFileSync('server.js.gitrestore', 'utf8');

function skeleton(s) {
  // Keep ASCII / template ${} structure; wipe other unicode
  return s.replace(/[^\x00-\x7F]/g, '\uFFFD');
}

// Extract template literals and quoted strings with non-ascii from a source
function extractStrings(src) {
  const out = [];
  const re = /`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g;
  let m;
  while ((m = re.exec(src))) {
    const raw = m[0];
    if (/[^\x00-\x7F]/.test(raw)) {
      out.push({ raw, skel: skeleton(raw), index: m.index });
    }
  }
  return out;
}

const goodStrs = extractStrings(good);
const bySkel = new Map();
for (const g of goodStrs) {
  if (!bySkel.has(g.skel)) bySkel.set(g.skel, []);
  bySkel.get(g.skel).push(g.raw);
}

let result = corrupt;
let replaced = 0;
let ambiguous = 0;
const corruptStrs = extractStrings(corrupt);
// Replace from end to keep indices stable if we used indices; instead global unique replace
const used = new Set();
for (const c of corruptStrs) {
  const cands = bySkel.get(c.skel) || [];
  if (cands.length === 1) {
    if (c.raw !== cands[0] && result.includes(c.raw)) {
      // replace only first occurrence carefully
      result = result.replace(c.raw, cands[0]);
      replaced++;
      used.add(c.skel);
    }
  } else if (cands.length > 1) {
    ambiguous++;
  }
}

fs.writeFileSync('server.js', result, 'utf8');
const goodCount = (result.match(/位置保護|連擊|鬥技|強力斬|反擊|閃避|保護/g) || []).length;
const stillBad = (result.match(/繚|憡|嚗/g) || []).length;
console.log({
  replaced,
  ambiguous,
  goodCount,
  stillBad,
  hasComboEnter: result.includes('v2_combo:enter'),
  hasAgent: result.includes('agentDebugLog'),
  syntaxProbe: result.includes('skillShopDetailLabel'),
});
console.log(result.slice(result.indexOf('skillShopDetailLabel'), result.indexOf('skillShopDetailLabel') + 400));
