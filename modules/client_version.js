const STORAGE_KEY = 'pika_client_build';
const RELOAD_ATTEMPT_KEY = 'pika_version_reload_attempt';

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

async function fetchServerBuild() {
    const res = await fetch(`/api/client-version?_=${Date.now()}`, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`version http ${res.status}`);
    const data = await res.json();
    if (!data?.build) throw new Error('version missing build');
    return String(data.build);
}

function hardReloadForBuild(serverBuild) {
    const url = new URL(window.location.href);
    url.searchParams.set('_cv', serverBuild);
    url.searchParams.set('_t', String(Date.now()));
    window.location.replace(url.toString());
}

/**
 * 比對 server CLIENT_BUILD；唔同就強制 reload 拎新檔。
 * @returns {Promise<boolean>} false = 已觸發 reload，唔好再 init 遊戲
 */
export async function ensureClientBuildUpToDate() {
    let serverBuild;
    try {
        serverBuild = await fetchServerBuild();
    } catch (err) {
        console.warn('[client_version] 無法取得版本，略過檢查:', err);
        return true;
    }

    const stored = localStorage.getItem(STORAGE_KEY);
    const reloadAttempt = sessionStorage.getItem(RELOAD_ATTEMPT_KEY);

    if (stored && stored !== serverBuild) {
        if (reloadAttempt === serverBuild) {
            sessionStorage.removeItem(RELOAD_ATTEMPT_KEY);
            console.warn('[client_version] reload 後仍舊版，繼續啟動避免無限迴圈');
        } else {
            showUpdateOverlay('遊戲已更新，正在重新載入…');
            sessionStorage.setItem(RELOAD_ATTEMPT_KEY, serverBuild);
            localStorage.setItem(STORAGE_KEY, serverBuild);
            hardReloadForBuild(serverBuild);
            return false;
        }
    }

    sessionStorage.removeItem(RELOAD_ATTEMPT_KEY);
    localStorage.setItem(STORAGE_KEY, serverBuild);
    return true;
}
