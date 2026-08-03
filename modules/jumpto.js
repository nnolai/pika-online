// /jumpto map004 [nF] [x,y] — 聊天室傳送指令

const KNOWN_MAPS = new Set(['map003', 'map004', 'map011']);
const MAP004_MAX_FLOOR = 56;
const MAP011_MAX_FLOOR = 5;

export function parseJumptoCommand(text) {
    const raw = String(text || '').trim();
    if (!raw.toLowerCase().startsWith('/jumpto')) return null;

    const parts = raw.split(/\s+/);
    if (parts.length < 2) return null;

    const mapId = parts[1].toLowerCase();
    if (!KNOWN_MAPS.has(mapId)) return null;

    let floor = 1;
    let x = 5;
    let y = 5;

    const floorRe = /^(\d+)\s*f?$/i;
    const coordRe = /^(\d+)\s*,\s*(\d+)$/;

    if (parts[2]) {
        const floorMatch = parts[2].match(floorRe);
        const coordMatch = parts[2].match(coordRe);
        if (floorMatch) {
            floor = parseInt(floorMatch[1], 10);
        } else if (coordMatch) {
            x = parseInt(coordMatch[1], 10);
            y = parseInt(coordMatch[2], 10);
        }
    }

    if (parts[3]) {
        const coordMatch = parts[3].match(coordRe);
        if (coordMatch) {
            x = parseInt(coordMatch[1], 10);
            y = parseInt(coordMatch[2], 10);
        }
    }

    if (mapId === 'map004') {
        floor = Math.max(1, Math.min(MAP004_MAX_FLOOR, floor || 1));
    } else if (mapId === 'map011') {
        floor = Math.max(1, Math.min(MAP011_MAX_FLOOR, floor || 1));
    } else {
        floor = 1;
    }

    return { mapId, floor, x, y };
}

export async function performJumpto({ mapId, floor = 1, x = 5, y = 5 }) {
    const maxCoord = (mapId === 'map004' || mapId === 'map011') ? 98 : 58;
    const gx = Math.max(1, Math.min(maxCoord, x));
    const gy = Math.max(1, Math.min(maxCoord, y));
    const clampedFloor = mapId === 'map004'
        ? Math.max(1, Math.min(MAP004_MAX_FLOOR, floor || 1))
        : mapId === 'map011'
            ? Math.max(1, Math.min(MAP011_MAX_FLOOR, floor || 1))
            : 1;

    const opts = mapId === 'map004'
        ? { map004Level: clampedFloor }
        : mapId === 'map011'
            ? { map011Level: clampedFloor }
            : {};
    const transition = window.executeMapTransition;
    if (!transition) throw new Error('地圖引擎未就緒');
    await transition(mapId, gx, gy, opts);

    if ((mapId === 'map004' || mapId === 'map011') && window.currentMapConfig?.ensureNodeSafety) {
        window.currentMapConfig.ensureNodeSafety(gx, gy);
    }

    if (typeof window.updateLocationHud === 'function') {
        window.updateLocationHud();
    }

    return { mapId, floor: clampedFloor, x: gx, y: gy };
}

export async function tryJumptoFromChat(text) {
    const parsed = parseJumptoCommand(text);
    if (!parsed) return { handled: false };

    const { addSystemChatMessage } = await import('./chat.js');
    const result = await performJumpto(parsed);

    const floorLabel = (result.mapId === 'map004' || result.mapId === 'map011') ? ` 第 ${result.floor} 層` : '';
    addSystemChatMessage(`已傳送至 ${result.mapId}${floorLabel}（${result.x}, ${result.y}）`);
    return { handled: true };
}
