const fs = require('fs');
const p = __dirname + '/mode7.js';
let lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);

// line 31 should end with 攤檔物8 object closed: ...1140}]},
const bad = '"y":1140}]}],';
const good = '"y":1140}]},';
if (lines[30].endsWith(bad)) {
  lines[30] = lines[30].slice(0, -bad.length) + good;
  fs.writeFileSync(p, lines.join('\n'));
  console.log('fixed line31 trailing bracket');
} else if (lines[30].endsWith('"y":1140}],')) {
  lines[30] = lines[30].slice(0, -'"y":1140}],'.length) + good;
  fs.writeFileSync(p, lines.join('\n'));
  console.log('fixed line31 missing brace');
} else {
  console.log('line31 end:', JSON.stringify(lines[30].slice(-30)));
}

const full = lines.slice(7, 32).join('\n').replace('export const mapObjectsData = ', 'const mapObjectsData = ');
const len = new Function(full + '\nreturn mapObjectsData.length;')();
console.log('line9 end:', JSON.stringify(lines[8].slice(-15)));
console.log('line31 end:', JSON.stringify(lines[30].slice(-25)));
console.log('mapObjectsData length:', len);
