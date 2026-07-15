// shop/consign_shared.js — 寄賣／自由買賣共用規則與格式

export const CONSIGN_MAX_SLOTS = 10;
export const CONSIGN_FEE_RATE = 0.1;
export const CONSIGN_API = '/shop-consign';

export function consignFee(price) {
    return Math.ceil(Math.max(1, Number(price) || 1) * CONSIGN_FEE_RATE);
}

/** @param {string} shopType @param {number|string} itemId @param {(id:any)=>any} getItemInfo */
export function isConsignableItem(shopType, itemId, getItemInfo) {
    const info = getItemInfo?.(itemId);
    if (!info || info.tradable === false) return false;
    if (shopType === 'weapon') return info.type === 'weapon';
    if (shopType === 'armor') return info.type === 'armor';
    if (shopType === 'grocery') return info.type === 'material';
    if (shopType === 'item') {
        if (info.type === 'capture_ball') return true;
        if (info.type === 'consumable') {
            const eff = info.effect || {};
            return eff.hp != null || eff.mp != null;
        }
        return false;
    }
    return false;
}

export function consignRejectToast(shopType) {
    if (shopType === 'weapon') return '❌ 只可寄賣武器';
    if (shopType === 'armor') return '❌ 只可寄賣防具';
    if (shopType === 'grocery') return '❌ 只可寄賣材料';
    if (shopType === 'item') return '❌ 只可寄賣藥水或封印球';
    return '❌ 此物品不可寄賣';
}

export function formatRemainingTime(remainingMs) {
    const ms = Math.max(0, Number(remainingMs) || 0);
    if (ms <= 0) return '已過期';
    const totalMin = Math.floor(ms / 60000);
    const days = Math.floor(totalMin / (60 * 24));
    const hours = Math.floor((totalMin % (60 * 24)) / 60);
    const mins = totalMin % 60;
    if (days > 0) return hours > 0 ? `剩 ${days}日${hours}時` : `剩 ${days}日`;
    if (hours > 0) return mins > 0 ? `剩 ${hours}時${mins}分` : `剩 ${hours}時`;
    return `剩 ${Math.max(1, mins)}分`;
}

export function sortMarketListings(listings) {
    return [...(listings || [])].sort((a, b) => {
        const ae = a.expiresAt ? new Date(a.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
        const be = b.expiresAt ? new Date(b.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
        return ae - be;
    });
}

export function listingRemainingMs(entry) {
    if (entry?.remainingMs != null) return Number(entry.remainingMs);
    if (!entry?.expiresAt) return 0;
    return Math.max(0, new Date(entry.expiresAt).getTime() - Date.now());
}
