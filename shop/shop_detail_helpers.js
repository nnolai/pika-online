// shop/shop_detail_helpers.js — 商店詳情面板（買／賣／學技能共用）

import {
    buildShopItemDetailLines,
    buildShopItemMetaLines,
    buildShopItemStatSegments,
    buildShopSkillDetailLines,
    drawShopDetailPanel,
    hitTestShopDetail,
    handleShopDetailWheel,
    handleShopDetailDrag,
    SHOP_DETAIL_FONTS,
    getShopDetailTextWidth,
} from './shop_ui_shared.js';

export function createShopDetailController(deps) {
    const state = {
        pending: null,
        layout: null,
        scroll: 0,
        touchScroll: { active: false, pointerId: -1, startY: 0, startOffset: 0 },
    };

    function close() {
        state.pending = null;
        state.layout = null;
        state.scroll = 0;
        state.touchScroll.active = false;
    }

    function open(kind, catalogIndex) {
        state.pending = { kind, catalogIndex };
        state.scroll = 0;
        state.layout = null;
    }

    function openBuy(catalogIndex) {
        if (!deps.buyCatalog?.[catalogIndex]) return;
        open('buy', catalogIndex);
    }

    function openSkill(catalogIndex) {
        if (!deps.skillCatalog?.[catalogIndex]) return;
        open('skill', catalogIndex);
    }

    function openLearn(catalogIndex) {
        if (!deps.learnCatalog?.[catalogIndex]) return;
        open('learn', catalogIndex);
    }

    function openForget(catalogIndex) {
        if (!deps.forgetCatalog?.[catalogIndex]) return;
        open('forget', catalogIndex);
    }

    function openSell(slotIndex) {
        const item = deps.shopInventory?.[slotIndex];
        if (!item) return;
        const unitPrice = deps.getSellUnitPrice(item.id);
        if (unitPrice == null) {
            deps.showToast('❌ 此物品無法出售');
            deps.playDeclineSound?.();
            return;
        }
        state.pending = { kind: 'sell', slotIndex };
        state.scroll = 0;
        state.layout = null;
    }

    function buildSkillContent(entry, opts = {}) {
        const textW = getShopDetailTextWidth(false);
        const { lines, meta, statSegments } = buildShopSkillDetailLines(
            deps.ctx, entry, textW, SHOP_DETAIL_FONTS.body,
        );
        const categoryLabel = entry.category === 'life' ? '生活' : '戰鬥';
        const metaLines = [`${categoryLabel} · ${meta}`];
        if (opts.metaExtra) metaLines.push(opts.metaExtra);
        else if (entry.learned) metaLines.push('狀態：已學習');
        return {
            title: entry.name,
            lines,
            statSegments,
            metaLines,
            priceLabel: '售價',
            priceAmount: entry.learned ? null : entry.price,
            primaryLabel: opts.primaryLabel ?? (entry.learned ? '已學習' : '學習'),
            primaryDisabled: opts.primaryDisabled ?? (entry.learned || deps.skillCanLearnMore === false),
        };
    }

    function buildContent() {
        if (!state.pending) return null;
        const { ctx } = deps;
        if (state.pending.kind === 'buy') {
            const entry = deps.buyCatalog[state.pending.catalogIndex];
            const info = deps.getItemInfo?.(entry?.itemId);
            if (!entry || !info) return null;
            const textW = getShopDetailTextWidth(true);
            const lines = buildShopItemDetailLines(
                ctx, info, '', textW, SHOP_DETAIL_FONTS.body,
            );
            return {
                title: info.name || `物品${entry.itemId}`,
                lines,
                statSegments: buildShopItemStatSegments(info),
                metaLines: buildShopItemMetaLines(info),
                priceLabel: '售價',
                priceAmount: entry.price,
                primaryLabel: '購買',
                itemId: entry.itemId,
            };
        }
        if (state.pending.kind === 'skill' || state.pending.kind === 'learn') {
            const catalog = state.pending.kind === 'learn' ? deps.learnCatalog : deps.skillCatalog;
            const entry = catalog?.[state.pending.catalogIndex];
            if (!entry) return null;
            return buildSkillContent(entry);
        }
        if (state.pending.kind === 'forget') {
            const entry = deps.forgetCatalog?.[state.pending.catalogIndex];
            if (!entry) return null;
            const textW = getShopDetailTextWidth(false);
            const { lines, meta, statSegments } = buildShopSkillDetailLines(
                ctx, entry, textW, SHOP_DETAIL_FONTS.body,
            );
            const lvText = entry.level != null ? `Lv.${entry.level}` : '';
            return {
                title: entry.name,
                lines,
                statSegments,
                metaLines: [
                    `${entry.category === 'life' ? '生活' : '戰鬥'} · ${meta}`,
                    lvText ? `等級 ${lvText}` : '忘記後需重新學習',
                ],
                primaryLabel: '忘記',
                primaryDisabled: false,
            };
        }
        if (state.pending.kind === 'sell') {
            const item = deps.shopInventory[state.pending.slotIndex];
            const info = deps.getItemInfo?.(item?.id);
            const unitPrice = deps.getSellUnitPrice(item?.id);
            if (!item || unitPrice == null) return null;
            const textW = getShopDetailTextWidth(true);
            const lines = buildShopItemDetailLines(
                ctx, info, '', textW, SHOP_DETAIL_FONTS.body,
            );
            return {
                title: info?.name || `物品${item.id}`,
                lines,
                statSegments: buildShopItemStatSegments(info),
                metaLines: buildShopItemMetaLines(info).concat([`持有 ×${item.count}`]),
                priceLabel: '收購價',
                priceAmount: unitPrice,
                primaryLabel: '賣出',
                itemId: item.id,
            };
        }
        return null;
    }

    function draw(hoverBtn) {
        if (!state.pending) return;
        const content = buildContent();
        if (!content) return;
        state.layout = drawShopDetailPanel(deps.ctx, deps.W, deps.H, {
            title: content.title,
            lines: content.lines,
            metaLines: content.metaLines,
            statSegments: content.statSegments,
            priceLabel: content.priceLabel,
            priceAmount: content.priceAmount,
            priceSuffix: content.priceSuffix,
            primaryLabel: content.primaryLabel,
            primaryDisabled: content.primaryDisabled,
            scrollOffset: state.scroll,
            hoverBack: hoverBtn === 'dback',
            hoverPrimary: hoverBtn === 'dprimary',
            iconDraw: content.itemId != null
                ? (ix, iy, sz) => {
                    deps.drawInvSlot(ix, iy, sz, false);
                    deps.drawItemIconInBox(content.itemId, ix, iy, sz, sz);
                }
                : null,
        }, deps.drawParchmentRect, deps.FONT);
    }

    function getScrollMax() {
        return state.layout?.layout?.scrollMax ?? 0;
    }

    function handleWheel(deltaY) {
        state.scroll = handleShopDetailWheel(deltaY, state.layout, state.scroll);
    }

    function startTouchScroll(pointerId, clientY) {
        state.touchScroll = {
            active: true,
            pointerId,
            startY: clientY,
            startOffset: state.scroll,
        };
    }

    function moveTouchScroll(pointerId, clientY) {
        const ts = state.touchScroll;
        if (!ts.active || ts.pointerId !== pointerId) return false;
        const deltaY = clientY - ts.startY;
        state.scroll = handleShopDetailDrag(deltaY, state.layout, ts.startOffset, 0.04);
        return Math.abs(deltaY) > 4;
    }

    function endTouchScroll(pointerId) {
        if (state.touchScroll.pointerId === pointerId) {
            state.touchScroll.active = false;
        }
    }

    function updateHover(px, py, hoverBtnRef) {
        if (!state.pending || !state.layout) return false;
        const hit = hitTestShopDetail(state.layout, px, py);
        if (hit === 'back') hoverBtnRef.current = 'dback';
        else if (hit === 'primary') hoverBtnRef.current = 'dprimary';
        return true;
    }

    function handleClick(px, py) {
        if (!state.pending || !state.layout) return false;
        const hit = hitTestShopDetail(state.layout, px, py);
        if (hit === 'back') {
            close();
            return true;
        }
        if (hit === 'primary') {
            const content = buildContent();
            if (content?.primaryDisabled) {
                deps.playDeclineSound?.();
                return true;
            }
            if (state.pending.kind === 'buy') {
                const idx = state.pending.catalogIndex;
                close();
                deps.openBuyConfirm(idx);
            } else if (state.pending.kind === 'skill' || state.pending.kind === 'learn') {
                const idx = state.pending.catalogIndex;
                close();
                deps.openLearnConfirm(idx);
            } else if (state.pending.kind === 'forget') {
                const idx = state.pending.catalogIndex;
                close();
                deps.openForgetConfirm?.(idx);
            } else if (state.pending.kind === 'sell') {
                const slot = state.pending.slotIndex;
                close();
                deps.openSellConfirm(slot);
            }
            return true;
        }
        return true;
    }

    function getPrimaryBtnRect() {
        return state.layout?.primaryBtn || null;
    }

    return {
        get isOpen() { return !!state.pending; },
        get scroll() { return state.scroll; },
        get touchScrollActive() { return state.touchScroll.active; },
        get detailTouchPointerId() { return state.touchScroll.pointerId; },
        close,
        openBuy,
        openSkill,
        openLearn,
        openForget,
        openSell,
        buildContent,
        getPrimaryBtnRect,
        draw,
        getScrollMax,
        handleWheel,
        startTouchScroll,
        moveTouchScroll,
        endTouchScroll,
        updateHover,
        handleClick,
    };
}
