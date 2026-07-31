// shop/shop_ui_shared.js — 商店共用 UI（換行、詳情面板、主題）

export const SHOP_THEME = {
    ink: '#2b1a0a',
    inkSoft: '#5c3a21',
    inkMuted: '#70543e',
    gold: '#b15b00',
    goldLight: '#d4882a',
    hover: 'rgba(92, 58, 33, 0.18)',
    select: '#b15b00',
    disabled: '#a09080',
    panelBg: 'rgba(252, 245, 230, 0.96)',
    overlay: 'rgba(0, 0, 0, 0.42)',
    divider: 'rgba(92, 58, 33, 0.35)',
};

export const SHOP_DETAIL_PANEL = { w: 284, h: 262, r: 10 };
export const SHOP_DETAIL_BTN = { h: 28, gap: 10 };
export const SHOP_DETAIL_LINE_HEIGHT = 19;
export const SHOP_DETAIL_TEXT_W = 248;
export const SHOP_DETAIL_DESC_INSET_PAD = 8;

export const SHOP_DETAIL_FONTS = {
    title: 'bold 16px "Microsoft JhengHei"',
    meta: '13px "Microsoft JhengHei"',
    body: '14px "Microsoft JhengHei"',
    stat: 'bold 13px "Microsoft JhengHei"',
    price: 'bold 14px Georgia',
    btn: 'bold 12px "Microsoft JhengHei"',
};

export const SHOP_DETAIL_REVISION = 4;

export const SHOP_STAT_COLORS = {
    atk: '#c0392b',
    hit: '#2980b9',
    crit: '#e67e22',
    ctr: '#8e44ad',
    agi: '#27ae60',
    def: '#5c3a21',
    evade: '#27ae60',
    hp: '#c0392b',
    mp: '#2980b9',
    muted: '#70543e',
};

const STAT_LINE_H = 18;
const STAT_ROW_PAD = 4;
const DETAIL_HEADER_H = 48;
const DETAIL_FOOTER_H = 54;
const DETAIL_META_LINE_H = 16;

/** merge 商店 FONT 與詳情專用字體（說明以 detail 為準） */
export function resolveDetailFonts(fonts) {
    return {
        title: SHOP_DETAIL_FONTS.title,
        meta: SHOP_DETAIL_FONTS.meta,
        body: SHOP_DETAIL_FONTS.body,
        stat: SHOP_DETAIL_FONTS.stat,
        price: SHOP_DETAIL_FONTS.price,
        btn: fonts?.btn || SHOP_DETAIL_FONTS.btn,
    };
}

/** 說明區有效換行寬度 */
export function getShopDetailTextWidth(hasIcon = false) {
    const textX = hasIcon ? 58 : 14;
    const outerPad = 10;
    return SHOP_DETAIL_PANEL.w - textX - outerPad - SHOP_DETAIL_DESC_INSET_PAD * 2 - 8;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
}

/** 將文字拆成可繪製的多行（支援中英文混排） */
export function wrapCanvasText(ctx, text, maxWidth) {
    const raw = String(text || '').trim();
    if (!raw) return [];
    const lines = [];
    let line = '';
    for (let i = 0; i < raw.length; i++) {
        const ch = raw[i];
        const test = line + ch;
        if (ch === '\n') {
            lines.push(line);
            line = '';
            continue;
        }
        if (ctx.measureText(test).width > maxWidth && line) {
            lines.push(line);
            line = ch;
        } else {
            line = test;
        }
    }
    if (line) lines.push(line);
    return lines;
}

/** 物品詳情：只返說明行（屬性用 statSegments 分色繪製） */
export function buildShopItemDetailLines(ctx, info, _statsPreview, textW = SHOP_DETAIL_TEXT_W, font) {
    if (font) ctx.font = font;
    return wrapCanvasText(ctx, info?.description || '（無說明）', textW);
}

/** 物品詳情 meta 列（類型、堆疊等） */
export function buildShopItemMetaLines(info) {
    if (!info) return [];
    const lines = [];
    if (info.type === 'pet_command') lines.push('類型：寵物指令書');
    if (info.type === 'pet_skill_upgrade') lines.push('類型：寵物技能升級卷');
    if (info.stackable && info.maxStack) lines.push(`可堆疊 · 最多 ${info.maxStack}`);
    return lines;
}

function petCommandPatchToLabel(patch, info) {
    if (!patch) return '';
    const desc = String(info?.description || '');
    const matches = desc.match(/「([^」]+)」/g);
    if (matches?.length) {
        return matches[matches.length - 1].replace(/[「」]/g, '');
    }
    if (patch.to === 'skill' && patch.skillKey) {
        const skillNames = {
            ml_v2_combo: '連擊 Lv1',
            ml_v2_power_slash: '強力斬 Lv1',
            ml_v2_armor_break: '破防擊 Lv1',
            ml_v2_counter_stance: '主動反擊 Lv1',
            ml_v2_flash_strike: '主動閃擊 Lv1',
            ml_v2_position_guard: '位置保護 Lv1',
            ml_v2_magic_earth: '落石魔法 Lv1',
            ml_v2_magic_fire: '火焰魔法 Lv1',
            ml_v2_magic_water: '水螺旋魔法 Lv1',
            ml_v2_magic_wind: '閃電魔法 Lv1',
            life_vit_refinement: '體力精修 Lv1',
            life_hit_refinement: '命中精修 Lv1',
            life_evade_refinement: '閃避精修 Lv1',
            life_crit_refinement: '暴擊精修 Lv1',
            life_ctr_refinement: '反擊精修 Lv1',
            life_str_refinement: '力量精修 Lv1',
            life_tgh_refinement: '強度精修 Lv1',
            life_agi_refinement: '速度精修 Lv1',
            life_mag_refinement: '魔法精修 Lv1',
        };
        if (skillNames[patch.skillKey]) return skillNames[patch.skillKey];
    }
    const map = { attack: '攻擊', defense: '防禦', standby: '待戰', skill: '技能' };
    return map[patch.to] || patch.to || '';
}

function buildPetCommandStatSegments(info) {
    const patch = info?.petCommandPatch;
    if (!patch) return [];
    const fromLabel = window.PetCommandPatch?.petCommandPatchFromLabel?.(patch)
        || patch.from
        || '';
    const toLabel = petCommandPatchToLabel(patch, info);
    if (!fromLabel || !toLabel) return [];
    return [
        { text: fromLabel, color: SHOP_STAT_COLORS.muted },
        { text: '→', color: SHOP_STAT_COLORS.muted },
        { text: toLabel, color: SHOP_STAT_COLORS.agi },
    ];
}

/** 從 statsRange 或寵物指令 patch 組分色屬性 segment */
export function buildShopItemStatSegments(info) {
    if (!info) return [];
    if (info.petCommandPatch) return buildPetCommandStatSegments(info);

    const range = info.statsRange || {};
    const segments = [];
    const push = (key, text) => {
        segments.push({ text, color: SHOP_STAT_COLORS[key] || SHOP_THEME.inkSoft });
    };
    if (range.atk) push('atk', `ATK ${range.atk[0]}–${range.atk[1]}`);
    if (range.def) push('def', `DEF ${range.def[0]}–${range.def[1]}`);
    if (range.hit) push('hit', `命中 +${range.hit[0]}–${range.hit[1]}%`);
    if (range.evade) push('evade', `閃避 +${range.evade[0]}–${range.evade[1]}%`);
    if (range.crit) push('crit', `暴擊 +${range.crit[0]}–${range.crit[1]}%`);
    if (range.ctr) push('ctr', `反擊 +${range.ctr[0]}–${range.ctr[1]}%`);
    if (range.agi) push('agi', `敏捷 +${range.agi[0]}–${range.agi[1]}`);
    if (range.hp) push('hp', `HP上限 +${range.hp[0]}–${range.hp[1]}`);
    if (range.mp) push('mp', `MP上限 +${range.mp[0]}–${range.mp[1]}`);
    if (info.def) push('def', `DEF ${info.def}`);
    return segments;
}

/** 技能數值分色 segment */
export function buildShopSkillStatSegments(entry) {
    const meta = entry?.detailLabel || `MP ${entry?.mpLabel ?? entry?.baseMp ?? 0}`;
    return [
        { text: '【數值】', color: SHOP_STAT_COLORS.muted },
        { text: meta, color: SHOP_STAT_COLORS.mp },
    ];
}

/** 屬性 segments 自動換行測量 */
export function layoutShopStatSegments(ctx, segments, maxWidth, font) {
    if (!segments?.length) return { lines: [], height: 0 };
    ctx.font = font || '12px "Microsoft JhengHei"';
    const sep = ' · ';
    const lines = [];
    let line = [];
    let lineW = 0;
    for (const seg of segments) {
        const sepW = line.length ? ctx.measureText(sep).width : 0;
        const textW = ctx.measureText(seg.text).width;
        if (line.length && lineW + sepW + textW > maxWidth) {
            lines.push(line);
            line = [seg];
            lineW = textW;
        } else {
            line.push(seg);
            lineW += sepW + textW;
        }
    }
    if (line.length) lines.push(line);
    return { lines, height: lines.length * STAT_LINE_H + STAT_ROW_PAD };
}

/** 橫向繪製分色屬性，segment 間以 · 分隔；過寬自動換行 */
export function drawShopStatSegments(ctx, segments, x, y, maxWidth, font) {
    const { lines } = layoutShopStatSegments(ctx, segments, maxWidth, font);
    if (!lines.length) return 0;
    ctx.font = font || '12px "Microsoft JhengHei"';
    const sep = ' · ';
    lines.forEach((line, li) => {
        let cx = x;
        const ly = y + li * STAT_LINE_H;
        line.forEach((seg, i) => {
            if (i > 0) {
                ctx.fillStyle = SHOP_STAT_COLORS.muted;
                ctx.fillText(sep, cx, ly);
                cx += ctx.measureText(sep).width;
            }
            ctx.fillStyle = seg.color;
            ctx.fillText(seg.text, cx, ly);
            cx += ctx.measureText(seg.text).width;
        });
    });
    return lines.length * STAT_LINE_H + STAT_ROW_PAD;
}

/** 技能詳情：只返說明行（數值用 statSegments） */
export function buildShopSkillDetailLines(ctx, entry, textW = SHOP_DETAIL_TEXT_W, font) {
    if (font) ctx.font = font;
    const meta = entry?.detailLabel || `MP ${entry?.mpLabel ?? entry?.baseMp ?? 0}`;
    const lines = entry?.description
        ? wrapCanvasText(ctx, entry.description, textW)
        : ['（暫無說明）'];
    return { lines, meta, statSegments: buildShopSkillStatSegments(entry) };
}

/** 更新詳情面板捲動偏移 */
export function handleShopDetailWheel(deltaY, layout, scrollOffset, factor = 0.35) {
    if (!layout?.layout) return scrollOffset;
    const scrollMax = layout.layout.scrollMax ?? 0;
    if (scrollMax <= 0) return scrollOffset;
    return Math.max(0, Math.min(scrollMax, scrollOffset + deltaY * factor));
}

/** 詳情面板內容區捲動（touch drag） */
export function handleShopDetailDrag(deltaY, layout, scrollOffset, factor = 0.02) {
    if (!layout?.layout) return scrollOffset;
    const scrollMax = layout.layout.scrollMax ?? 0;
    if (scrollMax <= 0) return scrollOffset;
    return Math.max(0, Math.min(scrollMax, scrollOffset - deltaY * factor));
}

/** 內容超長時繪製捲軸 */
export function drawShopDetailScrollbar(ctx, layoutWrap, scrollOffset) {
    const l = layoutWrap?.layout;
    if (!l || l.scrollMax <= 0) return;
    const { descInset, scrollMax } = l;
    if (!descInset) return;
    const trackX = descInset.x + descInset.w - 6;
    const trackY = descInset.y + 4;
    const trackH = descInset.h - 12;
    const thumbH = Math.max(18, trackH * (l.maxLines / (l.maxLines + scrollMax)));
    const thumbY = trackY + (scrollOffset / scrollMax) * (trackH - thumbH);
    ctx.fillStyle = 'rgba(92, 58, 33, 0.12)';
    ctx.fillRect(trackX, trackY, 4, trackH);
    ctx.fillStyle = 'rgba(92, 58, 33, 0.5)';
    ctx.fillRect(trackX, thumbY, 4, thumbH);
}

/** 底部操作提示 */
export function getShopFooterHint(opts = {}) {
    const { pendingDetail, detailScrollMax, currentView, hasList } = opts;
    const en = window.PIKA_LANG === 'en';
    if (pendingDetail && detailScrollMax > 0) return en ? 'Scroll for more' : '↕ 上下滑動閱讀更多';
    if (hasList && (currentView === 'buy' || currentView === 'skill' || currentView === 'exchange' || currentView === 'learn' || currentView === 'forget' || currentView === 'market')) {
        return en ? 'Tap item for details' : '點擊項目查看詳情';
    }
    if (currentView === 'consign') {
        return en ? 'Drag gear to consign' : '拖武器／防具上架 · 點寄賣格管理';
    }
    return en ? 'Move down to exit' : '↓ 向下移動離開';
}

function shortItemLabel(name, maxLen = 10) {
    const s = String(name || '').trim();
    if (s.length <= maxLen) return s;
    return s.slice(0, maxLen - 1) + '…';
}

/** 兌換配方成本說明（例：1×印記 → 1×精鍊石） */
export function formatExchangeCostLabel(recipe, getItemInfo) {
    if (!recipe?.costs?.length || !recipe.reward) return '';
    const costPart = recipe.costs.map((c) => {
        const name = getItemInfo?.(c.itemId)?.name || `物品${c.itemId}`;
        return `${c.qty}×${shortItemLabel(name)}`;
    }).join(' + ');
    const rewardName = getItemInfo?.(recipe.reward.itemId)?.name || `物品${recipe.reward.itemId}`;
    return `${costPart} → ${recipe.reward.qty}×${shortItemLabel(rewardName)}`;
}

export function drawShopOverlay(ctx, W, H, alpha = 0.42) {
    ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
    ctx.fillRect(0, 0, W, H);
}

/**
 * 居中詳情面板
 * @returns {{ panel, backBtn, primaryBtn, scrollMax, contentTop, contentH }}
 */
export function layoutShopDetailPanel(W, H, lineCount, lineHeight = SHOP_DETAIL_LINE_HEIGHT, opts = {}) {
    const p = SHOP_DETAIL_PANEL;
    const x = Math.floor((W - p.w) / 2);
    const y = Math.floor((H - p.h) / 2);
    const metaLineCount = opts.metaLineCount ?? 0;
    const statRowH = opts.statRowH ?? 0;
    const metaBlockH = metaLineCount > 0 ? metaLineCount * DETAIL_META_LINE_H + 4 : 0;
    const contentTop = y + DETAIL_HEADER_H + metaBlockH;
    const contentH = p.h - DETAIL_HEADER_H - metaBlockH - DETAIL_FOOTER_H;
    const scrollContentH = Math.max(0, contentH - statRowH - SHOP_DETAIL_DESC_INSET_PAD * 2 - 4);
    const maxLines = Math.floor(scrollContentH / lineHeight);
    const scrollMax = Math.max(0, lineCount - maxLines);
    const backBtn = { x: x + 14, y: y + p.h - 34, w: 72, h: SHOP_DETAIL_BTN.h };
    const primaryBtn = { x: x + p.w - 14 - 88, y: y + p.h - 34, w: 88, h: SHOP_DETAIL_BTN.h };
    const descInset = {
        x: x + 10,
        y: contentTop + 4,
        w: p.w - 20,
        h: Math.max(0, contentH - statRowH - 8),
        pad: SHOP_DETAIL_DESC_INSET_PAD,
    };
    return {
        panel: { x, y, w: p.w, h: p.h, r: p.r },
        backBtn,
        primaryBtn,
        contentTop,
        contentH,
        scrollContentH,
        statRowH,
        metaBlockH,
        descInset,
        maxLines,
        lineHeight,
        scrollMax,
    };
}

export function drawShopDetailPanel(ctx, W, H, opts, drawParchmentRect, fonts) {
    const {
        title,
        lines = [],
        metaLines = [],
        statSegments = [],
        priceLabel = '售價',
        priceAmount,
        priceSuffix = '',
        priceText,
        primaryLabel = '確定',
        primaryDisabled = false,
        scrollOffset = 0,
        hoverBack,
        hoverPrimary,
        iconDraw,
    } = opts;

    const df = resolveDetailFonts(fonts);
    const hasIcon = !!iconDraw;
    const measureTextW = getShopDetailTextWidth(hasIcon);
    const measured = layoutShopStatSegments(ctx, statSegments, measureTextW, df.stat);
    const statRowH = measured.height;
    drawShopOverlay(ctx, W, H);
    const layout = layoutShopDetailPanel(W, H, lines.length, SHOP_DETAIL_LINE_HEIGHT, {
        statRowH,
        metaLineCount: metaLines.length,
    });
    const { panel, backBtn, primaryBtn, contentTop, contentH, maxLines, lineHeight, descInset } = layout;

    drawParchmentRect(panel.x, panel.y, panel.w, panel.h, panel.r, 0.94);

    const iconSize = 36;
    if (iconDraw) {
        iconDraw(panel.x + 14, panel.y + 8, iconSize);
    }

    const titleX = iconDraw ? panel.x + 58 : panel.x + 14;
    const titleW = panel.w - (titleX - panel.x) - 14;
    ctx.fillStyle = SHOP_THEME.ink;
    ctx.font = df.title;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const titleY = panel.y + 30;
    ctx.fillText(title || '', titleX, titleY, titleW);

    ctx.strokeStyle = SHOP_THEME.divider;
    ctx.beginPath();
    ctx.moveTo(panel.x + 12, panel.y + 42);
    ctx.lineTo(panel.x + panel.w - 12, panel.y + 42);
    ctx.stroke();

    let textX = panel.x + 14;
    if (iconDraw) textX = panel.x + 58;
    const textW = panel.w - (textX - panel.x) - 14;

    if (metaLines.length) {
        ctx.font = df.meta;
        ctx.fillStyle = SHOP_THEME.inkMuted;
        let metaY = panel.y + DETAIL_HEADER_H + 12;
        metaLines.forEach((m) => {
            ctx.fillText(m, textX, metaY, textW);
            metaY += DETAIL_META_LINE_H;
        });
    }

    ctx.fillStyle = 'rgba(92, 58, 33, 0.07)';
    drawRoundedRect(ctx, descInset.x, descInset.y, descInset.w, descInset.h, 6);
    ctx.fill();

    const textInnerX = descInset.x + descInset.pad;
    const textInnerW = descInset.w - descInset.pad * 2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(
        descInset.x + 2,
        descInset.y + 2,
        descInset.w - 4,
        descInset.h - 4,
    );
    ctx.clip();

    ctx.font = df.body;
    ctx.fillStyle = SHOP_THEME.ink;
    const startLine = Math.floor(scrollOffset);
    let ly = descInset.y + descInset.pad + 12;
    for (let i = startLine; i < lines.length && i < startLine + maxLines; i++) {
        ctx.fillText(lines[i], textInnerX, ly, textInnerW);
        ly += lineHeight;
    }
    ctx.restore();

    if (statSegments?.length) {
        const firstBaseline = contentTop + contentH - measured.height + STAT_LINE_H;
        ctx.strokeStyle = 'rgba(92, 58, 33, 0.2)';
        ctx.beginPath();
        ctx.moveTo(descInset.x + 4, firstBaseline - 14);
        ctx.lineTo(descInset.x + descInset.w - 4, firstBaseline - 14);
        ctx.stroke();
        drawShopStatSegments(ctx, statSegments, textX, firstBaseline, textW, df.stat);
    }

    drawShopDetailScrollbar(ctx, { layout }, scrollOffset);

    let priceStr = priceText;
    if (priceAmount != null && priceAmount !== '') {
        const suffix = priceSuffix || 'G';
        priceStr = `${priceLabel}: ${priceAmount}${suffix}`;
    }
    if (priceStr) {
        ctx.fillStyle = SHOP_THEME.gold;
        ctx.font = df.price;
        ctx.textAlign = 'right';
        ctx.fillText(priceStr, panel.x + panel.w - 14, panel.y + panel.h - 44);
        ctx.textAlign = 'left';
    }

    const drawBtn = (r, label, hover, filled = true) => {
        if (filled) {
            ctx.fillStyle = hover ? '#8a6f48' : '#5c3a21';
            ctx.fillRect(r.x, r.y, r.w, r.h);
            ctx.fillStyle = '#f5e6c4';
        } else {
            ctx.fillStyle = hover ? 'rgba(92,58,33,0.25)' : 'rgba(92,58,33,0.1)';
            ctx.fillRect(r.x, r.y, r.w, r.h);
            ctx.strokeStyle = SHOP_THEME.inkSoft;
            ctx.strokeRect(r.x, r.y, r.w, r.h);
            ctx.fillStyle = SHOP_THEME.ink;
        }
        ctx.font = df.btn;
        ctx.textAlign = 'center';
        ctx.fillText(label, r.x + r.w / 2, r.y + 19);
        ctx.textAlign = 'left';
    };

    drawBtn(backBtn, '返回', hoverBack, false);
    if (primaryDisabled) {
        ctx.globalAlpha = 0.45;
    }
    drawBtn(primaryBtn, primaryLabel, hoverPrimary, true);
    ctx.globalAlpha = 1;

    return { layout, backBtn, primaryBtn };
}

export function hitTestShopDetail(layout, px, py) {
    if (!layout) return null;
    const { backBtn, primaryBtn } = layout;
    if (px >= backBtn.x && px <= backBtn.x + backBtn.w && py >= backBtn.y && py <= backBtn.y + backBtn.h) {
        return 'back';
    }
    if (px >= primaryBtn.x && px <= primaryBtn.x + primaryBtn.w && py >= primaryBtn.y && py <= primaryBtn.y + primaryBtn.h) {
        return 'primary';
    }
    return null;
}

export function drawShopGoldBadge(ctx, badge, gold, fonts) {
    ctx.fillStyle = 'rgba(92, 58, 33, 0.12)';
    ctx.strokeStyle = SHOP_THEME.divider;
    ctx.lineWidth = 1;
    const r = badge.r || 6;
    const { x, y, w, h } = badge;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = SHOP_THEME.gold;
    ctx.font = fonts?.gold || 'bold 14px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText(`💰 ${gold} G`, x + w / 2, y + h / 2 + 5);
    ctx.textAlign = 'left';
}

export function drawShopMainMenuRow(ctx, row, opt, fonts, disabled) {
    const isBlue = opt?.accent === 'blue' && !disabled;
    const isHover = row.hover && !disabled;
    if (isHover) {
        ctx.fillStyle = isBlue ? 'rgba(40, 90, 160, 0.22)' : SHOP_THEME.hover;
        ctx.fillRect(row.x, row.y, row.w, row.h);
        ctx.strokeStyle = isBlue ? '#2a6bb5' : SHOP_THEME.select;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(row.x + 0.5, row.y + 0.5, row.w - 1, row.h - 1);
    } else if (isBlue) {
        ctx.fillStyle = 'rgba(40, 90, 160, 0.12)';
        ctx.fillRect(row.x, row.y, row.w, row.h);
        ctx.strokeStyle = 'rgba(42, 107, 181, 0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(row.x, row.y, row.w, row.h);
    } else {
        ctx.strokeStyle = 'rgba(92, 58, 33, 0.12)';
        ctx.lineWidth = 1;
        ctx.strokeRect(row.x, row.y, row.w, row.h);
    }
    ctx.fillStyle = disabled ? SHOP_THEME.disabled : (isBlue ? '#1a4f8c' : SHOP_THEME.ink);
    ctx.font = fonts?.menu || 'bold 13px "Microsoft JhengHei"';
    const label = opt.disabled ? `${opt.icon} ${opt.label}（未開放）` : `${opt.icon} ${opt.label}`;
    ctx.fillText(label, row.x + 10, row.y + 18);
    if (!disabled) {
        ctx.fillStyle = isBlue ? '#2a6bb5' : SHOP_THEME.goldLight;
        ctx.font = '13px Arial';
        ctx.fillText('▶', row.x + row.w - 16, row.y + 18);
    }
}
