// npc/npc_icon.js — NPC sprite sheet (10 cols × 8 rows, 135×200 per cell)
// icon_id 1-based: 第 1 行 1–10，第 2 行 11–20 …
// icon_id = row×10 + col（row、col 由 1 起計；第 41 格起與 (row-1)×10+col 差 10）

const SPRITE_CONFIG = {
    cols: 10,
    rows: 8,
    cellW: 135,
    cellH: 200,
};

const npcSheet = new Image();
npcSheet.src = 'npc/npc.webp';

/**
 * @param {number} iconId - 1-based icon id
 */
export function getNpcSpriteInfo(iconId) {
    const id = Math.max(1, Math.min(parseInt(iconId, 10) || 1, SPRITE_CONFIG.cols * SPRITE_CONFIG.rows));
    // icon_id ≥ 41 時對應 row×10+col 編號，換算成圖集索引
    const lookup = id >= 41 ? id - 10 : id;
    const idx = lookup - 1;
    const col0 = idx % SPRITE_CONFIG.cols;
    const row0 = Math.floor(idx / SPRITE_CONFIG.cols);
    return {
        sheet: npcSheet,
        sx: col0 * SPRITE_CONFIG.cellW,
        sy: row0 * SPRITE_CONFIG.cellH,
        sw: SPRITE_CONFIG.cellW,
        sh: SPRITE_CONFIG.cellH,
    };
}

/**
 * Draw NPC sprite anchored at feet (center-bottom), like drawP.
 */
export function drawNpcSprite(targetCtx, iconId, destW, destH, flipX) {
    const sprite = getNpcSpriteInfo(iconId);
    if (!sprite.sheet.complete) return false;

    targetCtx.save();
    if (flipX) {
        targetCtx.scale(-1, 1);
        targetCtx.drawImage(
            sprite.sheet, sprite.sx, sprite.sy, sprite.sw, sprite.sh,
            -destW / 2, -destH, destW, destH
        );
    } else {
        targetCtx.drawImage(
            sprite.sheet, sprite.sx, sprite.sy, sprite.sw, sprite.sh,
            -destW / 2, -destH, destW, destH
        );
    }
    targetCtx.restore();
    return true;
}

if (typeof window !== 'undefined') {
    window.getNpcSpriteInfo = getNpcSpriteInfo;
    window.drawNpcSprite = drawNpcSprite;
}
