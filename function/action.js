// function/action.js - 指令功能選單 + 玩家交易

function initActionSystem() {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initActionSystem);
        return;
    }
    if (document.getElementById('action-overlay')) return;

    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes actionPopIn {
            0% { opacity: 0; transform: translate(-50%, -43%) scale(0.9); filter: blur(5px); }
            100% { opacity: 1; transform: translate(-50%, -50%) scale(1); filter: blur(0px); }
        }
        #action-overlay { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; z-index: 10001; pointer-events: none; background: rgba(0, 0, 0, 0); transition: background 0.4s ease; }
        #action-parchment-menu {
            position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
            background: linear-gradient(135deg, rgba(247, 237, 213, 0.88) 0%, rgba(238, 222, 185, 0.84) 50%, rgba(220, 199, 155, 0.88) 100%);
            border: 4px solid #2b1a0a; width: 300px; padding: 52px 14px 14px 14px; border-radius: 12px;
            box-shadow: 0 20px 50px rgba(0,0,0,0.65), inset 0 0 15px rgba(138, 111, 72, 0.15);
            pointer-events: auto; opacity: 0; color: #2b1a0a;
            font-family: 'Times New Roman', "Microsoft JhengHei", "微軟正黑體", sans-serif; box-sizing: border-box;
            max-height: 92vh; overflow-y: auto;
        }
        #action-parchment-menu.trade-wide { width: min(640px, 96vw); }
        #action-overlay.active { display: block; background: rgba(0, 0, 0, 0.45); pointer-events: auto; }
        #action-overlay.active #action-parchment-menu { opacity: 1; animation: actionPopIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        #action-parchment-menu .action-menu-title {
            position: absolute; top: 4px; left: 4px; right: 4px; height: 38px;
            background: linear-gradient(to bottom, #c0392b 0%, #a93226 30%, #922b21 70%, #641e16 100%);
            border-radius: 8px 8px 0 0; color: #ffffff; font-weight: bold; font-size: 14px; line-height: 38px;
            text-align: center; letter-spacing: 2px; text-shadow: 1px 1px 3px rgba(0, 0, 0, 0.8);
            border-bottom: 1px solid rgba(0,0,0,0.3); box-shadow: inset 0 1px 0 rgba(255,255,255,0.3);
        }
        #action-parchment-menu .action-menu-item {
            background: linear-gradient(to bottom, #f2ded1 0%, #e0c2a8 50%, #cca383 100%);
            margin: 6px 0; padding: 8px; text-align: center; border-radius: 6px; cursor: pointer;
            border: 1.5px solid #8a6f48; font-weight: bold; font-size: 13px; color: #3d2514;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.4); transition: all 0.15s;
        }
        #action-parchment-menu .action-menu-item:hover {
            background: linear-gradient(to bottom, #ffffff 0%, #e8cca7 50%, #dfb491 100%);
            border-color: #b15b00; transform: translateY(-1px);
        }
        #action-parchment-menu .action-menu-item.disabled { opacity: 0.45; pointer-events: none; }
        .trade-cols { display: flex; gap: 8px; margin-bottom: 8px; }
        .trade-col { flex: 1; min-width: 0; }
        .trade-col-title { font-size: 11px; font-weight: bold; text-align: center; margin-bottom: 4px; color: #5c4731; }
        .trade-offer-box {
            background: rgba(138,111,72,0.12); border: 1.5px solid rgba(138,111,72,0.45);
            border-radius: 8px; padding: 6px; min-height: 90px; font-size: 11px;
        }
        .trade-inv-grid {
            display: grid; grid-template-columns: repeat(5, 1fr); gap: 3px;
            background: linear-gradient(to bottom, #d2c1a7, #c4b195);
            padding: 5px; border: 2px solid #8a6f48; border-radius: 8px;
        }
        .trade-slot {
            width: 100%; aspect-ratio: 1; max-width: 52px; margin: 0 auto;
            background: linear-gradient(to bottom, rgba(195,180,150,0.55), rgba(220,205,180,0.65));
            border: 1.5px solid rgba(80,60,40,0.4); border-radius: 5px;
            position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer;
        }
        .trade-slot.in-offer { box-shadow: 0 0 0 2px #e67e22; }
        .trade-slot.locked { opacity: 0.55; pointer-events: none; }
        .trade-slot canvas.icon-img { width: 32px; height: 32px; image-rendering: pixelated; }
        .trade-slot .item-qty { position: absolute; bottom: 1px; right: 2px; color: #00ffcc; font-size: 8px; font-weight: bold; text-shadow: 1px 1px #000; }
        .trade-gold-row { display: flex; align-items: center; gap: 6px; margin: 6px 0; font-size: 12px; font-weight: bold; }
        .trade-gold-row input { flex: 1; padding: 4px 6px; border: 1px solid #8a6f48; border-radius: 4px; font-size: 12px; }
        .trade-pet-list { max-height: 180px; overflow-y: auto; }
        .trade-pet-item {
            display: flex; align-items: center; gap: 8px; padding: 6px 8px; margin-bottom: 6px;
            border-radius: 8px; border: 1.5px solid rgba(138,111,72,0.4);
            background: rgba(255,255,255,0.25); cursor: pointer; min-height: 52px;
        }
        .trade-pet-item.offered { border-color: #e67e22; background: rgba(230,126,34,0.15); }
        .trade-pet-item.active-pet { opacity: 0.45; pointer-events: none; }
        .trade-pet-item.locked-select .trade-pet-check { pointer-events: none; }
        .trade-pet-avatar {
            width: 48px; height: 48px; flex-shrink: 0; border-radius: 6px;
            border: 1.5px solid #8a6f48; background: linear-gradient(to bottom, #eedca5, #dfc685);
            display: flex; align-items: center; justify-content: center; overflow: hidden;
        }
        .trade-pet-avatar canvas { image-rendering: pixelated; }
        .trade-pet-check {
            width: 20px; height: 20px; border-radius: 4px; border: 1.5px solid #8a6f48;
            display: flex; align-items: center; justify-content: center; font-size: 12px; flex-shrink: 0;
            background: rgba(255,255,255,0.5); cursor: pointer;
        }
        .trade-pet-check.on { background: #27ae60; color: #fff; border-color: #1e8449; }
        .trade-pet-info { flex: 1; min-width: 0; }
        .trade-pet-name { font-size: 12px; font-weight: bold; color: #2b1a0a; }
        .trade-pet-meta { font-size: 10px; color: #6b5344; margin-top: 2px; }
        .trade-pet-detail {
            margin-top: 6px; padding: 8px; border-radius: 8px;
            border: 1.5px solid rgba(138,111,72,0.45); background: rgba(255,255,255,0.3); font-size: 11px;
        }
        .trade-pet-detail .stat-row {
            display: flex; justify-content: space-between; padding: 2px 0;
            border-bottom: 1px dashed rgba(138,111,72,0.25); font-size: 11px;
        }
        .trade-opp-pet-row {
            display: flex; align-items: center; gap: 8px; padding: 6px 8px; margin-bottom: 6px;
            border-radius: 8px; border: 1.5px solid rgba(138,111,72,0.45);
            background: rgba(255,255,255,0.28); cursor: pointer;
        }
        .trade-opp-item-row {
            display: flex; gap: 8px; align-items: flex-start; padding: 6px 4px;
            border-bottom: 1px dashed rgba(138,111,72,0.3); cursor: pointer;
        }
        .trade-opp-item-row:last-child { border-bottom: none; }
        .trade-opp-item-icon { width: 40px; height: 40px; flex-shrink: 0; }
        .trade-opp-item-name { font-size: 12px; font-weight: bold; color: #1a5276; }
        .trade-opp-item-desc { font-size: 10px; color: #5c4731; line-height: 1.35; margin-top: 2px; }
        .trade-opp-item-qty { font-size: 10px; color: #b15b00; font-weight: bold; }
        .trade-item-detail-panel {
            margin-top: 6px; padding: 8px; border-radius: 8px;
            border: 1.5px solid rgba(138,111,72,0.45); background: rgba(255,255,255,0.32); font-size: 11px;
        }
        .trade-item-detail-panel .item-name { font-weight: bold; color: #1a5276; font-size: 12px; }
        .trade-item-detail-panel .item-desc { color: #4a3b2c; line-height: 1.4; margin-top: 4px; }
        .trade-mode-hint {
            text-align: center; font-size: 11px; color: #6b5344; font-weight: bold;
            padding: 6px 4px; font-style: italic;
        }
        .trade-btn-row { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
        .trade-btn {
            flex: 1; min-width: 70px; padding: 7px 4px; text-align: center; border-radius: 6px;
            cursor: pointer; font-weight: bold; font-size: 11px; border: 1.5px solid #8a6f48;
            background: linear-gradient(to bottom, #f2ded1, #cca383); color: #3d2514;
        }
        .trade-btn.primary { background: linear-gradient(to bottom, #52be80, #27ae60); color: #fff; border-color: #1e8449; }
        .trade-btn.warn { background: linear-gradient(to bottom, #f5b041, #e67e22); color: #fff; border-color: #d35400; }
        .trade-btn.danger { background: linear-gradient(to bottom, #ec7063, #c0392b); color: #fff; border-color: #922b21; }
        .trade-status { text-align: center; font-size: 11px; color: #6b5344; margin: 4px 0; font-style: italic; }
        .trade-hidden { color: #8a6f48; text-align: center; padding: 24px 4px; font-weight: bold; }
    `;
    document.head.appendChild(style);

    const overlay = document.createElement('div');
    overlay.id = 'action-overlay';
    overlay.onclick = function(e) {
        if (e.target.id === 'action-overlay' && !window.isInTrade) ActionSystem.close();
    };
    document.body.appendChild(overlay);

    function setTradeLock(active) {
        window.isInTrade = !!active;
        if (active) {
            if (window.BookSystem && typeof window.BookSystem.close === 'function') {
                window.BookSystem.close();
            }
            if (window.setTradeMode) window.setTradeMode(false);
            if (typeof window.hideModeBanner === 'function') window.UiFeedback?.hideModeBanner?.();
            hideTradeModeHint();
        }
    }

    function notifyToast(msg, tone) {
        if (typeof window.toast === 'function') window.toast(msg, tone ? { tone } : undefined);
        else alert(msg);
    }

    function showTradeModeHint() {
        if (typeof window.syncInteractionModeBanner === 'function') {
            window.syncInteractionModeBanner();
            return;
        }
        let hint = document.getElementById('trade-mode-hint');
        if (!hint) {
            hint = document.createElement('div');
            hint.id = 'trade-mode-hint';
            hint.className = 'trade-mode-hint';
            hint.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:10002;background:rgba(247,237,213,0.95);border:2px solid #8a6f48;border-radius:8px;padding:8px 14px;pointer-events:none;';
            document.body.appendChild(hint);
        }
        hint.textContent = '💱 提出交易模式：請點擊其他玩家';
        hint.style.display = 'block';
    }

    function hideTradeModeHint() {
        const hint = document.getElementById('trade-mode-hint');
        if (hint) hint.style.display = 'none';
    }

    window.ActionSystem = {
        API_BASE: 'https://molai.mycloudnas.com:3001',
        tradeData: null,

        open: function() {
            if (window.isInTrade) return;
            if (window.TutorialSystem?.isActive?.() && !window.TutorialSystem.allowGameAction('open_action')) {
                return;
            }
            if (window.BookSystem && typeof window.BookSystem.close === 'function') {
                window.BookSystem.close();
            }
            if (typeof window.playSfx === 'function') window.playSfx('menu_open');
            if (!document.getElementById('action-parchment-menu')) {
                const menu = document.createElement('div');
                menu.id = 'action-parchment-menu';
                overlay.appendChild(menu);
            }
            document.getElementById('action-parchment-menu').classList.remove('trade-wide');
            this.renderMainMenu();
            overlay.style.display = 'block';
            setTimeout(() => { overlay.classList.add('active'); }, 10);
            window.TutorialSystem?.onEvent?.('action_opened');
        },

        close: function() {
            if (window.isInTrade) return;
            const el = document.getElementById('action-overlay');
            if (el) {
                el.classList.remove('active');
                setTimeout(() => {
                    if (!el.classList.contains('active')) el.style.display = 'none';
                }, 500);
            }
        },

        closeTrade: function() {
            setTradeLock(false);
            this.tradeData = null;
            this._tradeStarting = false;
            if (window.BookSystem?.petAnimationManager) {
                window.BookSystem.petAnimationManager.stop();
            }
            hideTradeModeHint();
            const menu = document.getElementById('action-parchment-menu');
            if (menu) menu.classList.remove('trade-wide');
            const el = document.getElementById('action-overlay');
            if (el) {
                el.classList.remove('active');
                setTimeout(() => {
                    if (!el.classList.contains('active')) el.style.display = 'none';
                }, 500);
            }
        },

        renderMainMenu: function() {
            const menu = document.getElementById('action-parchment-menu');
            if (!menu) return;
            menu.innerHTML =
                '<div class="action-menu-title">⚡ 指令功能</div>' +
                '<div class="action-menu-item" id="action-menu-join-party" onclick="ActionSystem.action(\'加入隊伍\')">🤝 加入隊伍</div>' +
                '<div class="action-menu-item" onclick="ActionSystem.action(\'離開隊伍\')">🏃 離開隊伍</div>' +
                '<div class="action-menu-item" onclick="ActionSystem.action(\'加入好友\')">➕ 加入好友</div>' +
                '<div class="action-menu-item" onclick="ActionSystem.action(\'提出交易\')">💱 提出交易</div>' +
                '<div class="action-menu-item" onclick="ActionSystem.action(\'對戰玩家\')">⚔️ 對戰玩家</div>' +
                '<div class="action-menu-item" onclick="ActionSystem.action(\'Discord\')">💬 Discord</div>' +
                '<div class="action-menu-item" onclick="ActionSystem.action(\'Bug回報\')">🐛 Bug回報</div>' +
                '<div class="action-menu-item" style="text-align:center; margin-top:8px; font-size:11px;" onclick="ActionSystem.close()">[ 關閉 ]</div>';
        },

        action: async function(type) {
            if (type === '加入隊伍') {
                if (window.setJoinMode) window.setJoinMode(true);
                else window.isJoinMode = true;
                if (window.setFriendMode) window.setFriendMode(false);
                if (window.setTradeMode) window.setTradeMode(false);
                if (window.setPvpMode) window.setPvpMode(false);
                this.close();
            } else if (type === '離開隊伍') {
                const currentParty = window.myCurrentParty;
                if (currentParty) {
                    const isLeader = currentParty.leader === window.myId;
                    const msg = isLeader ? '確定要解散隊伍嗎？' : '確定要離開隊伍嗎？';
                    const ok = typeof window.confirmParchment === 'function'
                        ? await window.confirmParchment(msg)
                        : confirm(msg);
                    if (ok) {
                        if (isLeader) {
                            if (window.disbandParty) window.disbandParty();
                        } else if (window.leaveParty) {
                            window.leaveParty();
                        }
                    }
                } else {
                    notifyToast('你不在隊伍中');
                }
                this.close();
            } else if (type === '加入好友') {
                if (window.setFriendMode) window.setFriendMode(true);
                else window.isFriendMode = true;
                if (window.setTradeMode) window.setTradeMode(false);
                if (window.setJoinMode) window.setJoinMode(false);
                if (window.setPvpMode) window.setPvpMode(false);
                this.close();
            } else if (type === '提出交易') {
                if (window.isInTrade) return;
                if (window.setTradeMode) window.setTradeMode(true);
                else window.isTradeMode = true;
                if (window.setFriendMode) window.setFriendMode(false);
                if (window.setJoinMode) window.setJoinMode(false);
                if (window.setPvpMode) window.setPvpMode(false);
                showTradeModeHint();
                this.close();
            } else if (type === '對戰玩家') {
                if (window.isBattling || window.isInTrade) return;
                const party = window.myCurrentParty;
                if (party && party.leader && party.leader !== window.myId) {
                    notifyToast('只有隊長可以發起切磋', 'error');
                    return;
                }
                if (window.setPvpMode) window.setPvpMode(true);
                else window.isPvpMode = true;
                if (window.setFriendMode) window.setFriendMode(false);
                if (window.setTradeMode) window.setTradeMode(false);
                if (window.setJoinMode) window.setJoinMode(false);
                this.close();
            } else if (type === 'Discord') {
                window.open('https://discord.com/channels/1528956831001481440/1528956831823827196', '_blank', 'noopener,noreferrer');
                this.close();
            } else if (type === 'Bug回報') {
                window.open('https://discord.com/channels/1528956831001481440/1529022991097135196', '_blank', 'noopener,noreferrer');
                this.close();
            } else {
                this.close();
            }
        },

        startPvp: function(targetSocketId) {
            if (this._pvpStarting || window.isBattling || window.isInTrade) return;
            if (!targetSocketId || targetSocketId === window.myId) {
                notifyToast('無法與自己切磋', 'error');
                return;
            }
            this._pvpStarting = true;
            if (window.setPvpMode) window.setPvpMode(false);
            if (window.sendPvpStart) {
                window.sendPvpStart(targetSocketId);
            } else {
                this._pvpStarting = false;
                notifyToast('連線未就緒，請稍後再試', 'error');
            }
        },

        onPvpError: async function(message) {
            this._pvpStarting = false;
            const msg = message || '切磋發起失敗';
            notifyToast(msg, 'error');
            try {
                const { addSystemChatMessage } = await import('../modules/chat.js');
                addSystemChatMessage(msg);
            } catch (e) { /* ignore */ }
        },

        startTrade: function(targetSocketId, targetCharId) {
            if (this._tradeStarting || window.isInTrade) return;
            this._tradeStarting = true;
            hideTradeModeHint();
            if (window.setTradeMode) window.setTradeMode(false);
            if (window.sendTradeStart) {
                window.sendTradeStart(targetSocketId, targetCharId);
            } else {
                this._tradeStarting = false;
                notifyToast('連線未就緒，請稍後再試', 'error');
            }
        },

        onTradeOpen: async function(data) {
            this._tradeStarting = false;
            hideTradeModeHint();
            setTradeLock(true);
            this.tradeData = {
                tradeId: data.tradeId,
                opponentName: data.opponentName || '玩家',
                opponentSocketId: data.opponentSocketId,
                bag: new Array(20).fill(null),
                pets: [],
                myGold: 0,
                maxGold: 0,
                offer: { gold: 0, items: [], pets: [] },
                locked: false,
                confirmed: false,
                oppOffer: null,
                oppLocked: false,
                oppConfirmed: false,
                bothLocked: false,
                viewingPet: null,
                viewingItem: null,
            };
            await this.loadTradeAssets();
            const menu = document.getElementById('action-parchment-menu');
            if (!menu) {
                const m = document.createElement('div');
                m.id = 'action-parchment-menu';
                overlay.appendChild(m);
            }
            document.getElementById('action-parchment-menu').classList.add('trade-wide');
            overlay.style.display = 'block';
            setTimeout(() => { overlay.classList.add('active'); }, 10);
            this.renderTradePanel();
        },

        onTradeState: function(data) {
            if (!this.tradeData) return;
            if (data.self) {
                this.tradeData.locked = !!data.self.locked;
                this.tradeData.confirmed = !!data.self.confirmed;
                this.tradeData.offer.gold = data.self.gold || 0;
                this.tradeData.offer.items = (data.self.items || []).map(i => ({ ...i }));
                this.tradeData.offer.pets = (data.self.pets || []).map(p => ({ ...p }));
            }
            if (data.opponent) {
                this.tradeData.oppLocked = !!(data.opponent.offer && data.opponent.offer.locked);
                this.tradeData.oppConfirmed = !!data.opponent.confirmed;
                this.tradeData.oppOffer = data.opponent.offer || null;
                this.tradeData.opponentName = data.opponent.charName || this.tradeData.opponentName;
            }
            this.tradeData.bothLocked = !!data.bothLocked;
            this.renderTradePanel();
        },

        onTradeComplete: function(data) {
            notifyToast(data?.message || '交易成功！', 'ok');
            this.closeTrade();
        },

        onTradeCancel: function(data) {
            if (data?.reason) notifyToast(data.reason);
            this.closeTrade();
        },

        onTradeError: function(data) {
            this._tradeStarting = false;
            const msg = data?.message;
            if (!msg) return;
            if (msg.includes('已在交易中') && !this.tradeData) {
                setTradeLock(false);
                if (window.sendTradeCancel) window.sendTradeCancel();
            }
            const now = Date.now();
            if (this._lastTradeError === msg && now - (this._lastTradeErrorAt || 0) < 800) return;
            this._lastTradeError = msg;
            this._lastTradeErrorAt = now;
            notifyToast(msg, 'error');
        },

        getItemDbInfo: function(itemId) {
            const db = window.ITEM_DATABASE && window.ITEM_DATABASE[String(itemId)];
            return db || { name: '物品' + itemId, description: '沒有說明。' };
        },

        formatTradeItemDesc: function(item) {
            const db = this.getItemDbInfo(item.itemId || item.id);
            const qty = item.quantity || item.count || 1;
            const name = db.name || ('物品' + (item.itemId || item.id));
            return {
                name: qty > 1 ? name + ' ×' + qty : name,
                description: db.description || '沒有說明。',
                qty,
            };
        },

        showTradeItemDetail: function(itemJson) {
            if (!this.tradeData) return;
            try {
                this.tradeData.viewingItem = typeof itemJson === 'string' ? JSON.parse(itemJson) : itemJson;
            } catch (_) {
                this.tradeData.viewingItem = itemJson;
            }
            this.tradeData.viewingPet = null;
            this.renderTradePanel();
        },

        closeTradeItemDetail: function() {
            if (!this.tradeData) return;
            this.tradeData.viewingItem = null;
            this.renderTradePanel();
        },

        initTradePetSprites: function() {
            const pam = window.BookSystem && window.BookSystem.petAnimationManager;
            if (!pam) return;
            pam.stop();
            const canvases = document.querySelectorAll('#action-parchment-menu .trade-pet-canvas');
            canvases.forEach(c => {
                const mid = c.dataset.monsterId;
                if (mid) pam.add(c, mid, parseFloat(c.dataset.scale || '0.42'), c.dataset.anim || 'idle');
            });
            if (canvases.length) pam.start();
        },

        buildPetAvatarHtml: function(monsterId, canvasId, scale) {
            const idAttr = canvasId ? ' id="' + canvasId + '"' : '';
            return '<div class="trade-pet-avatar"><canvas class="trade-pet-canvas"' + idAttr +
                ' width="44" height="44" data-monster-id="' + (monsterId || '') +
                '" data-scale="' + (scale || '0.42') + '" data-anim="idle"></canvas></div>';
        },

        _getUser: function() {
            try {
                return JSON.parse(localStorage.getItem('game_user_data') || '{}');
            } catch (_) {
                return {};
            }
        },

        loadTradeAssets: async function() {
            const ud = this._getUser();
            const username = ud.username;
            const charId = ud.char_id || ud.id;
            if (!username) return;
            try {
                const [invRes, goldRes, petRes] = await Promise.all([
                    fetch(this.API_BASE + '/get-inventory?username=' + encodeURIComponent(username)),
                    charId ? fetch(this.API_BASE + '/get-ability/' + charId) : Promise.resolve(null),
                    charId ? fetch(this.API_BASE + '/get-pets/' + charId) : Promise.resolve(null),
                ]);
                const dbItems = await invRes.json();
                this.tradeData.bag = new Array(20).fill(null);
                (dbItems || []).forEach(item => {
                    const slot = parseInt(item.slot_id, 10);
                    if (slot >= 0 && slot < 20) {
                        this.tradeData.bag[slot] = {
                            id: item.item_id,
                            count: item.quantity,
                            instanceId: item.instance_id,
                        };
                    }
                });
                if (goldRes && goldRes.ok) {
                    const gd = await goldRes.json();
                    if (gd.success && gd.ability) {
                        this.tradeData.myGold = gd.ability.gold ?? 0;
                        this.tradeData.maxGold = this.tradeData.myGold;
                    }
                }
                if (petRes && petRes.ok) {
                    const pd = await petRes.json();
                    if (pd.success) this.tradeData.pets = (pd.pets || []).slice(0, 5);
                }
            } catch (e) {
                console.error('[Trade] load assets failed', e);
            }
        },

        isItemInOffer: function(instanceId) {
            return (this.tradeData?.offer.items || []).some(i => Number(i.instanceId) === Number(instanceId));
        },

        isPetInOffer: function(petId) {
            return (this.tradeData?.offer.pets || []).some(p => Number(p.petId) === Number(petId));
        },

        isItemStackable: function(itemId, count) {
            const db = window.ITEM_DATABASE && window.ITEM_DATABASE[String(itemId)];
            if (db && db.stackable === false) return false;
            return (count || 1) > 1;
        },

        getItemDisplayName: function(itemId) {
            const db = window.ITEM_DATABASE && window.ITEM_DATABASE[String(itemId)];
            return (db && db.name) || ('物品' + itemId);
        },

        onGoldInput: function(val) {
            if (!this.tradeData || this.tradeData.locked) return;
            if (val === '' || val === null) {
                this.tradeData.offer.gold = 0;
                return;
            }
            let n = Math.max(0, parseInt(val, 10) || 0);
            if (n > this.tradeData.maxGold) n = this.tradeData.maxGold;
            this.tradeData.offer.gold = n;
        },

        commitOfferGold: function(val) {
            if (!this.tradeData || this.tradeData.locked) return;
            this.onGoldInput(val);
            this.pushTradeUpdate();
        },

        showTradePetDetail: function(petJson) {
            if (!this.tradeData) return;
            try {
                this.tradeData.viewingPet = typeof petJson === 'string' ? JSON.parse(petJson) : petJson;
            } catch (_) {
                this.tradeData.viewingPet = petJson;
            }
            this.tradeData.viewingItem = null;
            this.renderTradePanel();
        },

        closeTradePetDetail: function() {
            if (!this.tradeData) return;
            this.tradeData.viewingPet = null;
            this.renderTradePanel();
        },

        buildTradeItemDetailHtml: function(item) {
            if (!item) return '';
            const info = this.formatTradeItemDesc(item);
            return '<div class="trade-item-detail-panel">' +
                '<div class="item-name">' + info.name + '</div>' +
                '<div class="item-desc">' + info.description + '</div>' +
                '<div style="text-align:center;margin-top:6px;cursor:pointer;color:#8a6f48;font-weight:bold;" onclick="ActionSystem.closeTradeItemDetail()">[ 關閉說明 ]</div>' +
            '</div>';
        },

        buildPetDetailHtml: function(pet) {
            if (!pet) return '';
            const bs = window.BookSystem;
            let combat = { maxHp: 100, maxMp: 50, atk: 0, def: 0, agi: 0 };
            let currentBP = { vit: 0, str: 0, tgh: 0, agi: 0, mag: 0 };
            if (bs && typeof bs.calculatePetCombatStats === 'function') {
                const absoluteBP = bs.calcPetAbsoluteBP(pet);
                currentBP = {
                    vit: Math.floor(absoluteBP.vit || 0),
                    str: Math.floor(absoluteBP.str || 0),
                    tgh: Math.floor(absoluteBP.tgh || 0),
                    agi: Math.floor(absoluteBP.agi || 0),
                    mag: Math.floor(absoluteBP.mag || 0),
                };
                combat = bs.calculatePetCombatStats(pet);
            }
            const displayHp = Math.min(Number(pet.hp) || 0, combat.maxHp);
            const displayMp = Math.min(Number(pet.mp) || 0, combat.maxMp);
            const attrMap = { vit: '體力', str: '力量', tgh: '強度', agi: '速度', mag: '魔法' };
            let bpHtml = '';
            for (const key in attrMap) {
                bpHtml += '<div class="stat-row"><span>' + attrMap[key] + '</span><span>' + (currentBP[key] || 0) + '</span></div>';
            }
            const mid = pet.monsterId || pet.monster_id || '';
            return '<div class="trade-pet-detail">' +
                '<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;">' +
                    this.buildPetAvatarHtml(mid, 'trade-pet-detail-canvas', '0.5') +
                    '<div><div style="font-weight:bold;">' + (pet.petName || pet.pet_name || mid) + '</div>' +
                    '<div style="font-size:10px;color:#6b5344;">Lv.' + (pet.level || 1) + '</div></div>' +
                '</div>' +
                '<div class="stat-row"><span>HP</span><span>' + displayHp + ' / ' + combat.maxHp + '</span></div>' +
                '<div class="stat-row"><span>MP</span><span>' + displayMp + ' / ' + combat.maxMp + '</span></div>' +
                '<div class="stat-row"><span>ATK</span><span>' + combat.atk + '</span></div>' +
                '<div class="stat-row"><span>DEF</span><span>' + combat.def + '</span></div>' +
                '<div class="stat-row"><span>AGI</span><span>' + combat.agi + '</span></div>' +
                bpHtml +
                '<div style="text-align:center;margin-top:6px;cursor:pointer;color:#8a6f48;font-weight:bold;" onclick="ActionSystem.closeTradePetDetail()">[ 關閉詳情 ]</div>' +
            '</div>';
        },

        pushTradeUpdate: function() {
            if (!this.tradeData || this.tradeData.locked) return;
            if (window.sendTradeUpdate) {
                window.sendTradeUpdate({
                    gold: this.tradeData.offer.gold,
                    items: this.tradeData.offer.items,
                    pets: this.tradeData.offer.pets,
                });
            }
        },

        toggleBagSlot: async function(slotIndex) {
            if (!this.tradeData || this.tradeData.locked) return;
            const item = this.tradeData.bag[slotIndex];
            if (!item) return;
            const info = window.getItemInfo?.(item.id);
            if (info?.tradable === false) {
                notifyToast('此物品不可交易', 'error');
                return;
            }
            const idx = this.tradeData.offer.items.findIndex(i => Number(i.instanceId) === Number(item.instanceId));
            if (idx >= 0) {
                this.tradeData.offer.items.splice(idx, 1);
                this.pushTradeUpdate();
                this.renderTradePanel();
                return;
            }

            let qty = item.count || 1;
            if (this.isItemStackable(item.id, item.count)) {
                const qtyResult = typeof window.promptNumberParchment === 'function'
                    ? await window.promptNumberParchment({
                        message: '請輸入交易數量（1 ~ ' + item.count + '）',
                        min: 1,
                        max: item.count,
                        value: 1,
                    })
                    : (() => {
                        const input = prompt('請輸入交易數量（1 ~ ' + item.count + '）', '1');
                        if (input === null) return null;
                        const n = parseInt(input, 10);
                        if (!n || n < 1 || n > item.count) {
                            notifyToast('數量無效', 'error');
                            return null;
                        }
                        return n;
                    })();
                if (qtyResult == null) return;
                qty = qtyResult;
            }

            this.tradeData.offer.items.push({
                instanceId: item.instanceId,
                itemId: item.id,
                quantity: qty,
                bagSlot: slotIndex,
            });
            this.pushTradeUpdate();
            this.renderTradePanel();
        },

        setOfferGold: function(val) {
            this.commitOfferGold(val);
        },

        togglePetOffer: function(petId, monsterId, petName, isActive) {
            if (!this.tradeData || this.tradeData.locked || isActive) return;
            const idx = this.tradeData.offer.pets.findIndex(p => Number(p.petId) === Number(petId));
            if (idx >= 0) {
                this.tradeData.offer.pets.splice(idx, 1);
            } else {
                const full = (this.tradeData.pets || []).find(p => Number(p.pet_id) === Number(petId));
                this.tradeData.offer.pets.push({
                    petId,
                    monsterId: monsterId || full?.monster_id,
                    petName: petName || full?.pet_name,
                    level: full?.level,
                    hp: full?.hp,
                    mp: full?.mp,
                    exp: full?.exp,
                    bp: full?.bp,
                    creator_name: full?.creator_name,
                });
            }
            this.pushTradeUpdate();
            this.renderTradePanel();
        },

        onMyPetRowClick: function(petId, monsterId, petName, isActive, locked) {
            if (locked) {
                const offered = (this.tradeData.offer.pets || []).find(p => Number(p.petId) === Number(petId));
                const full = offered || (this.tradeData.pets || []).find(p => Number(p.pet_id) === Number(petId));
                if (full) {
                    this.showTradePetDetail({
                        petId: full.petId || full.pet_id,
                        monsterId: full.monsterId || full.monster_id,
                        petName: full.petName || full.pet_name,
                        level: full.level, hp: full.hp, mp: full.mp, exp: full.exp, bp: full.bp,
                        creator_name: full.creator_name,
                    });
                }
                return;
            }
            this.togglePetOffer(petId, monsterId, petName, isActive);
        },

        renderMyPetSection: function(locked) {
            const td = this.tradeData;
            let html = '<div class="trade-pet-list">';
            const pets = td.pets || [];
            if (!pets.length) {
                return html + '<div style="color:#8a6f48;font-size:10px;padding:6px 0;">無可交易寵物</div></div>';
            }

            pets.forEach((p, idx) => {
                const active = Number(p.is_active) === 1;
                const offered = this.isPetInOffer(p.pet_id);
                const petJson = JSON.stringify({
                    petId: p.pet_id, monsterId: p.monster_id, petName: p.pet_name,
                    level: p.level, hp: p.hp, mp: p.mp, exp: p.exp, bp: p.bp, creator_name: p.creator_name,
                }).replace(/"/g, '&quot;');
                const rowCls = 'trade-pet-item' + (offered ? ' offered' : '') + (active ? ' active-pet' : '') + (locked ? ' locked-select' : '');
                const checkClick = (locked || active) ? '' : 'ActionSystem.togglePetOffer(' + p.pet_id + ',\'' + (p.monster_id || '') + '\',\'' + (p.pet_name || '').replace(/'/g, '') + '\',false)';
                const infoClick = 'ActionSystem.onMyPetRowClick(' + p.pet_id + ',\'' + (p.monster_id || '') + '\',\'' + (p.pet_name || '').replace(/'/g, '') + '\',' + (active ? 'true' : 'false') + ',' + (locked ? 'true' : 'false') + ')';

                html += '<div class="' + rowCls + '">' +
                    '<div class="trade-pet-check' + (offered ? ' on' : '') + '" onclick="event.stopPropagation();' + checkClick + '">' + (offered ? '✓' : '') + '</div>' +
                    this.buildPetAvatarHtml(p.monster_id, 'trade-my-pet-' + idx, '0.42') +
                    '<div class="trade-pet-info" onclick="' + infoClick + '">' +
                        '<div class="trade-pet-name">' + (p.pet_name || p.monster_id) + '</div>' +
                        '<div class="trade-pet-meta">Lv.' + (p.level || 1) + (active ? ' · 出戰中' : '') + (offered ? ' · 已加入' : '') + '</div>' +
                    '</div>' +
                '</div>';
            });
            html += '</div>';
            return html;
        },

        lockTrade: function() {
            if (window.sendTradeLock) window.sendTradeLock();
        },

        unlockTrade: function() {
            if (window.sendTradeUnlock) window.sendTradeUnlock();
        },

        confirmTrade: function() {
            if (window.sendTradeConfirm) window.sendTradeConfirm();
        },

        cancelTrade: async function() {
            const ok = typeof window.confirmParchment === 'function'
                ? await window.confirmParchment('確定要取消交易嗎？')
                : confirm('確定要取消交易嗎？');
            if (ok) {
                if (window.sendTradeCancel) window.sendTradeCancel();
            }
        },

        drawTradeIcon: function(el, item) {
            if (!el || !item) return;
            el.innerHTML = '';
            if (window.BookSystem && typeof window.BookSystem.drawSingleIcon === 'function') {
                window.BookSystem.drawSingleIcon(el, { id: item.id || item.itemId, count: item.count || item.quantity }, true);
                return;
            }
            const db = window.ITEM_DATABASE;
            const dbData = db && db[String(item.id || item.itemId)];
            if (dbData) {
                const span = document.createElement('span');
                span.style.fontSize = '9px';
                span.textContent = dbData.name || '?';
                el.appendChild(span);
            }
        },

        renderOpponentPanel: function() {
            const td = this.tradeData;
            if (!td.oppLocked || !td.oppOffer || !td.oppOffer.locked) {
                return '<div class="trade-hidden">❓ 對方尚未鎖定</div>';
            }
            let html = '<div style="margin-bottom:4px;">💰 ' + (td.oppOffer.gold || 0).toLocaleString() + ' G</div>';
            if (td.oppOffer.items && td.oppOffer.items.length) {
                html += '<div style="margin-bottom:4px;font-weight:bold;">物品：</div>';
                td.oppOffer.items.forEach((item, i) => {
                    const info = this.formatTradeItemDesc(item);
                    const itemJson = JSON.stringify(item).replace(/"/g, '&quot;');
                    html += '<div class="trade-opp-item-row" onclick="ActionSystem.showTradeItemDetail(\'' + itemJson + '\')">' +
                        '<div class="trade-opp-item-icon trade-slot" id="opp-item-icon-' + i + '"></div>' +
                        '<div style="flex:1;min-width:0;">' +
                            '<div class="trade-opp-item-name">' + info.name + '</div>' +
                            '<div class="trade-opp-item-desc">' + info.description + '</div>' +
                        '</div>' +
                    '</div>';
                });
            }
            if (td.oppOffer.pets && td.oppOffer.pets.length) {
                html += '<div style="margin-top:6px;font-weight:bold;">寵物：</div>';
                td.oppOffer.pets.forEach((p, i) => {
                    const petJson = JSON.stringify(p).replace(/"/g, '&quot;');
                    html += '<div class="trade-opp-pet-row" onclick="ActionSystem.showTradePetDetail(\'' + petJson + '\')">' +
                        this.buildPetAvatarHtml(p.monsterId || p.monster_id, 'trade-opp-pet-' + i, '0.42') +
                        '<div class="trade-pet-info">' +
                            '<div class="trade-pet-name">' + (p.petName || p.pet_name || p.monsterId) + '</div>' +
                            '<div class="trade-pet-meta">Lv.' + (p.level || '?') + ' · 點擊查看能力</div>' +
                        '</div>' +
                    '</div>';
                });
            }
            if (!td.oppOffer.items?.length && !td.oppOffer.pets?.length && !td.oppOffer.gold) {
                html += '<div class="trade-hidden" style="padding:8px;">（無出價）</div>';
            }
            return html;
        },

        renderTradePanel: function() {
            const menu = document.getElementById('action-parchment-menu');
            const td = this.tradeData;
            if (!menu || !td) return;

            const goldInput = document.getElementById('trade-gold-input');
            const goldFocused = goldInput && document.activeElement === goldInput;
            const goldDraft = goldFocused ? goldInput.value : null;
            const goldSelStart = goldFocused ? goldInput.selectionStart : null;
            const goldSelEnd = goldFocused ? goldInput.selectionEnd : null;

            const locked = td.locked;
            const statusText = locked
                ? (td.confirmed ? '✅ 已確認，等待對方...' : '🔒 已鎖定')
                : '可編輯報價';

            let bagHtml = '';
            for (let i = 0; i < 20; i++) {
                const inOffer = td.bag[i] && this.isItemInOffer(td.bag[i].instanceId);
                const offerItem = (td.offer.items || []).find(it => Number(it.instanceId) === Number(td.bag[i]?.instanceId));
                bagHtml += '<div class="trade-slot' + (inOffer ? ' in-offer' : '') + (locked ? ' locked' : '') +
                    '" onclick="ActionSystem.toggleBagSlot(' + i + ')" id="bag-slot-' + i + '"' +
                    (offerItem && offerItem.quantity ? ' title="交易 ' + offerItem.quantity + ' 個"' : '') + '></div>';
            }

            const petHtml = this.renderMyPetSection(locked);
            const confirmDisabled = !td.bothLocked || td.confirmed;
            const confirmLabel = td.confirmed ? '等待對方確認...' : '✅ 確定交易';
            const goldValue = goldDraft !== null ? goldDraft : String(td.offer.gold || 0);

            menu.innerHTML =
                '<div class="action-menu-title">💱 與 ' + td.opponentName + ' 交易</div>' +
                '<div class="trade-status">' + statusText + '</div>' +
                '<div class="trade-cols">' +
                    '<div class="trade-col">' +
                        '<div class="trade-col-title">我的報價</div>' +
                        '<div class="trade-offer-box">' +
                            '<div class="trade-gold-row">💰 <input id="trade-gold-input" type="number" min="0" max="' + td.maxGold + '" value="' + goldValue + '"' +
                                (locked ? ' disabled' : ' oninput="ActionSystem.onGoldInput(this.value)" onblur="ActionSystem.commitOfferGold(this.value)"') + '> G' +
                            '</div>' +
                            petHtml +
                        '</div>' +
                    '</div>' +
                    '<div class="trade-col">' +
                        '<div class="trade-col-title">對方報價</div>' +
                        '<div class="trade-offer-box" id="opp-offer-box">' + this.renderOpponentPanel() + '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="trade-col-title">我的背包（點擊加入/移除報價，可疊物品會詢問數量）</div>' +
                '<div class="trade-inv-grid">' + bagHtml + '</div>' +
                (td.viewingPet ? this.buildPetDetailHtml(td.viewingPet) : '') +
                (td.viewingItem ? this.buildTradeItemDetailHtml(td.viewingItem) : '') +
                '<div class="trade-btn-row">' +
                    (locked
                        ? '<div class="trade-btn warn" onclick="ActionSystem.unlockTrade()">↩ 撤回</div>'
                        : '<div class="trade-btn primary" onclick="ActionSystem.lockTrade()">🔒 鎖定交易</div>') +
                    (td.bothLocked
                        ? '<div class="trade-btn primary' + (confirmDisabled ? ' disabled' : '') + '" onclick="ActionSystem.confirmTrade()">' + confirmLabel + '</div>'
                        : '') +
                    '<div class="trade-btn danger" onclick="ActionSystem.cancelTrade()">✕ 取消</div>' +
                '</div>';

            if (goldFocused) {
                const inp = document.getElementById('trade-gold-input');
                if (inp) {
                    inp.focus();
                    if (goldSelStart != null && goldSelEnd != null) {
                        try { inp.setSelectionRange(goldSelStart, goldSelEnd); } catch (_) {}
                    }
                }
            }

            for (let i = 0; i < 20; i++) {
                const item = td.bag[i];
                if (!item) continue;
                const slotEl = document.getElementById('bag-slot-' + i);
                const offerItem = (td.offer.items || []).find(it => Number(it.instanceId) === Number(item.instanceId));
                const drawItem = offerItem
                    ? { id: item.id, count: offerItem.quantity }
                    : item;
                this.drawTradeIcon(slotEl, drawItem);
            }
            if (td.oppOffer && td.oppOffer.items) {
                td.oppOffer.items.forEach((item, i) => {
                    this.drawTradeIcon(document.getElementById('opp-item-icon-' + i), item);
                });
            }
            this.initTradePetSprites();
        },
    };

    window.setTradeLock = setTradeLock;
}

initActionSystem();
