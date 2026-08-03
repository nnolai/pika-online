// Bump CLIENT_BUILD in server.js (ver_D_M_YYYY_N), then sync client-version files.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const serverPath = path.join(root, 'server.js');
const versionJsPath = path.join(root, 'modules', 'version.js');

const BUILD_RE = /^ver_(\d+)_(\d+)_(\d+)_(\d+)$/;

function todayDateTag(now = new Date()) {
    const day = now.getDate();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    return `${day}_${month}_${year}`;
}

function formatBuild(day, month, year, seq) {
    return `ver_${day}_${month}_${year}_${seq}`;
}

function readCurrentBuild() {
    const src = fs.readFileSync(serverPath, 'utf8');
    const m = src.match(/const CLIENT_BUILD = '([^']+)'/);
    if (!m) {
        console.error('CLIENT_BUILD not found in server.js');
        process.exit(1);
    }
    return { src, build: m[1] };
}

function nextBuild(currentBuild, now = new Date()) {
    const today = todayDateTag(now);
    const parsed = BUILD_RE.exec(currentBuild);
    if (!parsed) {
        const [d, mo, y] = today.split('_');
        return formatBuild(Number(d), Number(mo), Number(y), 1);
    }
    const [, day, month, year, seqStr] = parsed;
    const currentDate = `${day}_${month}_${year}`;
    const seq = Number(seqStr) || 0;
    if (currentDate === today) {
        return formatBuild(Number(day), Number(month), Number(year), seq + 1);
    }
    const [d, mo, y] = today.split('_');
    return formatBuild(Number(d), Number(mo), Number(y), 1);
}

function writeServerBuild(src, newBuild) {
    const updated = src.replace(
        /const CLIENT_BUILD = '[^']+'/,
        `const CLIENT_BUILD = '${newBuild}'`,
    );
    fs.writeFileSync(serverPath, updated, 'utf8');
}

function writeVersionRef(newBuild) {
    if (!fs.existsSync(versionJsPath)) return;
    let content = fs.readFileSync(versionJsPath, 'utf8');
    if (!content.includes('CLIENT_BUILD_REF')) return;
    content = content.replace(
        /export const CLIENT_BUILD_REF = '[^']+'/,
        `export const CLIENT_BUILD_REF = '${newBuild}'`,
    );
    fs.writeFileSync(versionJsPath, content, 'utf8');
}

function runSync() {
    const result = spawnSync(process.execPath, [path.join(__dirname, 'sync-client-build.js')], {
        cwd: root,
        stdio: 'inherit',
    });
    if (result.status !== 0) process.exit(result.status ?? 1);
}

const { src, build: oldBuild } = readCurrentBuild();
const newBuild = nextBuild(oldBuild);
writeServerBuild(src, newBuild);
writeVersionRef(newBuild);
runSync();
console.log(`Bumped CLIENT_BUILD: ${oldBuild} → ${newBuild}`);
console.log('');
console.log('Deploy checklist — upload these files to NAS, then restart Node:');
console.log('  server.js');
console.log('  .htaccess              (REQUIRED once: NAS no-cache for html/js/css/json)');
console.log('  skill/skill_database.cjs   (REQUIRED for shop skill lists /learn-skill)');
console.log('  skill/skill_database.js    (client battle / book; sync via scripts/sync-skill-cjs.js)');
console.log('  style.css');
console.log('  client-version.json');
console.log('  game_play.html');
console.log('  English/game_play.html');
console.log('  function/craft_ui.js');
console.log('  function/book.js');
console.log('  battle/                    (if battle skill FX / engine changed)');
console.log('  skill/weapon_craft_config.js  (server only; optional on NAS static)');
console.log('  skill/armor_craft_config.js   (server only; optional on NAS static)');
console.log('  modules/client_version.js');
console.log('  modules/shop_preload.js');
console.log('  modules/chat.js');
console.log('  modules/game.js');
console.log('  modules/network.js');
console.log('  shop/          (if any shop/*.js changed)');
console.log('  modules/       (other modules/*.js if changed)');
console.log('');
console.log('NAS: upload .htaccess to web root (same folder as game_play.html).');
console.log('  Players should NOT need to clear browser history after deploy.');
console.log('  Optional: open via Node :3001/game_play.html (always fresh HTML meta).');
console.log('');
console.log('Verify: https://<host>/client-version.json → build matches /api/client-version');
console.log('After deploy: open game_play.html — one auto-reload max on version change.');
