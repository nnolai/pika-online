// English/i18n_composite.js — shared tx + composite + pattern translation
(function () {
    if (window.PIKA_LANG !== 'en') return;

    function lookupExact(text) {
        if (typeof text !== 'string' || !text) return text;
        const en = window.PIKA_EN;
        if (!en) return text;
        if (en.serverMessages && en.serverMessages[text]) return en.serverMessages[text];
        if (en.byZh && en.byZh[text]) return en.byZh[text];
        return text;
    }

    function applyPatterns(text) {
        const patterns = window.PIKA_EN && window.PIKA_EN.patterns;
        if (!Array.isArray(patterns)) return text;
        for (let i = 0; i < patterns.length; i++) {
            const row = patterns[i];
            if (!row || row.length < 2) continue;
            const re = new RegExp(row[0]);
            if (re.test(text)) return text.replace(re, row[1]);
        }
        return text;
    }

    function translateShopStatText(text) {
        if (!/[\u4e00-\u9fff]/.test(text)) return text;
        let out = text;
        out = out.replace(/命中 \+(\d+)–(\d+)%/g, 'Hit +$1–$2%');
        out = out.replace(/暴擊 \+(\d+)–(\d+)%/g, 'Crit +$1–$2%');
        out = out.replace(/反擊 \+(\d+)–(\d+)%/g, 'Counter +$1–$2%');
        out = out.replace(/敏捷 \+(\d+)–(\d+)/g, 'Agility +$1–$2');
        out = out.replace(/^命中 \+(\d+)–(\d+)%$/, 'Hit +$1–$2%');
        out = out.replace(/^暴擊 \+(\d+)–(\d+)%$/, 'Crit +$1–$2%');
        out = out.replace(/^反擊 \+(\d+)–(\d+)%$/, 'Counter +$1–$2%');
        out = out.replace(/^敏捷 \+(\d+)–(\d+)$/, 'Agility +$1–$2');
        out = out.replace(/^【數值】$/, '[Stats]');
        return out;
    }

    function translateSkillMetaSegments(text) {
        if (!/[\u4e00-\u9fff]/.test(text)) return text;
        let out = text;
        out = out.replace(/ · 固定傷 (\d+)/g, ' · Fixed dmg $1');
        out = out.replace(/ · 威力 (\d+)%/g, ' · Power $1%');
        out = out.replace(/ · (\d+)段（每段70%）/g, ' · $1 hits (70% each)');
        out = out.replace(/ · 反擊\+(\d+)% · 反擊威力(\d+)% · (\d+)回合/g,
            ' · Counter +$1% · Counter pwr $2% · $3 turns');
        out = out.replace(/ · 命中-(\d+)%/g, ' · Hit -$1%');
        out = out.replace(/ · 回復 (\d+) HP/g, ' · Heal $1 HP');
        out = out.replace(/ · 回復 /g, ' · Heal ');
        out = out.replace(/ · 攻擊 \+(\d+)/g, ' · ATK +$1');
        out = out.replace(/ · MP上限 \+(\d+(?:–\d+)?)/g, ' · Max MP +$1');
        out = out.replace(/ · HP上限 \+(\d+(?:–\d+)?)/g, ' · Max HP +$1');
        out = out.replace(/ · 可鑑 Lv(\d+)/g, ' · Appraise Lv$1');
        out = out.replace(/ · 冥想 \+(\d+) MP · 冷卻5分/g, ' · Meditate +$1 MP · 5 min CD');
        out = out.replace(/ · 冥想 \+(\d+) MP/g, ' · Meditate +$1 MP');
        out = out.replace(/ · 冷卻5分/g, ' · 5 min CD');
        out = out.replace(/ · map004 伐木採集/g, ' · Gather wood on map004');
        out = out.replace(/ · map004 挖礦採集/g, ' · Gather ore on map004');
        out = out.replace(/ · map004 採線採集/g, ' · Gather thread on map004');
        out = out.replace(/ · map004 獵皮採集/g, ' · Hunt fur on map004');
        out = out.replace(/ · 原地遇敵（map004）/g, ' · Trigger encounter (map004)');
        out = out.replace(/ · MP\+(\d+)\/Lv/g, ' · MP+$1/Lv');
        if (/[\u4e00-\u9fff]/.test(out)) {
            const patterned = applyPatterns(out);
            if (patterned !== out) out = patterned;
            else out = lookupExact(out);
        }
        return out;
    }

    function translateComposite(text) {
        let m;

        m = text.match(/^(⚔️|🗑️|🛒|💰|📖|🏠) (.+)$/);
        if (m) return m[1] + ' ' + lookupExact(m[2]);

        m = text.match(/^(.+)（未開放）$/);
        if (m) return lookupExact(m[1]) + lookupExact('（未開放）');

        m = text.match(/^(💚|❤️|🐾) (.+)$/);
        if (m) return m[1] + ' ' + lookupExact(m[2]);

        m = text.match(/^(生活|戰鬥) · (.+)$/);
        if (m) return lookupExact(m[1]) + ' · ' + lookupExact(m[2]);

        m = text.match(/^「(.+)」$/);
        if (m) return '「' + lookupExact(m[1]) + '」';

        m = text.match(/^類型：(生活|戰鬥)  ·  MP (\d+)$/);
        if (m) {
            const cat = m[1] === '生活' ? 'Life' : 'Battle';
            return 'Type: ' + cat + ' · MP ' + m[2];
        }

        m = text.match(/^(.+)  ·  (\d+G|已學)  ›$/);
        if (m) return lookupExact(m[1]) + '  ·  ' + lookupExact(m[2]) + '  ›';

        m = text.match(/^收集 (.+) x(\d+)$/);
        if (m) return 'Collect ' + lookupExact(m[1]) + ' x' + m[2];

        m = text.match(/^持有 (\d+) \/ 需要 (\d+)$/);
        if (m) return 'Owned ' + m[1] + ' / Need ' + m[2];

        m = text.match(/^報酬 (\d+)G  ·  \+(\d+) 聲望$/);
        if (m) return 'Reward ' + m[1] + 'G · +' + m[2] + ' fame';

        m = text.match(/^需 ([A-Z]+)級冒險家（聲望 800\+）$/);
        if (m) return 'Requires Rank ' + m[1] + ' adventurer (800+ fame)';

        m = text.match(/^需 ([A-Z]+)級冒險家$/);
        if (m) return 'Requires Rank ' + m[1] + ' adventurer';

        m = text.match(/^需([A-Z]+)級$/);
        if (m) return 'Req. ' + m[1];

        m = text.match(/^([A-Z]{1,2})級$/);
        if (m) return 'Rank ' + m[1];

        m = text.match(/^生活 · (.+)$/);
        if (m) return 'Life · ' + lookupExact(m[1]);

        m = text.match(/^戰鬥 · (.+)$/);
        if (m) return 'Battle · ' + lookupExact(m[1]);

        m = text.match(/^(👤|🐾|🎒|📊|📜|📖|👥|🏠|🧠|⚡|🤝|🏃|➕|💱|⚔️) (.+)$/);
        if (m) return m[1] + ' ' + lookupExact(m[2]);

        m = text.match(/^([A-Z]{1,2})級冒險家$/);
        if (m) return 'Rank ' + m[1] + ' Adventurer';

        m = text.match(/^售價: (\d+)G\/樽$/);
        if (m) return 'Price: ' + m[1] + 'G/barrel';

        m = text.match(/^售價: (\d+)G$/);
        if (m) return 'Price: ' + m[1] + 'G';

        m = text.match(/^收購價: (\d+)G$/);
        if (m) return 'Buyback: ' + m[1] + 'G';

        m = text.match(/^持有 ×(\d+)$/);
        if (m) return 'Owned ×' + m[1];

        m = text.match(/^聲望 (\d+)$/);
        if (m) return 'Fame ' + m[1];

        m = text.match(/^反擊率 \+(\d+)% · 反擊威力 (\d+)% · 持續 (\d+) 回合$/);
        if (m) return 'Counter +' + m[1] + '% · Counter power ' + m[2] + '% · ' + m[3] + ' turns';

        m = text.match(/^送水任務完成！獲得 (\d+)G（(.+)）$/);
        if (m) return 'Water quest complete! +' + m[1] + 'G (' + m[2] + ')';

        m = text.match(/^願意給 (.+) 一樽摩拉村井水嗎？\n（完成可獲 (\d+)G，每日一次）$/);
        if (m) return 'Give ' + m[1] + ' one bottle of Molai well water?\n(Reward ' + m[2] + 'G, once per day)';

        m = text.match(/^金幣不足，需要 (\d+)G$/);
        if (m) return 'Not enough gold, need ' + m[1] + 'G';

        return text;
    }

    window.PIKA_translateLine = function PIKA_translateLine(text) {
        if (typeof text !== 'string' || !text) return text;
        const exact = lookupExact(text);
        if (exact !== text) return exact;
        const composite = translateComposite(text);
        if (composite !== text) return composite;
        const patterned = applyPatterns(text);
        if (patterned !== text) return patterned;
        const shopStat = translateShopStatText(text);
        if (shopStat !== text) return shopStat;
        return translateSkillMetaSegments(text);
    };
})();
