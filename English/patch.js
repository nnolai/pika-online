// English/patch.js — apply English overlays after Chinese data loads
(function () {
    if (window.PIKA_LANG !== 'en' || !window.PIKA_EN) return;

    const EN = window.PIKA_EN;

    function ensureByZh(zh, en) {
        if (!zh || !en || zh === en) return;
        if (!EN.byZh) EN.byZh = {};
        EN.byZh[zh] = en;
    }

    function patchObjectFields(obj, id, catalog) {
        if (!obj || !catalog) return;
        const entry = catalog[id] || catalog[String(id)];
        if (!entry) return;
        if (entry.name) obj.name = entry.name;
        if (entry.description) obj.description = entry.description;
        if (entry.race) obj.race = entry.race;
    }

    function patchByZhOnObject(obj, fields) {
        if (!EN.byZh || !obj) return;
        for (let i = 0; i < fields.length; i++) {
            const f = fields[i];
            const zh = obj[f];
            if (zh && EN.byZh[zh]) obj[f] = EN.byZh[zh];
        }
    }

    function syncSkillByZh() {
        if (!EN.skills) return;
        Object.keys(EN.skills).forEach(function (key) {
            const sk = EN.skills[key];
            if (sk && sk.from && sk.name) ensureByZh(sk.from, sk.name);
            if (sk && sk.descFrom && sk.description) ensureByZh(sk.descFrom, sk.description);
        });
        if (EN.skillNames) {
            Object.keys(EN.skillNames).forEach(function (zh) {
                ensureByZh(zh, EN.skillNames[zh]);
            });
        }
    }

    function syncMonsterByZh() {
        if (!EN.monsters) return;
        Object.keys(EN.monsters).forEach(function (key) {
            const entry = EN.monsters[key];
            if (!entry) return;
            if (entry.from && entry.name) ensureByZh(entry.from, entry.name);
            if (entry.raceFrom && entry.race) ensureByZh(entry.raceFrom, entry.race);
        });
    }

    function patchPlayerSkills() {
        const list = window.playerSkills;
        if (!Array.isArray(list) || !EN.skills) return;
        list.forEach(function (sk) {
            if (!sk || !sk.skillKey) return;
            patchObjectFields(sk, sk.skillKey, EN.skills);
            if (sk.meta) patchObjectFields(sk.meta, sk.skillKey, EN.skills);
            patchByZhOnObject(sk, ['name', 'description']);
            if (sk.meta) patchByZhOnObject(sk.meta, ['name', 'description']);
        });
    }

    window.applyEnglishPatch = function applyEnglishPatch() {
        syncSkillByZh();
        syncMonsterByZh();

        const db = window.ITEM_DATABASE;
        if (db && EN.items) {
            Object.keys(db).forEach(function (id) {
                const entry = EN.items[id];
                if (entry && entry.from && entry.name) ensureByZh(entry.from, entry.name);
                if (entry && entry.descFrom && entry.description) ensureByZh(entry.descFrom, entry.description);
                patchObjectFields(db[id], id, EN.items);
            });
        }

        if (window.WEAPON_CLASS_META && EN.weaponMastery) {
            Object.keys(window.WEAPON_CLASS_META).forEach(function (k) {
                const m = EN.weaponMastery[k];
                if (m) window.WEAPON_CLASS_META[k].masteryName = m;
            });
        }

        if (window.SKILL_DATABASE && EN.skills) {
            Object.keys(window.SKILL_DATABASE).forEach(function (key) {
                patchObjectFields(window.SKILL_DATABASE[key], key, EN.skills);
            });
        }

        const monsterSources = [window.MonsterDB, window.__MONSTER_DB__];
        monsterSources.forEach(function (src) {
            if (!src || !EN.monsters) return;
            Object.keys(src).forEach(function (key) {
                const m = src[key];
                const entry = EN.monsters[key] || EN.monsters[m && m.id];
                if (entry) {
                    const origName = m.name;
                    if (entry.from) ensureByZh(entry.from, entry.name);
                    else if (origName && entry.name) ensureByZh(origName, entry.name);
                    if (entry.name) m.name = entry.name;
                    if (entry.race) {
                        const origRace = m.race;
                        if (entry.raceFrom) ensureByZh(entry.raceFrom, entry.race);
                        else if (origRace) ensureByZh(origRace, entry.race);
                        m.race = entry.race;
                    }
                } else {
                    patchByZhOnObject(m, ['name', 'race']);
                }
            });
        });

        if (window.__PIKA_NPCS__ && EN.npcs) {
            window.__PIKA_NPCS__.forEach(function (npc) {
                const origId = npc.id;
                const entry = EN.npcs[origId];
                if (!entry) {
                    patchByZhOnObject(npc, ['id']);
                    if (npc.lines) {
                        npc.lines = npc.lines.map(function (line) {
                            return EN.byZh[line] || line;
                        });
                    }
                    return;
                }
                if (entry.id) {
                    ensureByZh(origId, entry.id);
                    npc.id = entry.id;
                }
                if (entry.lines && entry.lines.length) npc.lines = entry.lines.slice();
                else if (npc.lines) {
                    npc.lines = npc.lines.map(function (line) {
                        return EN.byZh[line] || line;
                    });
                }
            });
        }

        if (EN.hud && EN.hud.defaultMap) {
            const loc = document.getElementById('map-location');
            if (loc && (loc.textContent === '摩拉村' || loc.textContent === 'Molai Village')) {
                loc.textContent = EN.hud.defaultMap;
            }
        }

        patchPlayerSkills();

        if (typeof window.installItemInfoBridge === 'function') {
            window.installItemInfoBridge();
        }

        console.log('[English] patch applied');
    };

    let patchRuns = 0;
    function scheduleRepatch() {
        window.applyEnglishPatch();
        patchRuns++;
        if (patchRuns < 20) setTimeout(scheduleRepatch, 1500);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            scheduleRepatch();
        });
    } else {
        scheduleRepatch();
    }
})();
