const fs = require('fs');

let s = fs.readFileSync('server.js.corrupt.bak', 'utf8').replace(/^\uFEFF/, '');
const start = s.indexOf('function techniqueMpLabel');
const s2 = s.indexOf('function skillShopDetailLabel', start);
let j = s2;
let d = 0;
let st = false;
let end = -1;
for (; j < s.length; j++) {
    if (s[j] === '{') {
        d++;
        st = true;
    } else if (s[j] === '}') {
        d--;
        if (st && d === 0) {
            end = j + 1;
            break;
        }
    }
}
if (start < 0 || end < 0) {
    console.error('markers not found', { start, end });
    process.exit(1);
}

const replacement = `function techniqueMpLabel(meta) {
    const base = meta?.baseMp ?? 5;
    const step = meta?.mpPerLevel ?? 5;
    return \`\${base}（每升Lv +\${step}）\`;
}

function skillShopDetailLabel(meta) {
    if (!meta) return '';
    if (meta.skillKind === 'v2_power_slash') return \`MP \${techniqueMpLabel(meta)} · 威力 140% · 命中-10%\`;
    if (meta.skillKind === 'v2_armor_break') return \`MP \${techniqueMpLabel(meta)} · 威力 180% · 破防無視防禦\`;
    if (meta.skillKind === 'v2_combo') return \`MP \${techniqueMpLabel(meta)} · 威力 70%×2\`;
    if (meta.skillKind === 'v2_counter_stance') return \`MP \${techniqueMpLabel(meta)} · 反擊+40%起 · 持續=技能Lv\`;
    if (meta.skillKind === 'v2_flash_strike') return \`MP \${techniqueMpLabel(meta)} · 閃避+40%起 · 姿態後普攻\`;
    if (meta.skillKind === 'v2_position_guard') return \`MP \${techniqueMpLabel(meta)} · 保護2次起 · 擋刀換位\`;
    if (meta.skillKind === 'v2_mercy_strike') return 'MP 10起（每升Lv -1） · 致命留1HP';
    if (meta.skillKind === 'v2_magic') {
        const base = meta.baseMp ?? 10;
        const step = meta.mpPerLevel ?? 10;
        return \`MP \${base}（每升Lv +\${step}） · 元素魔法\`;
    }
    if (meta.skillKind === 'v2_group_magic') {
        const base = meta.baseMp ?? 15;
        const step = meta.mpPerLevel ?? 15;
        return \`MP \${base}（每升Lv +\${step}） · 三連群體魔法\`;
    }
    if (meta.skillKind === 'v2_group_heal') {
        const base = meta.baseMp ?? 20;
        const step = meta.mpPerLevel ?? 20;
        return \`MP \${base}（每升Lv +\${step}） · 三連群體治療\`;
    }
    if (meta.skillKind === 'v2_heal') {
        const base = meta.baseMp ?? 15;
        const step = meta.mpPerLevel ?? 15;
        return \`MP \${base}（每升Lv +\${step}） · 回復魔法 · 全場目標\`;
    }
    if (meta.isHeal) return \`MP \${meta.baseMp ?? 10} · 恢復魔法\`;
    if (meta.skillKind === 'meditate') return 'MP 0 · 冥想回魔 · 每5分鐘一次';
    if (meta.skillKind === 'gather_wood') return 'MP 5 · map004 伐木採集';
    if (meta.skillKind === 'gather_ore') return 'MP 5 · map004 挖礦採集';
    if (meta.skillKind === 'gather_thread') return 'MP 5 · map004 採線採集';
    if (meta.skillKind === 'gather_fur') return 'MP 5 · map004 獵皮採集';
    if (meta.skillKind === 'weapon_craft') return '木礦鍛造 · 開啟後選等級';
    if (meta.skillKind === 'armor_craft') return '線皮製作 · 開啟後選等級';
    if (meta.skillKind === 'potion_craft') return '藥水調配 · 開啟後選等級';
    if (meta.skillKind === 'dark_ritual') return 'MP 10 · 原地遇敵（map004）';
    if (meta.skillKind === 'mp_mastery') {
        return \`被動 · MP上限 +\${meta.mpPerLevel || 0}/LV · 每場戰鬥練功\`;
    }
    if (meta.skillKind === 'pet_summon') return 'MP 20 · 召喚寵物（消耗召喚符）';
    return \`MP \${meta.baseMp ?? 0}\`;
}`;

const out = s.slice(0, start) + replacement + s.slice(end);
fs.writeFileSync('server.js', out, 'utf8');
console.log('wrote', out.length);

const { execSync } = require('child_process');
try {
    execSync('node --check server.js', { stdio: 'pipe' });
    console.log('SYNTAX OK');
} catch (e) {
    console.log('SYNTAX FAIL');
    console.log(String(e.stderr || e.message).slice(0, 800));
}
