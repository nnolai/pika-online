// English/api_i18n_patch.js — translate skill/quest/inventory API responses
(function () {
    if (window.PIKA_LANG !== 'en') return;

    const origFetch = window.fetch.bind(window);

    function tx(text) {
        if (!text || typeof text !== 'string') return text;
        if (typeof window.PIKA_translateLine === 'function') return window.PIKA_translateLine(text);
        return typeof window.tx === 'function' ? window.tx(text) : text;
    }

    function translateItemName(itemId, name) {
        const EN = window.PIKA_EN;
        if (!EN) return name;
        const catalog = EN.items && EN.items[String(itemId)];
        if (catalog && catalog.name) return catalog.name;
        if (name && EN.byZh && EN.byZh[name]) return EN.byZh[name];
        return tx(name);
    }

    function translateCounterStanceDescription(desc, catalog) {
        if (!desc || typeof desc !== 'string') return desc;
        const m = desc.match(/反擊率 \+(\d+)%.*反擊威力 (\d+)%.*持續 (\d+) 回合/);
        if (m) {
            return 'Melee skill. Counter stance: +' + m[1] + '% counter (+5%/Lv), '
                + m[2] + '% power (+5%/Lv), lasts ' + m[3] + ' turns. MP 5 base (+5/Lv). +10 skill EXP per use.';
        }
        return catalog && catalog.description ? catalog.description : tx(desc);
    }

    function translateComputedStats(cs) {
        if (!cs || typeof cs !== 'object') return cs;
        const hintFields = ['gatherHint', 'darkRitualHint', 'healHint'];
        for (let i = 0; i < hintFields.length; i++) {
            const f = hintFields[i];
            if (cs[f]) cs[f] = tx(cs[f]);
        }
        return cs;
    }

    function translateSkillEntry(entry) {
        if (!entry || typeof entry !== 'object') return entry;
        const EN = window.PIKA_EN;
        if (!EN) return entry;

        const key = entry.skillKey;
        const catalog = key && EN.skills ? EN.skills[key] : null;
        const byZh = EN.byZh || {};

        if (catalog && catalog.name) entry.name = catalog.name;

        if (key === 'ml_v2_counter_stance' && entry.description) {
            entry.description = translateCounterStanceDescription(entry.description, catalog);
        } else if (key === 'ml_v2_flash_strike' && catalog?.description) {
            entry.description = catalog.description;
        } else if (catalog && catalog.description) {
            entry.description = catalog.description;
        } else if (entry.description && byZh[entry.description]) {
            entry.description = byZh[entry.description];
        } else if (entry.description) {
            entry.description = tx(entry.description);
        }

        if (entry.detailLabel && byZh[entry.detailLabel]) {
            entry.detailLabel = byZh[entry.detailLabel];
        } else if (entry.detailLabel) {
            entry.detailLabel = tx(entry.detailLabel);
        }

        if (entry.computedStats) {
            entry.computedStats = translateComputedStats(entry.computedStats);
        }

        if (entry.meta && typeof entry.meta === 'object') {
            if (catalog) {
                if (catalog.name) entry.meta.name = catalog.name;
                if (catalog.description) entry.meta.description = catalog.description;
            }
        }

        return entry;
    }

    function translateSkillPayload(data) {
        if (!data || typeof data !== 'object') return data;

        if (Array.isArray(data.catalog)) {
            data.catalog = data.catalog.map(translateSkillEntry);
        }
        if (Array.isArray(data.skills)) {
            data.skills = data.skills.map(translateSkillEntry);
        }
        return data;
    }

    function translateQuestEntry(quest) {
        if (!quest || typeof quest !== 'object') return quest;
        if (quest.itemId != null && quest.itemName) {
            quest.itemName = translateItemName(quest.itemId, quest.itemName);
        } else if (quest.itemName) {
            quest.itemName = translateItemName(null, quest.itemName);
        }
        return quest;
    }

    function translateQuestPayload(data) {
        if (!data || typeof data !== 'object') return data;

        if (data.rankLabel) data.rankLabel = tx(data.rankLabel);
        if (Array.isArray(data.quests)) {
            data.quests = data.quests.map(translateQuestEntry);
        }
        return data;
    }

    function translateInventoryItem(item) {
        if (!item || typeof item !== 'object') return item;
        const id = item.id != null ? item.id : item.itemId;
        if (id != null && item.name) {
            item.name = translateItemName(id, item.name);
        }
        return item;
    }

    function translateInventoryPayload(data) {
        if (!data || typeof data !== 'object') return data;

        if (Array.isArray(data.inventory)) {
            data.inventory = data.inventory.map(translateInventoryItem);
        }
        if (Array.isArray(data.items)) {
            data.items = data.items.map(translateInventoryItem);
        }
        return data;
    }

    function shouldPatchUrl(url) {
        const u = typeof url === 'string' ? url : (url && url.url) || '';
        return u.indexOf('/shop-skills/') >= 0
            || u.indexOf('/get-skills/') >= 0
            || u.indexOf('/adventure-quest-status') >= 0
            || u.indexOf('/get-inventory') >= 0;
    }

    function translatePayload(data, url) {
        const u = typeof url === 'string' ? url : (url && url.url) || '';
        if (u.indexOf('/adventure-quest-status') >= 0) return translateQuestPayload(data);
        if (u.indexOf('/get-inventory') >= 0) return translateInventoryPayload(data);
        return translateSkillPayload(data);
    }

    window.fetch = async function (input, init) {
        const res = await origFetch(input, init);
        if (!shouldPatchUrl(input)) return res;

        try {
            const clone = res.clone();
            const data = await clone.json();
            translatePayload(data, input);
            return new Response(JSON.stringify(data), {
                status: res.status,
                statusText: res.statusText,
                headers: res.headers,
            });
        } catch (_) {
            return res;
        }
    };
})();
