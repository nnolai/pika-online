// /jumpto map004 [nF] [x,y] — 聊天室傳送指令

const KNOWN_MAPS = new Set(['map003', 'map004']);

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
        floor = Math.max(1, Math.min(9, floor || 1));
    } else {
        floor = 1;
    }

    return { mapId, floor, x, y };
}

export async function tryJumptoFromChat(text) {
    const parsed = parseJumptoCommand(text);
    if (!parsed) return { handled: false };

    const { executeMapTransition } = await import('./game.js');
    const { addSystemChatMessage } = await import('./chat.js');

    const maxCoord = parsed.mapId === 'map004' ? 98 : 58;
    const gx = Math.max(1, Math.min(maxCoord, parsed.x));
    const gy = Math.max(1, Math.min(maxCoord, parsed.y));

    const opts = parsed.mapId === 'map004' ? { map004Level: parsed.floor } : {};
    await executeMapTransition(parsed.mapId, gx, gy, opts);

    if (parsed.mapId === 'map004' && window.currentMapConfig?.ensureNodeSafety) {
        window.currentMapConfig.ensureNodeSafety(gx, gy);
    }

    const floorLabel = parsed.mapId === 'map004' ? ` 第 ${parsed.floor} 層` : '';
    addSystemChatMessage(`已傳送至 ${parsed.mapId}${floorLabel}（${gx}, ${gy}）`);
    return { handled: true };
}
