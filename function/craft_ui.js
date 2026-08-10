// craft_ui.js — 武器／防具製作拖放介面（內嵌 WeaponCraftConfig / ArmorCraftConfig，與 skill/*_craft_config.js 同步）

(function () {
    const nativeAlert = window.alert.bind(window);
    function alert(msg) {
        if (typeof window.toast === 'function') {
            const s = String(msg ?? '');
            const tone = /失敗|無法|不足|錯誤|連線|不能|沒有|請先|需要|未知|未載入/.test(s)
                ? 'error'
                : /成功|完成|獲得/.test(s)
                    ? 'ok'
                    : undefined;
            window.toast(s, tone ? { tone } : undefined);
            return;
        }
        nativeAlert(msg);
    }

    // 內嵌鍛造配方（避免 NAS 未上傳 skill/ 子目錄時客戶端缺設定）
    function buildEmbeddedWeaponCraftConfig() {
        const CRAFT_BASE = { sword: 400, axe: 410, spear: 420, bow: 430 };
        const CRAFT_SKILL_MAP = {
            life_craft_sword: 'sword',
            life_craft_axe: 'axe',
            life_craft_spear: 'spear',
            life_craft_bow: 'bow',
        };
        function getWoodItemId(tier) { return 300 + tier; }
        function getOreItemId(tier) { return 310 + tier; }
        function getCraftRecipe(tier, getItemName) {
            const t = Math.max(1, Math.min(10, parseInt(tier, 10) || 1));
            const materials = [
                { itemId: getWoodItemId(t), qty: 5 },
                { itemId: getOreItemId(t), qty: 5 },
            ];
            if (t >= 2) {
                materials.push({ itemId: getWoodItemId(t - 1), qty: 2 });
                materials.push({ itemId: getOreItemId(t - 1), qty: 2 });
            }
            if (typeof getItemName === 'function') {
                materials.forEach((m) => {
                    m.label = getItemName(m.itemId) || ('物品' + m.itemId);
                });
            }
            return { tier: t, materials, mpCost: 20 * t };
        }
        function getCraftOutputItemId(craftClass, tier) {
            const base = CRAFT_BASE[craftClass];
            if (!base) return null;
            const t = Math.max(1, Math.min(10, parseInt(tier, 10) || 1));
            return base + t;
        }
        function getCraftClassForSkill(skillKey) {
            return CRAFT_SKILL_MAP[skillKey] || null;
        }
        function computeCraftSkillExp(skillLv, weaponTier) {
            const diff = (skillLv || 1) - (weaponTier || 1);
            return diff >= 0 ? Math.max(5, 20 - 5 * diff) : 5;
        }
        function formatRecipeSummary(recipe) {
            if (!recipe?.materials?.length) return '';
            const parts = recipe.materials.map((m) => (m.label || ('#' + m.itemId)) + '×' + m.qty);
            parts.push('MP ' + recipe.mpCost);
            return parts.join('、');
        }
        function formatRecipeDetailLines(getItemName) {
            const lines = [];
            for (let t = 1; t <= 3; t++) {
                const r = getCraftRecipe(t, getItemName);
                lines.push('LV' + t + '：' + formatRecipeSummary(r));
            }
            lines.push('LV4–10 依此類推（5×T級木礦 + 2×(T-1)級木礦，MP 20×T）');
            return lines.join('\n');
        }
        return {
            CRAFT_BASE,
            CRAFT_SKILL_MAP,
            getWoodItemId,
            getOreItemId,
            getCraftRecipe,
            getCraftOutputItemId,
            getCraftClassForSkill,
            computeCraftSkillExp,
            formatRecipeSummary,
            formatRecipeDetailLines,
        };
    }

    const embeddedWeaponCraftConfig = buildEmbeddedWeaponCraftConfig();
    if (typeof window !== 'undefined' && !window.WeaponCraftConfig) {
        window.WeaponCraftConfig = embeddedWeaponCraftConfig;
    }

    function buildEmbeddedArmorCraftConfig() {
        const CRAFT_BASE = { body: 450, feet: 460, head: 470, mage_head: 480 };
        const CRAFT_SKILL_MAP = {
            life_craft_body: 'body',
            life_craft_feet: 'feet',
            life_craft_head: 'head',
            life_craft_mage_head: 'mage_head',
        };
        function getWoodItemId(tier) { return 300 + tier; }
        function getOreItemId(tier) { return 310 + tier; }
        function getFurItemId(tier) { return 320 + tier; }
        function getThreadItemId(tier) { return 330 + tier; }
        function clampTier(tier) { return Math.max(1, Math.min(10, parseInt(tier, 10) || 1)); }
        function labelMaterials(materials, getItemName) {
            if (typeof getItemName === 'function') {
                materials.forEach((m) => {
                    m.label = getItemName(m.itemId) || ('物品' + m.itemId);
                });
            }
            return materials;
        }
        function getBodyRecipe(t) {
            if (t === 1) {
                return [
                    { itemId: getThreadItemId(1), qty: 5 },
                    { itemId: getFurItemId(1), qty: 5 },
                ];
            }
            return [
                { itemId: getThreadItemId(t - 1), qty: 2 },
                { itemId: getFurItemId(t - 1), qty: 2 },
                { itemId: getThreadItemId(t), qty: 5 },
                { itemId: getFurItemId(t), qty: 5 },
            ];
        }
        function getFeetRecipe(t) {
            if (t === 1) return getBodyRecipe(1);
            return [
                { itemId: getWoodItemId(t - 1), qty: 2 },
                { itemId: getOreItemId(t - 1), qty: 2 },
                { itemId: getThreadItemId(t), qty: 5 },
                { itemId: getFurItemId(t), qty: 5 },
            ];
        }
        function getHeadRecipe(t) {
            if (t === 1) return getBodyRecipe(1);
            return [
                { itemId: getWoodItemId(t), qty: 4 },
                { itemId: getThreadItemId(t), qty: 5 },
                { itemId: getFurItemId(t), qty: 5 },
            ];
        }
        function getMageHeadRecipe(t) {
            if (t === 1) return getBodyRecipe(1);
            return [
                { itemId: getOreItemId(t), qty: 4 },
                { itemId: getThreadItemId(t), qty: 5 },
                { itemId: getFurItemId(t), qty: 5 },
            ];
        }
        const RECIPE_BUILDERS = {
            body: getBodyRecipe,
            feet: getFeetRecipe,
            head: getHeadRecipe,
            mage_head: getMageHeadRecipe,
        };
        function getCraftRecipe(craftClass, tier, getItemName) {
            const t = clampTier(tier);
            const builder = RECIPE_BUILDERS[craftClass];
            if (!builder) return { tier: t, materials: [], mpCost: 20 * t };
            return { tier: t, materials: labelMaterials(builder(t), getItemName), mpCost: 20 * t };
        }
        function getCraftOutputItemId(craftClass, tier) {
            const base = CRAFT_BASE[craftClass];
            if (!base) return null;
            return base + clampTier(tier);
        }
        function getCraftClassForSkill(skillKey) {
            return CRAFT_SKILL_MAP[skillKey] || null;
        }
        function computeCraftSkillExp(skillLv, armorTier) {
            const diff = (skillLv || 1) - (armorTier || 1);
            return diff >= 0 ? Math.max(5, 20 - 5 * diff) : 5;
        }
        function formatRecipeSummary(recipe) {
            if (!recipe?.materials?.length) return '';
            const parts = recipe.materials.map((m) => (m.label || ('#' + m.itemId)) + '×' + m.qty);
            parts.push('MP ' + recipe.mpCost);
            return parts.join('、');
        }
        const EXTRAPOLATION_NOTES = {
            body: 'LV5–10 依此類推（2×(T-1)線皮 + 5×T線 + 5×T皮，MP 20×T）',
            feet: 'LV5–10 依此類推（2×(T-1)木礦 + 5×T線 + 5×T皮，MP 20×T）',
            head: 'LV5–10 依此類推（4×T木 + 5×T線 + 5×T皮，MP 20×T）',
            mage_head: 'LV5–10 依此類推（4×T礦 + 5×T線 + 5×T皮，MP 20×T）',
        };
        function formatRecipeDetailLines(craftClass, getItemName) {
            const lines = [];
            for (let t = 1; t <= 4; t++) {
                const r = getCraftRecipe(craftClass, t, getItemName);
                lines.push('LV' + t + '：' + formatRecipeSummary(r));
            }
            lines.push(EXTRAPOLATION_NOTES[craftClass] || 'LV5–10 依此類推（MP 20×T）');
            return lines.join('\n');
        }
        return {
            CRAFT_BASE,
            CRAFT_SKILL_MAP,
            getWoodItemId,
            getOreItemId,
            getFurItemId,
            getThreadItemId,
            getCraftRecipe,
            getCraftOutputItemId,
            getCraftClassForSkill,
            computeCraftSkillExp,
            formatRecipeSummary,
            formatRecipeDetailLines,
        };
    }

    const embeddedArmorCraftConfig = buildEmbeddedArmorCraftConfig();
    if (typeof window !== 'undefined' && !window.ArmorCraftConfig) {
        window.ArmorCraftConfig = embeddedArmorCraftConfig;
    }

    function buildEmbeddedPotionCraftConfig() {
        const CRAFT_BASE = { hp_potion: 500, mp_potion: 510 };
        const CRAFT_SKILL_MAP = {
            life_craft_hp_potion: 'hp_potion',
            life_craft_mp_potion: 'mp_potion',
        };
        const HP_IMPRINT_ID = 251;
        const MP_IMPRINT_ID = 202;
        const MP_COST = 10;
        function getHpPotionMaterialId(tier) {
            const t = Math.max(1, Math.min(10, parseInt(tier, 10) || 1));
            if (t === 1) return 3;
            if (t === 2) return 32;
            return 500 + t - 1;
        }
        function getMpPotionMaterialId(tier) {
            const t = Math.max(1, Math.min(10, parseInt(tier, 10) || 1));
            if (t === 1) return 3;
            if (t === 2) return 33;
            return 510 + t - 1;
        }
        function getImprintId(craftClass) {
            return craftClass === 'mp_potion' ? MP_IMPRINT_ID : HP_IMPRINT_ID;
        }
        function getCraftRecipe(craftClass, tier, getItemName) {
            const cls = craftClass === 'mp_potion' ? 'mp_potion' : 'hp_potion';
            const t = Math.max(1, Math.min(10, parseInt(tier, 10) || 1));
            const matId = cls === 'mp_potion' ? getMpPotionMaterialId(t) : getHpPotionMaterialId(t);
            const materials = [
                { itemId: matId, qty: 1 },
                { itemId: getImprintId(cls), qty: 1 },
            ];
            if (typeof getItemName === 'function') {
                materials.forEach((m) => {
                    m.label = getItemName(m.itemId) || ('物品' + m.itemId);
                });
            }
            return { tier: t, materials, mpCost: MP_COST };
        }
        function getCraftOutputItemId(craftClass, tier) {
            const base = CRAFT_BASE[craftClass];
            if (!base) return null;
            const t = Math.max(1, Math.min(10, parseInt(tier, 10) || 1));
            return base + t;
        }
        function getCraftClassForSkill(skillKey) {
            return CRAFT_SKILL_MAP[skillKey] || null;
        }
        function computePotionCraftSkillExp(skillLv, tier) {
            const diff = (skillLv || 1) - (tier || 1);
            if (diff <= 0) return 10;
            if (diff === 1) return 5;
            return 0;
        }
        function formatRecipeSummary(recipe) {
            if (!recipe?.materials?.length) return '';
            const parts = recipe.materials.map((m) => (m.label || ('#' + m.itemId)) + '×' + m.qty);
            parts.push('MP ' + recipe.mpCost);
            return parts.join('、');
        }
        function formatRecipeDetailLines(craftClass, getItemName) {
            const lines = [];
            for (let t = 1; t <= 3; t++) {
                const r = getCraftRecipe(craftClass, t, getItemName);
                lines.push('LV' + t + '：' + formatRecipeSummary(r));
            }
            if (craftClass === 'hp_potion') {
                lines.push('LV4–10：上一級體力藥×1 + 妖草曼陀羅印記×1，MP 10');
            } else {
                lines.push('LV4–10：上一級魔力藥×1 + 妖嬈曼陀羅印記×1，MP 10');
            }
            lines.push('技能 EXP：同級 +10、低一級 +5、低兩級 +0');
            return lines.join('\n');
        }
        return {
            CRAFT_BASE,
            CRAFT_SKILL_MAP,
            MP_COST,
            getCraftRecipe,
            getCraftOutputItemId,
            getCraftClassForSkill,
            computePotionCraftSkillExp,
            formatRecipeSummary,
            formatRecipeDetailLines,
        };
    }

    const embeddedPotionCraftConfig = buildEmbeddedPotionCraftConfig();
    if (typeof window !== 'undefined' && !window.PotionCraftConfig) {
        window.PotionCraftConfig = embeddedPotionCraftConfig;
    }

    const STYLE_ID = 'craft-ui-styles';

    function ensureStyles() {
        let style = document.getElementById(STYLE_ID);
        if (!style) {
            style = document.createElement('style');
            style.id = STYLE_ID;
            document.head.appendChild(style);
        }
        style.textContent = `
            .craft-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.55); z-index: 18000; display: flex; align-items: center; justify-content: center; }
            .craft-panel { background: linear-gradient(to bottom, #f5e6d3, #e8d4b8); border: 2px solid #8a6f48; border-radius: 10px; width: min(420px, 94vw); max-height: 90vh; overflow-y: auto; padding: 12px; box-shadow: 0 8px 24px rgba(0,0,0,0.35); color: #3d2514; font-size: 12px; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
            .craft-title { font-weight: bold; font-size: 15px; text-align: center; margin-bottom: 8px; }
            .craft-tier-row { display: flex; flex-wrap: wrap; gap: 4px; justify-content: center; margin: 8px 0; }
            .craft-tier-btn { min-width: 34px; padding: 4px 6px; border: 1px solid #8a6f48; border-radius: 4px; background: #f2ded1; cursor: pointer; font-weight: bold; font-size: 11px; }
            .craft-tier-btn.active { background: #e67e22; color: #fff; border-color: #b15b00; }
            .craft-mat-row { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin: 10px 0; }
            .craft-mat-slot { width: 72px; min-height: 78px; border: 1.5px dashed #8a6f48; border-radius: 6px; background: rgba(255,255,255,0.35); display: flex; flex-direction: column; align-items: center; justify-content: flex-start; padding: 4px 2px; cursor: pointer; touch-action: none; position: relative; }
            .craft-mat-slot.filled { border-style: solid; background: rgba(255,255,255,0.55); }
            .craft-mat-slot.drag-over { border-color: #e67e22; box-shadow: 0 0 6px rgba(230,126,34,0.6); }
            .craft-mat-slot .craft-slot-icon { pointer-events: none; }
            .craft-mat-slot .craft-slot-label { font-size: 8px; text-align: center; line-height: 1.2; margin-top: 2px; color: #5d4037; pointer-events: none; }
            .craft-mat-slot .craft-slot-qty { font-size: 9px; font-weight: bold; color: #1a5276; pointer-events: none; }
            .craft-preview { background: rgba(138,111,72,0.12); border: 1px solid rgba(138,111,72,0.35); border-radius: 6px; padding: 8px; margin: 8px 0; font-size: 11px; line-height: 1.5; }
            .craft-inv-title { font-size: 11px; font-weight: bold; margin: 8px 0 4px; color: #4a3b2c; }
            .craft-inv-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; background: #c4b195; padding: 6px; border-radius: 6px; border: 1.5px solid #8a6f48; }
            .craft-inv-slot { width: 44px; height: 44px; background: linear-gradient(to bottom, rgba(195,180,150,0.55), rgba(220,205,180,0.65)); border: 1px solid rgba(80,60,40,0.4); border-radius: 5px; position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer; touch-action: none; }
            .craft-inv-slot.dragging { opacity: 0.35; border: 2px dashed #e67e22; }
            .craft-inv-slot canvas { pointer-events: none; }
            .craft-actions { display: flex; gap: 8px; justify-content: center; margin-top: 10px; }
            .craft-btn { padding: 8px 16px; border-radius: 6px; border: 1.5px solid #8a6f48; font-weight: bold; cursor: pointer; font-size: 12px; }
            .craft-btn-primary { background: linear-gradient(to bottom, #3498db, #2980b9); color: #fff; }
            .craft-btn-primary:disabled { opacity: 0.45; cursor: not-allowed; }
            .craft-btn-close { background: #f2ded1; color: #3d2514; }
            .craft-mp-warn { color: #c0392b; font-weight: bold; }
            .drag-proxy { position: fixed; pointer-events: none; z-index: 20000; width: 40px; height: 40px; opacity: 0.9; transform: scale(1.15); transition: none; filter: drop-shadow(0 2px 6px rgba(0,0,0,0.3)); }
        `;
    }

    function getClientBuildLabel() {
        try {
            const meta = document.querySelector('meta[name="pika-client-build"]');
            if (meta && meta.content) return meta.content;
        } catch (_) {}
        return window.__PIKA_BUILD__ || 'unknown';
    }

    function getItemName(itemId) {
        const db = window.ITEM_DATABASE;
        if (!db) return '物品' + itemId;
        const d = db[String(itemId)];
        return (d && d.name) || ('物品' + itemId);
    }

    function resolveCraftKind(skillKey) {
        const wCfg = window.WeaponCraftConfig || embeddedWeaponCraftConfig;
        if (wCfg.getCraftClassForSkill(skillKey)) return 'weapon';
        const aCfg = window.ArmorCraftConfig || embeddedArmorCraftConfig;
        if (aCfg.getCraftClassForSkill(skillKey)) return 'armor';
        const pCfg = window.PotionCraftConfig || embeddedPotionCraftConfig;
        if (pCfg.getCraftClassForSkill(skillKey)) return 'potion';
        return null;
    }

    function isCraftMaterial(dbData, itemId) {
        const id = Number(itemId);
        if (id === 3 || id === 32 || id === 33 || id === 251 || id === 202) return true;
        if (id >= 501 && id <= 519) return true;
        if (id >= 511 && id <= 519) return true;
        if (id >= 301 && id <= 310) return true;
        if (id >= 311 && id <= 320) return true;
        if (id >= 321 && id <= 330) return true;
        if (id >= 331 && id <= 340) return true;
        return !!(dbData && dbData.type === 'material' &&
            (dbData.subType === 'wood' || dbData.subType === 'ore' ||
             dbData.subType === 'fur' || dbData.subType === 'thread'));
    }

    const CraftUI = {
        overlay: null,
        skillKey: null,
        skillName: '',
        skillLv: 1,
        craftKind: 'weapon',
        tier: 1,
        slots: [],
        drag: null,
        _dragJustEnded: false,

        getCfg: function () {
            if (this.craftKind === 'armor') {
                return window.ArmorCraftConfig || embeddedArmorCraftConfig;
            }
            if (this.craftKind === 'potion') {
                return window.PotionCraftConfig || embeddedPotionCraftConfig;
            }
            return window.WeaponCraftConfig || embeddedWeaponCraftConfig;
        },

        getCraftClass: function () {
            return this.getCfg().getCraftClassForSkill(this.skillKey);
        },

        refreshSkillLevel: function () {
            const sk = (window.playerSkills || []).find((s) => s.skillKey === this.skillKey)
                || (BookSystem._skillsPageData || []).find((s) => s.skillKey === this.skillKey);
            if (sk) this.skillLv = sk.level || 1;
        },

        getMaxCraftTier: function () {
            return Math.min(10, Math.max(1, this.skillLv || 1));
        },

        buildRecipe: function () {
            const cfg = this.getCfg();
            const craftClass = this.getCraftClass();
            if (this.craftKind === 'armor' || this.craftKind === 'potion') {
                return cfg.getCraftRecipe(craftClass, this.tier, getItemName);
            }
            return cfg.getCraftRecipe(this.tier, getItemName);
        },

        open: async function (skillKey) {
            const craftKind = resolveCraftKind(skillKey);
            if (!craftKind) return alert('未知的製作技能');
            this.craftKind = craftKind;
            const cfg = this.getCfg();
            if (!cfg) return alert('製作設定載入失敗，請重新整理（build ' + getClientBuildLabel() + '）');
            const craftClass = cfg.getCraftClassForSkill(skillKey);
            if (!craftClass) return alert('未知的製作技能');

            const sk = (window.playerSkills || []).find((s) => s.skillKey === skillKey)
                || (BookSystem._skillsPageData || []).find((s) => s.skillKey === skillKey);
            this.skillKey = skillKey;
            this.skillName = sk?.name || skillKey;
            this.skillLv = sk?.level || 1;
            this.tier = 1;
            this.initSlots();

            ensureStyles();
            this.close(false);
            if (typeof window.setCraftMode === 'function') window.setCraftMode(true);

            const overlay = document.createElement('div');
            overlay.className = 'craft-overlay';
            overlay.id = 'craft-ui-overlay';
            overlay.innerHTML = '<div class="craft-panel" style="text-align:center;padding:40px;">正在讀取背包…</div>';
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) this.close();
            });
            document.body.appendChild(overlay);
            this.overlay = overlay;

            const bookOverlay = document.getElementById('book-overlay');
            if (bookOverlay) bookOverlay.style.display = 'none';

            if (typeof BookSystem !== 'undefined' && typeof BookSystem.loadPlayerInventoryFromServer === 'function') {
                const invLoad = await BookSystem.loadPlayerInventoryFromServer();
                if (!invLoad.success) {
                    alert(invLoad.message || '載入背包失敗');
                    this.close();
                    return;
                }
            }

            this.render();
        },

        close: function (clearMode) {
            if (clearMode !== false && typeof window.setCraftMode === 'function') {
                window.setCraftMode(false);
            }
            this.unbindDragListeners();
            if (this.overlay) {
                this.overlay.remove();
                this.overlay = null;
            }
        },

        initSlots: function () {
            const recipe = this.buildRecipe();
            this.slots = recipe.materials.map((m) => ({
                itemId: m.itemId,
                qty: m.qty,
                label: m.label || getItemName(m.itemId),
                placed: null,
            }));
        },

        getRecipe: function () {
            return this.buildRecipe();
        },

        getOutputItemId: function () {
            const craftClass = this.getCraftClass();
            return this.getCfg().getCraftOutputItemId(craftClass, this.tier);
        },

        getMaterialInvEntries: function () {
            const inv = window.playerInventory || [];
            const db = window.ITEM_DATABASE || {};
            const entries = [];
            inv.forEach((item, index) => {
                if (!item || item.id == null) return;
                const rawCount = item.count;
                const qty = rawCount == null ? 1 : Number(rawCount);
                if (rawCount != null && (!Number.isFinite(qty) || qty <= 0)) return;
                const effectiveQty = qty > 0 ? qty : 1;
                const dbData = db[String(item.id)];
                if (!isCraftMaterial(dbData, item.id)) return;
                entries.push({ index, item, dbData, qty: effectiveQty });
            });
            return entries;
        },

        slotFilledQty: function (slotIndex) {
            return this.slots[slotIndex]?.placed?.qty || 0;
        },

        getPlayerMp: function () {
            return Math.max(0, Number(window.player?.mp ?? 0));
        },

        materialsReady: function () {
            return this.slots.every((s) => s.placed && s.placed.qty >= s.qty);
        },

        getCraftBlockReason: function () {
            this.refreshSkillLevel();
            const maxTier = this.getMaxCraftTier();
            if (this.tier > maxTier) {
                const targetLabel = this.craftKind === 'armor' ? '裝備'
                    : (this.craftKind === 'potion' ? '藥水' : '武器');
                return '製作技能需達 LV' + this.tier + ' 才能製作 LV' + this.tier + ' ' + targetLabel;
            }
            const recipe = this.getRecipe();
            const curMp = this.getPlayerMp();
            if (!this.materialsReady()) return '請放滿所需材料';
            if (curMp < recipe.mpCost) {
                return 'MP 不足！需要 ' + recipe.mpCost + '，目前 ' + curMp;
            }
            return null;
        },

        canCraft: function () {
            return !this.getCraftBlockReason();
        },

        render: function () {
            if (!this.overlay) return;
            this.refreshSkillLevel();
            const maxTier = this.getMaxCraftTier();
            if (this.tier > maxTier) this.tier = maxTier;
            const cfg = this.getCfg();
            const recipe = this.getRecipe();
            const outputId = this.getOutputItemId();
            const outDb = window.ITEM_DATABASE && window.ITEM_DATABASE[String(outputId)];
            const previewStats = window.WeaponInstanceStats
                ? window.WeaponInstanceStats.formatStatsRangePreview(outDb)
                : '';
            const expGain = this.craftKind === 'potion'
                ? cfg.computePotionCraftSkillExp(this.skillLv, this.tier)
                : cfg.computeCraftSkillExp(this.skillLv, this.tier);
            const needLine = cfg.formatRecipeSummary(recipe);
            const curMp = this.getPlayerMp();
            const maxMp = Math.max(0, Number(window.player?.maxMp ?? curMp));
            const mpOk = curMp >= recipe.mpCost;
            const mpLineClass = mpOk ? '' : ' craft-mp-warn';
            const tierLabel = this.craftKind === 'armor' ? '選擇裝備等級'
                : (this.craftKind === 'potion' ? '選擇藥水等級' : '選擇武器等級');
            const defaultTarget = this.craftKind === 'armor' ? ('裝備 LV' + this.tier)
                : (this.craftKind === 'potion' ? ('藥水 Lv' + this.tier) : ('武器 LV' + this.tier));
            const emptyInvMsg = this.craftKind === 'potion'
                ? '背包沒有藥水／印記材料'
                : '背包沒有木／礦／皮／線材料';
            const titleIcon = this.craftKind === 'potion' ? '🧪' : '🔨';

            let tierBtns = '';
            for (let t = 1; t <= maxTier; t++) {
                tierBtns += '<button type="button" class="craft-tier-btn' + (t === this.tier ? ' active' : '') +
                    '" data-tier="' + t + '">LV' + t + '</button>';
            }

            let matSlots = '';
            this.slots.forEach((s, i) => {
                const filled = s.placed && s.placed.qty >= s.qty;
                const q = s.placed ? s.placed.qty : 0;
                matSlots += '<div class="craft-mat-slot' + (filled ? ' filled' : '') + '" data-slot="' + i + '">' +
                    '<div class="craft-slot-icon" id="craft-slot-icon-' + i + '"></div>' +
                    '<div class="craft-slot-label">' + s.label + '</div>' +
                    '<div class="craft-slot-qty">' + q + '/' + s.qty + '</div></div>';
            });

            let invHtml = '';
            this.getMaterialInvEntries().forEach((ent) => {
                invHtml += '<div class="craft-inv-slot" data-inv="' + ent.index + '" id="craft-inv-' + ent.index + '"></div>';
            });
            if (!invHtml) invHtml = '<div style="grid-column:1/-1;text-align:center;padding:8px;color:#666;">' + emptyInvMsg + '</div>';

            this.overlay.innerHTML =
                '<div class="craft-panel" onclick="event.stopPropagation()">' +
                    '<div class="craft-title">' + titleIcon + ' ' + this.skillName + ' <span style="font-size:12px;">Lv.' + this.skillLv + '</span></div>' +
                    '<div style="text-align:center;font-size:10px;color:#5d4037;">' + tierLabel + '</div>' +
                    '<div class="craft-tier-row">' + tierBtns + '</div>' +
                    '<div class="craft-mat-row">' + matSlots + '</div>' +
                    '<div class="craft-preview">' +
                        '<div><b>目標：</b>' + (outDb?.name || defaultTarget) + '</div>' +
                        (previewStats ? '<div>' + previewStats + '</div>' : '') +
                        '<div><b>需要：</b>' + needLine + '</div>' +
                        '<div class="' + mpLineClass.trim() + '"><b>MP：</b>' + curMp + '/' + maxMp +
                            '（消耗 ' + recipe.mpCost + '）' + (mpOk ? '' : ' — MP 不足') + '</div>' +
                        '<div><b>預估 EXP：</b>+' + expGain + '</div>' +
                    '</div>' +
                    '<div class="craft-inv-title">背包素材（拖入上方槽位）</div>' +
                    '<div class="craft-inv-grid">' + invHtml + '</div>' +
                    '<div class="craft-actions">' +
                        '<button type="button" class="craft-btn craft-btn-primary" id="craft-submit-btn"' +
                            (this.materialsReady() ? '' : ' disabled') + '>製作</button>' +
                        '<button type="button" class="craft-btn craft-btn-close" id="craft-close-btn">關閉</button>' +
                    '</div>' +
                '</div>';

            this.drawIcons();
            this.overlay.querySelectorAll('.craft-tier-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const t = parseInt(btn.dataset.tier, 10);
                    if (t === this.tier) return;
                    this.tier = t;
                    this.initSlots();
                    this.render();
                });
            });
            const submitBtn = this.overlay.querySelector('#craft-submit-btn');
            if (submitBtn) submitBtn.addEventListener('click', () => this.submitCraft());
            const closeBtn = this.overlay.querySelector('#craft-close-btn');
            if (closeBtn) closeBtn.addEventListener('click', () => this.close());

            this.unbindDragListeners();
            this.bindDragListeners();
        },

        drawIcons: function () {
            const self = BookSystem;
            if (!self || !self.drawSingleIcon) return;
            this.slots.forEach((s, i) => {
                const box = document.getElementById('craft-slot-icon-' + i);
                if (!box) return;
                box.innerHTML = '';
                if (s.placed) {
                    const invItem = window.playerInventory[s.placed.invIndex];
                    if (invItem) self.drawSingleIcon(box, invItem, false);
                }
            });
            this.getMaterialInvEntries().forEach((ent) => {
                const box = document.getElementById('craft-inv-' + ent.index);
                if (!box) return;
                box.innerHTML = '';
                self.drawSingleIcon(box, ent.item, true);
            });
        },

        bindDragListeners: function () {
            this._onMove = (e) => this.onDragMove(e);
            this._onEnd = (e) => this.onDragEnd(e);
            document.addEventListener('mousemove', this._onMove);
            document.addEventListener('mouseup', this._onEnd);
            document.addEventListener('touchmove', this._onMove, { passive: false });
            document.addEventListener('touchend', this._onEnd);

            if (!this.overlay) return;
            this.overlay.querySelectorAll('.craft-inv-slot').forEach((el) => {
                const start = (e) => this.onDragStart(e, parseInt(el.dataset.inv, 10));
                el.addEventListener('mousedown', start);
                el.addEventListener('touchstart', start, { passive: false });
            });
            this.overlay.querySelectorAll('.craft-mat-slot').forEach((el) => {
                const idx = parseInt(el.dataset.slot, 10);
                el.addEventListener('click', () => {
                    if (this._dragJustEnded) {
                        this._dragJustEnded = false;
                        return;
                    }
                    this.clearSlot(idx);
                });
            });
        },

        unbindDragListeners: function () {
            if (this._onMove) document.removeEventListener('mousemove', this._onMove);
            if (this._onEnd) document.removeEventListener('mouseup', this._onEnd);
            if (this._onMove) document.removeEventListener('touchmove', this._onMove);
            if (this._onEnd) document.removeEventListener('touchend', this._onEnd);
            this._onMove = null;
            this._onEnd = null;
            this._clearMatSlotHover();
            if (this.drag?.proxy) this.drag.proxy.remove();
            this.drag = null;
        },

        getPoint: function (e) {
            if (e.touches && e.touches.length) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
            if (e.changedTouches && e.changedTouches.length) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
            return { x: e.clientX, y: e.clientY };
        },

        onDragStart: function (e, invIndex) {
            if (e.cancelable) e.preventDefault();
            const item = window.playerInventory[invIndex];
            if (!item) return;
            const pt = this.getPoint(e);
            this._dragJustEnded = false;
            this.drag = {
                invIndex,
                item,
                startX: pt.x,
                startY: pt.y,
                lastX: pt.x,
                lastY: pt.y,
                isDragging: false,
                proxy: null,
                slotElem: e.currentTarget,
                hoverSlot: null,
            };
        },

        _beginDragProxy: function (pt) {
            if (!this.drag?.slotElem) return;
            this.drag.isDragging = true;
            this.drag.slotElem.classList.add('dragging');
            const canvas = this.drag.slotElem.querySelector('canvas');
            if (canvas) {
                const proxy = document.createElement('canvas');
                proxy.className = 'drag-proxy';
                proxy.width = canvas.width;
                proxy.height = canvas.height;
                proxy.getContext('2d').drawImage(canvas, 0, 0);
                document.body.appendChild(proxy);
                this.drag.proxy = proxy;
                proxy.style.left = (pt.x - 20) + 'px';
                proxy.style.top = (pt.y - 20) + 'px';
            }
        },

        _updateMatSlotHover: function (x, y) {
            if (!this.drag) return;
            const target = document.elementFromPoint(x, y);
            const matSlot = target && target.closest('.craft-mat-slot');
            const slotEl = matSlot || null;
            if (this.drag.hoverSlot === slotEl) return;
            this._clearMatSlotHover();
            this.drag.hoverSlot = slotEl;
            if (slotEl) slotEl.classList.add('drag-over');
        },

        _clearMatSlotHover: function () {
            if (!this.drag?.hoverSlot) return;
            this.drag.hoverSlot.classList.remove('drag-over');
            this.drag.hoverSlot = null;
        },

        onDragMove: function (e) {
            if (!this.drag) return;
            const pt = this.getPoint(e);
            this.drag.lastX = pt.x;
            this.drag.lastY = pt.y;
            if (!this.drag.isDragging) {
                if (Math.abs(pt.x - this.drag.startX) < 4 && Math.abs(pt.y - this.drag.startY) < 4) return;
                this._beginDragProxy(pt);
            }
            if (e.cancelable) e.preventDefault();
            if (this.drag.proxy) {
                this.drag.proxy.style.left = (pt.x - 20) + 'px';
                this.drag.proxy.style.top = (pt.y - 20) + 'px';
            }
            this._updateMatSlotHover(pt.x, pt.y);
        },

        onDragEnd: function (e) {
            if (!this.drag) return;
            const wasDragging = this.drag.isDragging;
            const invIndex = this.drag.invIndex;
            const item = this.drag.item;
            const dropX = this.drag.lastX;
            const dropY = this.drag.lastY;
            this._clearMatSlotHover();
            if (wasDragging) {
                const target = document.elementFromPoint(dropX, dropY);
                const matSlot = target && target.closest('.craft-mat-slot');
                if (matSlot) {
                    const slotIdx = parseInt(matSlot.dataset.slot, 10);
                    this.placeOnSlot(slotIdx, invIndex, item);
                }
                this._dragJustEnded = true;
            }
            if (this.drag.proxy) this.drag.proxy.remove();
            if (this.drag.slotElem) this.drag.slotElem.classList.remove('dragging');
            this.drag = null;
        },

        placeOnSlot: function (slotIdx, invIndex, item) {
            const slot = this.slots[slotIdx];
            if (!slot) return;
            if (Number(item.id) !== slot.itemId) {
                return alert('此槽需要：' + slot.label);
            }
            const available = item.count || 1;
            const already = slot.placed ? slot.placed.qty : 0;
            const need = slot.qty - already;
            if (need <= 0) return;
            const take = Math.min(available, need);
            if (slot.placed && slot.placed.invIndex === invIndex) {
                slot.placed.qty += take;
            } else if (!slot.placed) {
                slot.placed = { instanceId: item.instanceId, invIndex, qty: take };
            } else {
                return alert('請先點擊槽位清空再放入');
            }
            this.render();
        },

        clearSlot: function (slotIdx) {
            const slot = this.slots[slotIdx];
            if (!slot || !slot.placed) return;
            slot.placed = null;
            this.render();
        },

        submitCraft: async function () {
            const blockReason = this.getCraftBlockReason();
            if (blockReason) return alert(blockReason);
            const charId = BookSystem.getCharId ? BookSystem.getCharId() : null;
            if (!charId) return alert('請先登入');
            const materials = this.slots
                .filter((s) => s.placed)
                .map((s) => ({
                    itemId: s.itemId,
                    instanceId: s.placed.instanceId,
                    qty: s.placed.qty,
                }));
            const submitBtn = this.overlay && this.overlay.querySelector('#craft-submit-btn');
            if (submitBtn) submitBtn.disabled = true;
            const endpoint = this.craftKind === 'armor' ? '/craft-armor'
                : (this.craftKind === 'potion' ? '/craft-potion' : '/craft-weapon');
            const tierField = this.craftKind === 'armor' ? 'armorTier'
                : (this.craftKind === 'potion' ? 'potionTier' : 'weaponTier');
            const failMsg = this.craftKind === 'armor' ? '製作失敗'
                : (this.craftKind === 'potion' ? '調配失敗' : '鍛造失敗');
            const okMsg = this.craftKind === 'armor' ? '製作成功'
                : (this.craftKind === 'potion' ? '調配成功' : '鍛造成功');
            try {
                const body = { charId, skillKey: this.skillKey, materials };
                body[tierField] = this.tier;
                const res = await fetch(BookSystem.API_BASE + endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body),
                });
                const data = await res.json();
                if (!data.success) return alert(data.message || failMsg);
                if (window.player) {
                    window.player.hp = data.hp;
                    window.player.mp = data.mp;
                }
                alert(data.message || okMsg);
                if (typeof BookSystem.renderInventoryPage === 'function') {
                    await BookSystem.renderInventoryPage();
                }
                if (typeof BookSystem.renderSkillsPage === 'function') {
                    await BookSystem.renderSkillsPage();
                }
                this.initSlots();
                this.render();
            } catch (err) {
                alert('連線失敗');
            } finally {
                if (submitBtn) submitBtn.disabled = !this.materialsReady();
            }
        },
    };

    window.CraftUI = CraftUI;
    if (typeof BookSystem !== 'undefined') {
        BookSystem.openCraftUI = function (skillKey) {
            return CraftUI.open(skillKey);
        };
    }
})();
