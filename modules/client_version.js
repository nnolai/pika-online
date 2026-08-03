const STORAGE_KEY = 'pika_client_build';
const RELOAD_ATTEMPT_KEY = 'pika_version_reload_attempt';
const VERSION_POLL_MS = 60 * 1000;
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

function hideUpdateOverlay() {
    const overlay = document.getElementById('client-version-overlay');
    if (overlay) overlay.style.display = 'none';
}

function readInlineBuild() {
    const meta = document.querySelector('meta[name="pika-client-build"]');
    const fromMeta = meta?.content?.trim();
    if (fromMeta && fromMeta.indexOf('ver_') === 0) return fromMeta;
    const fromWin = window.__PIKA_BUILD__;
    if (fromWin && String(fromWin).indexOf('ver_') === 0) return String(fromWin);
    return null;
}

function patchInlineBuildMeta(serverBuild) {
    if (!serverBuild) return;
    const meta = document.querySelector('meta[name="pika-client-build"]');
    if (meta) meta.content = serverBuild;
    window.__PIKA_BUILD__ = serverBuild;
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
export async function fetchRemoteBuild(appBase) {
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

function clearVersionSessionKeys() {
    sessionStorage.removeItem(RELOAD_ATTEMPT_KEY);
}

/** Redirect with _cv; add _t to bust document + ES module cache after a build change. */
function hardReloadForBuild(serverBuild, { bustModules = true } = {}) {
    const url = new URL(window.location.href);
    url.searchParams.set('_cv', serverBuild);
    if (bustModules) {
        url.searchParams.set('_t', String(Date.now()));
    } else {
        url.searchParams.delete('_t');
    }
    // 避免 bfcache 還原舊頁
    url.searchParams.set('_r', String(Date.now()));
    window.location.replace(url.toString());
}

/** import map / 模組快取 key：build 改變或強制 bust 時帶 _t */
export function getModuleCacheVersion(serverBuild) {
    const build = serverBuild || readInlineBuild() || window.__PIKA_BUILD__;
    if (!build) return null;
    const params = new URLSearchParams(window.location.search);
    const t = params.get('_t');
    if (t) return `${build}_${t}`;
    if (window.__PIKA_HTML_STALE__ || window.__PIKA_FORCE_MODULE_BUST__) {
        return `${build}_${Date.now()}`;
    }
    return String(build);
}

export function updateClientBuildHud(serverBuild) {
    const el = document.getElementById('client-build');
    if (!el) return;
    const build = serverBuild || window.__PIKA_BUILD__;
    if (!build) return;
    el.textContent = build;
    el.title = `客戶端版本 ${build}`;
}

/** bfcache 還原舊 module graph 時強制重新載入 */
export function installBfcacheHandler(serverBuild) {
    const build = serverBuild || readInlineBuild() || window.__PIKA_BUILD__;
    if (!build) return;
    window.addEventListener('pageshow', (e) => {
        if (e.persisted) hardReloadForBuild(build);
    });
}

function acceptServerBuild(serverBuild, { htmlStale = false } = {}) {
    patchInlineBuildMeta(serverBuild);
    localStorage.setItem(STORAGE_KEY, serverBuild);
    sessionStorage.removeItem(RELOAD_ATTEMPT_KEY);
    window.__PIKA_BUILD__ = serverBuild;
    window.__PIKA_BUILD_GATE_DONE__ = true;
    window.__PIKA_HTML_STALE__ = !!htmlStale;
    if (htmlStale) window.__PIKA_FORCE_MODULE_BUST__ = true;
    updateClientBuildHud(serverBuild);
    hideUpdateOverlay();
    return serverBuild;
}

function triggerClientUpdate(serverBuild, message = '遊戲已更新，正在重新載入…') {
    showUpdateOverlay(message);
    clearVersionSessionKeys();
    sessionStorage.setItem(RELOAD_ATTEMPT_KEY, serverBuild);
    hardReloadForBuild(serverBuild);
}

/**
 * Boot gate：向 Node API 取 server build，與 HTML meta 比對。
 * meta 過舊時先 reload 一次；若 NAS 仍吐舊 HTML，改以 server build 繼續（模組用 bust），唔再無限 reload／要清 history。
 * @returns {Promise<string|null>} build 或 null（已觸發 redirect）
 */
export async function runBootVersionGate(appBase) {
    const base = appBase ?? getAppBasePath();
    const serverBuild = await fetchRemoteBuild(base);
    if (!serverBuild) {
        showUpdateOverlay('無法檢查遊戲版本，請確認網絡後重新整理頁面');
        return null;
    }

    const inlineBuild = readInlineBuild();
    const stored = localStorage.getItem(STORAGE_KEY);

    if (inlineBuild !== serverBuild) {
        const reloadAttempt = sessionStorage.getItem(RELOAD_ATTEMPT_KEY);
        if (reloadAttempt === serverBuild) {
            // HTML 仍然過舊（NAS 快取）——用 API build 載入模組，唔卡住
            console.warn('[Pika] HTML meta stale after reload; using server build for modules', {
                inlineBuild,
                serverBuild,
            });
            return acceptServerBuild(serverBuild, { htmlStale: true });
        }
        sessionStorage.setItem(RELOAD_ATTEMPT_KEY, serverBuild);
        hardReloadForBuild(serverBuild);
        return null;
    }

    // meta 已對，但 localStorage 仲係舊版 → 強制 bust 模組一次
    if (stored && stored !== serverBuild) {
        window.__PIKA_FORCE_MODULE_BUST__ = true;
    }

    return acceptServerBuild(serverBuild, { htmlStale: false });
}

/**
 * 比對 server CLIENT_BUILD 與 HTML meta；唔同就強制 reload 拎新檔。
 * @returns {Promise<boolean>} false = 已觸發 reload，唔好再 init 遊戲
 */
export async function ensureClientBuildUpToDate(appBase) {
    const serverBuild = await fetchRemoteBuild(appBase ?? getAppBasePath());
    if (!serverBuild) return true;
    const inlineBuild = readInlineBuild();
    const stored = localStorage.getItem(STORAGE_KEY);
    if (inlineBuild !== serverBuild && stored !== serverBuild) {
        triggerClientUpdate(serverBuild);
        return false;
    }
    if (inlineBuild !== serverBuild) {
        // meta 舊但已接受過 server build → 唔再 reload
        acceptServerBuild(serverBuild, { htmlStale: true });
        return true;
    }
    acceptServerBuild(serverBuild);
    return true;
}

/** Socket welcome / 重連後即時檢查（比 polling 更快） */
export function checkBuildFromSocket(clientBuild) {
    if (!clientBuild || clientBuild === '__CLIENT_BUILD__') return;
    const serverBuild = String(clientBuild);
    window.__PIKA_SERVER_BUILD__ = serverBuild;
    const stored = localStorage.getItem(STORAGE_KEY);
    const inline = readInlineBuild();
    if ((stored && stored !== serverBuild) || (inline && inline !== serverBuild)) {
        triggerClientUpdate(serverBuild, '發現新版本，正在更新…');
    }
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
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) tick();
    });
}
