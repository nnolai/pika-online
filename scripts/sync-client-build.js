// One-shot: sync server.js CLIENT_BUILD → client-version.json + game_play.html meta
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const serverSrc = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
const m = serverSrc.match(/const CLIENT_BUILD = '([^']+)'/);
if (!m) {
    console.error('CLIENT_BUILD not found in server.js');
    process.exit(1);
}
const BUILD = m[1];

fs.writeFileSync(
    path.join(root, 'client-version.json'),
    JSON.stringify({ build: BUILD }, null, 2) + '\n',
    'utf8'
);

const htmlPath = path.join(root, 'game_play.html');
let html = fs.readFileSync(htmlPath, 'utf8');
html = html.replace(
    /(<meta name="pika-client-build" content=")[^"]*(")/,
    `$1${BUILD}$2`
);
html = html.replaceAll('__CLIENT_BUILD__', BUILD);
fs.writeFileSync(htmlPath, html, 'utf8');

const enHtmlPath = path.join(root, 'English', 'game_play.html');
if (fs.existsSync(enHtmlPath)) {
    let enHtml = fs.readFileSync(enHtmlPath, 'utf8');
    enHtml = enHtml.replace(
        /(<meta name="pika-client-build" content=")[^"]*(")/,
        `$1${BUILD}$2`
    );
    enHtml = enHtml.replaceAll('__CLIENT_BUILD__', BUILD);
    fs.writeFileSync(enHtmlPath, enHtml, 'utf8');
}

console.log('Synced CLIENT_BUILD:', BUILD);
