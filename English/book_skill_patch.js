// English/book_skill_patch.js — patch BookSystem skill data for English display
(function () {
    if (window.PIKA_LANG !== 'en') return;

    function patchSkillEntry(sk) {
        if (!sk || !window.PIKA_EN) return sk;
        const EN = window.PIKA_EN;
        const catalog = sk.skillKey && EN.skills ? EN.skills[sk.skillKey] : null;
        const byZh = EN.byZh || {};

        if (catalog) {
            if (catalog.name) sk.name = catalog.name;
            if (catalog.description) sk.description = catalog.description;
        } else {
            if (sk.name && byZh[sk.name]) sk.name = byZh[sk.name];
            if (sk.description && byZh[sk.description]) sk.description = byZh[sk.description];
        }

        if (sk.skillKey === 'ml_v2_counter_stance' && sk.description && /[\u4e00-\u9fff]/.test(sk.description)) {
            const m = sk.description.match(/反擊率 \+(\d+)%.*反擊威力 (\d+)%.*持續 (\d+) 回合/);
            if (m) {
                sk.description = 'Melee skill. Counter stance: +' + m[1] + '% counter (+5%/Lv), '
                    + m[2] + '% power (+5%/Lv), lasts ' + m[3] + ' turns. MP 5 base (+5/Lv). +10 skill EXP per use.';
            }
        }

        const cs = sk.computedStats;
        if (cs) {
            ['gatherHint', 'darkRitualHint', 'healHint'].forEach(function (f) {
                if (cs[f] && typeof window.PIKA_translateLine === 'function') {
                    cs[f] = window.PIKA_translateLine(cs[f]);
                } else if (cs[f] && typeof window.tx === 'function') {
                    cs[f] = window.tx(cs[f]);
                }
            });
        }

        if (sk.meta && catalog) {
            if (catalog.name) sk.meta.name = catalog.name;
            if (catalog.description) sk.meta.description = catalog.description;
        }

        return sk;
    }

    function patchSkillList(list) {
        if (!Array.isArray(list)) return list;
        list.forEach(patchSkillEntry);
        return list;
    }

    window.installBookSkillPatch = function installBookSkillPatch() {
        var BS = window.BookSystem;
        if (!BS || BS.__pikaSkillPatch) return;
        BS.__pikaSkillPatch = true;

        var origRender = BS.renderSkillsPage;
        if (typeof origRender === 'function') {
            BS.renderSkillsPage = async function () {
                await origRender.apply(this, arguments);
                patchSkillList(this._skillsPageData);
                if (typeof window.PIKA_translateLine === 'function') {
                    document.querySelectorAll('.skill-meta-line, .skill-name, #skill-detail-overlay p').forEach(function (el) {
                        if (el && el.childNodes.length === 1 && el.childNodes[0].nodeType === 3) {
                            var t = window.PIKA_translateLine(el.textContent);
                            if (t !== el.textContent) el.textContent = t;
                        }
                    });
                }
            };
        }

        var origDetail = BS.showSkillDetail;
        if (typeof origDetail === 'function') {
            BS.showSkillDetail = function (skillKey) {
                var sk = (this._skillsPageData || []).find(function (s) { return s.skillKey === skillKey; });
                if (sk) patchSkillEntry(sk);
                origDetail.call(this, skillKey);
                var p = document.querySelector('#skill-detail-overlay p');
                if (p && typeof window.PIKA_translateLine === 'function') {
                    var lines = p.textContent.split('\n');
                    p.textContent = lines.map(function (line) { return window.PIKA_translateLine(line); }).join('\n');
                }
                var h3 = document.querySelector('#skill-detail-overlay h3');
                if (h3 && typeof window.PIKA_translateLine === 'function') {
                    h3.textContent = window.PIKA_translateLine(h3.textContent);
                }
            };
        }

        console.log('[English] book skill patch installed');
    };
})();
