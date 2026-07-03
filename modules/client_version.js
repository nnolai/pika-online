const STORAGE_KEY = 'pika_client_build';
const RELOAD_ATTEMPT_KEY = 'pika_version_reload_attempt';
const RELOAD_BUST_PENDING_KEY = 'pika_reload_bust_pending';
const BUILD_BUST_DONE_KEY = 'pika_build_bust_done';
const VERSION_POLL_MS = 5 * 60 * 1000;
const DEFAULT_API_BASE = 'https://molai.mycloudnas.com:3001';

function getAppBasePath() {
    const p = location.pathname || '';
    const i = p.indexOf('/game_play.html');
    if (i >= 0) return p.slice(0, i);
    const j = p.lastIndexOf('/');
    return j > 0 ? p.slice(0, j) : '';
}

function readApiBase() {
    const meta = document.querySelector('meta[name="pika-api-base"]');
    const fromMeta = meta?.content?.trim();
    if (fromMeta && /^https?:\/\//i.test(fromMeta)) {
        return fromMeta.replace(/\/$/, '');
    }
    return DEFAULT_API_BASE;
}

function showUpdateOverlay(message) {
    let overlay = document.getElementById('client-version-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'client-version-overlay';
        overlay.style.cssText = [
            'position:fixed',
            'inset:0',
            'z-index:100000',
            'display:flex',
            'align-items:center',
            'justify-content:center',
            'background:rgba(0,0,0,0.85)',
            'color:#ffea00',
            'font:bold 16px/1.5 sans-serif',
            'text-align:center',
            'padding:24px',
        ].join(';');
        document.body.appendChild(overlay);
    }
    overlay.textContent = message;
    overlay.style.display = 'flex';
}

function readInlineBuild() {
    const meta = document.querySelector('meta[name="pika-client-build"]');
    const fromMeta = meta?.content?.trim();
    if (fromMeta && fromMeta.indexOf('ver_') === 0) return fromMeta;
    const fromWin = window.__PIKA_BUILD__;
    if (fromWin && String(fromWin).indexOf('ver_') === 0) return String(fromWin);
    return null;
}

function readSocketBuild() {
    const fromSocket = window.__PIKA_SERVER_BUILD__;
    if (fromSocket && fromSocket !== '__CLIENT_BUILD__') return String(fromSocket);
    return null;
}

async function fetchJsonBuild(url) {
    const res = await fetch(`${url}?_=${Date.now()}`, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.build) return String(data.build);
    return null;
}

/** Live build from Node (:3001); static NAS json only as offline fallback. */
async function fetchRemoteBuild(appBase) {
    const apiBase = readApiBase();
    const prefix = appBase || getAppBasePath();
    const sources = [
        `${apiBase}/api/client-version`,
        `${prefix}/client-version.json`,
    ];
    for (const url of sources) {
        try {
            const build = await fetchJsonBuild(url);
            if (build) return build;
        } catch (_) { /* try next */ }
    }
    return null;
}

async function resolveServerBuild({ appBase, allowRemote = false } = {}) {
    const base = appBase ?? getAppBasePath();
    if (allowRemote) {
        const remote = await fetchRemoteBuild(base);
        if (remote) return remote;
    }
    const socketBuild = readSocketBuild();
    if (socketBuild) return socketBuild;
    const inline = readInlineBuild();
    if (inline) return inline;
    if (allowRemote) return fetchRemoteBuild(base);
    return null;
}

function clearVersionSessionKeys() {
    sessionStorage.removeItem(RELOAD_BUST_PENDING_KEY);
    sessionStorage.removeItem(RELOAD_ATTEMPT_KEY);
}

function hardReloadForBuild(serverBuild) {
    const url = new URL(window.location.href);
    url.searchParams.set('_cv', serverBuild);
    url.searchParams.set('_t', String(Date.now()));
    window.location.replace(url.toString());
}

function isNavigationReload() {
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'reload') return true;
    const legacy = performance.navigation;
    if (legacy && legacy.type === legacy.TYPE_RELOAD) return true;
    return false;
}

/** import map / 模組快取 key：硬重新整理時帶 _t 破 ES module 快取 */
export function getModuleCacheVersion(serverBuild) {
    const build = serverBuild || readInlineBuild() || window.__PIKA_BUILD__;
    if (!build) return null;
    const t = new URLSearchParams(window.location.search).get('_t');
    return t ? `${build}_${t}` : String(build);
}

export function updateClientBuildHud(serverBuild) {
    const el = document.getElementById('client-build');
    if (!el) return;
    const build = serverBuild || window.__PIKA_BUILD__;
    if (!build) return;
    el.textContent = build;
    el.title = `客戶端版本 ${build}`;
}

/**
 * 強制 URL 帶 _t，令 import map 用 build_timestamp 破 ES module 快取。
 * @param {boolean} buildChanged 本次 boot 前 localStorage build 與 server 唔同（只 bust 一次）
 */
function ensureModuleCacheTimestamp(serverBuild, buildChanged = false) {
    if (buildChanged) {
        clearVersionSessionKeys();
        const bustDone = sessionStorage.getItem(BUILD_BUST_DONE_KEY);
        if (bustDone !== serverBuild) {
            sessionStorage.setItem(BUILD_BUST_DONE_KEY, serverBuild);
            sessionStorage.setItem(RELOAD_BUST_PENDING_KEY, '1');
            hardReloadForBuild(serverBuild);
            return true;
        }
    }

    const pending = sessionStorage.getItem(RELOAD_BUST_PENDING_KEY);
    if (pending === '1') {
        sessionStorage.removeItem(RELOAD_BUST_PENDING_KEY);
        return false;
    }

    const urlT = new URLSearchParams(window.location.search).get('_t');
    const needsFreshTimestamp = !urlT || isNavigationReload();

    if (needsFreshTimestamp) {
        sessionStorage.setItem(RELOAD_BUST_PENDING_KEY, '1');
        hardReloadForBuild(serverBuild);
        return true;
    }
    return false;
}

/** bfcache 還原舊 module graph 時強制重新載入 */
export function installBfcacheHandler(serverBuild) {
    const build = serverBuild || readInlineBuild() || window.__PIKA_BUILD__;
    if (!build) return;
    window.addEventListener('pageshow', (e) => {
        if (e.persisted) hardReloadForBuild(build);
    });
}

function triggerClientUpdate(serverBuild, message = '遊戲已更新，正在重新載入…') {
    showUpdateOverlay(message);
    clearVersionSessionKeys();
    sessionStorage.setItem(RELOAD_ATTEMPT_KEY, serverBuild);
    hardReloadForBuild(serverBuild);
}

/**
 * Boot gate：以 Node API CLIENT_BUILD 為準，URL 必須帶 ?_cv=<build> 先繼續載入模組。
 * @returns {Promise<string|null>} build 或 null（已觸發 redirect / 阻擋）
 */
export async function runBootVersionGate(appBase) {
    const base = appBase ?? getAppBasePath();
    const serverBuild = await fetchRemoteBuild(base);
    if (!serverBuild) {
        showUpdateOverlay('無法檢查遊戲版本，請確認網絡後重新整理頁面');
        return null;
    }

    const urlCv = new URLSearchParams(window.location.search).get('_cv');

    if (urlCv !== serverBuild) {
        const reloadAttempt = sessionStorage.getItem(RELOAD_ATTEMPT_KEY);
        if (reloadAttempt === serverBuild) {
            triggerClientUpdate(serverBuild, '正在強制更新客戶端…');
            return null;
        }
        sessionStorage.setItem(RELOAD_ATTEMPT_KEY, serverBuild);
        hardReloadForBuild(serverBuild);
        return null;
    }

    const prevStored = localStorage.getItem(STORAGE_KEY);
    const buildChanged = !!(prevStored && prevStored !== serverBuild);
    localStorage.setItem(STORAGE_KEY, serverBuild);

    if (ensureModuleCacheTimestamp(serverBuild, buildChanged)) return null;

    sessionStorage.removeItem(RELOAD_ATTEMPT_KEY);
    window.__PIKA_BUILD__ = serverBuild;
    window.__PIKA_BUILD_GATE_DONE__ = true;
    updateClientBuildHud(serverBuild);
    return serverBuild;
}

/**
 * 比對 server CLIENT_BUILD；唔同就強制 reload 拎新檔。
 * @returns {Promise<boolean>} false = 已觸發 reload，唔好再 init 遊戲
 */
export async function ensureClientBuildUpToDate(appBase) {
    const serverBuild = await fetchRemoteBuild(appBase ?? getAppBasePath());
    if (!serverBuild) return true;
    const urlCv = new URLSearchParams(window.location.search).get('_cv');
    if (urlCv !== serverBuild) {
        triggerClientUpdate(serverBuild);
        return false;
    }
    localStorage.setItem(STORAGE_KEY, serverBuild);
    window.__PIKA_BUILD__ = serverBuild;
    return true;
}

/** 遊玩中定時檢查 server 版本（Socket welcome / 重連為主） */
export function startVersionPolling(intervalMs = VERSION_POLL_MS) {
    const tick = async () => {
        if (document.hidden) return;
        const base = getAppBasePath();
        const serverBuild = readSocketBuild() || await fetchRemoteBuild(base);
        if (!serverBuild) return;
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored && stored !== serverBuild) {
            triggerClientUpdate(serverBuild, '發現新版本，正在更新…');
        }
    };
    setInterval(tick, intervalMs);
}
