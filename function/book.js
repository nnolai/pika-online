// function/book.js - 成長與隊伍系統整合 (拍檔 跨界快取重置廣播 最終修正體) ❤️

function initBookSystem() {
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initBookSystem);
        return;
    }
    
    if (document.getElementById('book-overlay')) return;

    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes parchmentPopIn {
            0% { opacity: 0; transform: translate(-50%, -40%) scale(0.8); }
            100% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
        }
        #book-overlay { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; z-index: 10000; pointer-events: none; background: rgba(0, 0, 0, 0); transition: background 0.5s ease; }
        #parchment-menu { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: #e6c9a8; border: 4px solid #3e2723; width: 280px; padding: 10px; border-radius: 8px; box-shadow: 0 0 40px rgba(0,0,0,0.5); pointer-events: auto; opacity: 0; color: #3e2723; font-family: "Microsoft JhengHei", Arial, sans-serif; }
        #book-overlay.active { display: block; background: rgba(0, 0, 0, 0.6); pointer-events: auto; }
        #book-overlay.active #parchment-menu { opacity: 1; animation: parchmentPopIn 0.4s ease-out forwards; }
        .tab-box { display: flex; gap: 5px; margin-bottom: 10px; }
        .tab-btn { flex: 1; padding: 6px; background: #8d6e63; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: bold; }
        .tab-btn.active { background: #3e2723; }
        .profile-box { display: flex; gap: 10px; margin-bottom: 8px; border-bottom: 1px solid #8d6e63; padding-bottom: 8px; }
        .avatar-box { width: 50px; height: 50px; border: 2px solid #3e2723; background: #fff; overflow: hidden; border-radius: 4px; }
        .info-box { flex: 1; display: flex; flex-direction: column; gap: 2px; }
        .bar-container { height: 12px; background: #333; border-radius: 6px; border: 1px solid #222; position: relative; overflow: hidden; }
        .bar-fill { height: 100%; transition: width 0.3s; }
        .hp-bg { background: linear-gradient(to bottom, #4caf50, #2e7d32); }
        .mp-bg { background: linear-gradient(to bottom, #2196f3, #1565c0); }
        .bar-text { position: absolute; width: 100%; text-align: center; font-size: 9px; color: white; line-height: 10px; font-weight: bold; text-shadow: 1px 1px 1px #000; z-index: 2; }
        .exp-bar { height: 6px; background: #444; border-radius: 3px; margin-top: 2px; }
        .exp-fill { height: 100%; background: linear-gradient(to right, #ffeb3b, #f57f17); }
        .stat-section { font-size: 11px; color: #fff; background: #3e2723; padding: 1px 6px; border-radius: 3px; margin: 6px 0 3px; }
        .stat-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 3px; font-size: 12px; font-weight: bold; border-bottom: 1px dashed #8d6e63; }
        .stat-val { color: #1565c0; font-family: monospace; }
        .add-btn { background: #1565c0; color: #fff; border: none; width: 18px; height: 18px; border-radius: 3px; cursor: pointer; font-weight: bold; line-height: 18px; }
        .ele-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 3px; margin-top: 3px; }
        .ele-item { display: flex; justify-content: space-between; padding: 1px 5px; border-radius: 3px; color: #fff; font-size: 10px; font-weight: bold; }
        .bg-earth { background: #4caf50; } .bg-water { background: #2196f3; } .bg-fire { background: #f44336; } .bg-wind { background: #9e9d24; }

        .eq-paper-doll { display: flex; flex-direction: column; align-items: center; background: rgba(62, 39, 35, 0.08); padding: 12px 5px; border-radius: 5px; margin-bottom: 10px; border: 1px solid #8d6e63; }
        .eq-main-row { display: flex; align-items: center; gap: 6px; margin: 2px 0; }
        .eq-side-col { display: flex; flex-direction: column; gap: 12px; }
        .slot { width: 38px; height: 38px; background: rgba(0,0,0,0.4); border: 1px solid #34495e; display: flex; align-items: center; justify-content: center; position: relative; cursor: pointer; }
        .slot:hover { border-color: #f1c40f; }
        .slot-tag { position: absolute; bottom: -12px; width: 100%; text-align: center; font-size: 9px; color: #3e2723; font-weight: bold; white-space: nowrap; pointer-events: none; }
        .tag-top { bottom: auto; top: -12px; }
        
        .char-preview { width: 60px; height: 85px; background: rgba(0,0,0,0.3); border: 1px solid #3e2723; border-radius: 4px; display: flex; align-items: center; justify-content: center; overflow: hidden; position: relative; }
        
        .inv-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 3px; background: #2c3e50; padding: 5px; border: 2px solid #1a252f; border-radius: 4px; }
        .inv-slot { width: 44px; height: 44px; background: rgba(0,0,0,0.4); border: 1px solid #34495e; position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer; touch-action: none; }
        .inv-slot:hover { border-color: #f1c40f; }
        .inv-slot.dragging { opacity: 0.3; border: 2px dashed #ffea00; }
        
        .drag-proxy { position: fixed; pointer-events: none; z-index: 20000; width: 40px; height: 40px; opacity: 0.9; transform: scale(1.2); transition: none; filter: drop-shadow(0 0 5px rgba(255, 234, 0, 0.8)); }
        
        canvas.icon-img { width: 36px; height: 36px; image-rendering: pixelated; pointer-events: none; }
        .item-qty { position: absolute; bottom: 1px; right: 1px; color: #00ffcc; font-size: 9px; font-weight: bold; text-shadow: 1px 1px #000; pointer-events: none; }
        .menu-item { background: #d7b899; margin: 4px 0; padding: 6px; text-align: center; border-radius: 6px; cursor: pointer; border: 1px solid #a68b6d; font-weight: bold; font-size: 13px; }
        
        /* 🐾 Pet System Styles 🐾 */
        .pet-list-container { max-height: 350px; overflow-y: auto; background: #e6c9a8; padding: 5px; border-radius: 4px; border: 2px solid #3e2723; }
        .pet-card { display: flex; align-items: center; gap: 10px; background: #3e2723; padding: 8px; border-radius: 5px; margin-bottom: 5px; cursor: pointer; border-left: 5px solid transparent; transition: border-color 0.3s; }
        .pet-card:hover { background: #4e342e; }
        .pet-card.active { border-left-color: #ffc107; }
        .pet-image { width: 40px; height: 40px; background: #e6c9a8; border-radius: 4px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
        .pet-image canvas, .avatar-box canvas { width: 100%; height: 100%; image-rendering: pixelated; }
        .pet-info { flex: 1; color: white; min-width: 0; }
        .pet-name { font-weight: bold; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .pet-level { font-size: 10px; color: #bdbdbd; }
        .pet-status-tag { font-size: 9px; font-weight: bold; color: white; padding: 1px 4px; border-radius: 3px; }
        .status-active { background: #4caf50; }
        .status-resting { background: #757575; }
        .pet-actions { flex-shrink: 0; }
        .pet-actions button { padding: 3px 6px; font-size: 10px; border-radius: 3px; border: none; cursor: pointer; background-color: #8d6e63; color: white; }
        .pet-status-actions { display: flex; gap: 5px; margin-top: 10px; }
        .pet-status-actions button { flex: 1; padding: 6px; border-radius: 4px; border: none; color: white; font-weight: bold; cursor: pointer; }
        .btn-rename { background-color: #2196f3; }
        .btn-release { background-color: #f44336; }
        .pet-rename-container { display: flex; gap: 5px; margin-bottom: 8px; align-items: center; justify-content: center; }
        .pet-rename-container input { flex: 1; padding: 5px; border-radius: 3px; border: 1px solid #3e2723; font-size: 13px; text-align: center; }
        .pet-rename-container button { padding: 5px 8px; border-radius: 3px; border: none; background-color: #8d6e63; color: white; cursor: pointer; font-weight: bold; }

        /* ❤️【戰鬥位置設定】新增樣式 */
        .pos-select-box { display: flex; justify-content: center; gap: 10px; margin: 8px 0; }
        .pos-btn { width: 40px; height: 40px; border: 2px solid #8d6e63; background: #d7b899; color: #3e2723; font-size: 16px; font-weight: bold; border-radius: 5px; cursor: pointer; }
        .pos-btn.active { background: #3e2723; color: white; border-color: #ffc107; }
        .pos-btn:disabled { background: #757575; color: #bdbdbd; cursor: not-allowed; border-color: #555; }
    `;
    document.head.appendChild(style);

    const overlay = document.createElement('div');
    overlay.id = 'book-overlay';
    overlay.onclick = function(e) { if(e.target.id === 'book-overlay') BookSystem.close(); };
    document.body.appendChild(overlay);

    window.BookSystem = {
        API_BASE: 'http://localhost:3001', 
        currentPageData: null,
        boundHandleMove: null,
        boundHandleEnd: null,
        previewAnimFrame: null, 
        dragData: {
            startIndex: null,
            isDragging: false,
            startX: 0,
            startY: 0,
            proxyEl: null,
            slotElem: null
        },
        
        petAnimationManager: {
            petIdleImg: null,
            petRunImg: null,
            config: { fW: 96, fH: 96, totalFrames: 8, idleFpsInterval: 1000 / 4, runFpsInterval: 1000 / 8 },
            canvasesToUpdate: [],
            animationFrameId: null,
            isInitialized: false,

            init: function() {
                if (this.isInitialized) return;
                this.petIdleImg = new Image();
                this.petIdleImg.src = 'pet/pet_idle.webp';
                this.petRunImg = new Image();
                this.petRunImg.src = 'pet/pet_run.webp';
                this.isInitialized = true;
            },

            add: function(canvas, monsterId, scale = 1.0, animType = 'idle') {
                let mIdStr = String(monsterId);
                const monsterIdNumber = mIdStr.includes('_') ? parseInt(mIdStr.split('_')[1]) : parseInt(mIdStr);
                if (isNaN(monsterIdNumber)) return;
                this.canvasesToUpdate.push({ 
                    ctx: canvas.getContext('2d'), 
                    monsterId: monsterIdNumber, 
                    w: canvas.width, 
                    h: canvas.height, 
                    scale: scale,
                    animType: animType
                });
            },

            start: function() {
                this.init();
                if (this.animationFrameId) this.stop();
                const loop = () => {
                    this.drawAllFrames();
                    this.animationFrameId = requestAnimationFrame(loop);
                };
                this.animationFrameId = requestAnimationFrame(loop);
            },

            stop: function() {
                if (this.animationFrameId) {
                    cancelAnimationFrame(this.animationFrameId);
                    this.animationFrameId = null;
                }
                this.canvasesToUpdate = [];
            },

            drawAllFrames: function() {
                const now = Date.now();
                this.canvasesToUpdate.forEach(item => {
                    const isRun = item.animType === 'run';
                    const img = isRun ? this.petRunImg : this.petIdleImg;

                    if (!img || !img.complete || img.naturalWidth === 0) return;

                    const interval = isRun ? this.config.runFpsInterval : this.config.idleFpsInterval;
                    const currentFrame = Math.floor(now / interval) % this.config.totalFrames;
                    const srcX = currentFrame * this.config.fW;

                    item.ctx.clearRect(0, 0, item.w, item.h);
                    item.ctx.imageSmoothingEnabled = false;
                    
                    const rowIndex = Math.max(0, item.monsterId - 1);
                    const srcY = rowIndex * this.config.fH;
                    
                    const destW = this.config.fW * item.scale;
                    const destH = this.config.fH * item.scale;
                    
                    item.ctx.drawImage(
                        img, 
                        srcX, srcY, this.config.fW, this.config.fH,
                        (item.w - destW) / 2, (item.h - destH) / 2, destW, destH
                    );
                });
            }
        },

        calculateCombatStats: function(bp) {
            const v = bp.vit || 0, s = bp.str || 0, t = bp.tgh || 0, a = bp.agi || 0, m = bp.mag || 0;
            return {
                maxHp: Math.floor(20 + v * 8 + s * 2 + t * 2 - m * 0.3),
                maxMp: Math.floor(20 + m * 10 + v + s + t),
                atk: Math.floor(s * 2.3 + v * 0.2 + t * 0.2 - m * 0.1),
                def: Math.floor(t * 2.3 + v * 0.2 + s * 0.2 - m * 0.1),
                agi: Math.floor(a * 2 + v * 0.2 + s * 0.2 + t * 0.2),
                hit: Math.min(100, 90 + (a * 0.1)).toFixed(1),
                avd: (5 + (a * 0.15)).toFixed(1)
            };
        },

        open: function() {
            if (!window.ITEM_DATABASE) {
                alert("主人～美子還在整理物品圖鑑，請等幾秒鐘再試試看喔！❤️");
                return;
            }
            const el = document.getElementById('book-overlay');
            if (!document.getElementById('parchment-menu')) {
                const menu = document.createElement('div');
                menu.id = 'parchment-menu';
                el.appendChild(menu);
            }
            this.renderMainMenu();
            el.style.display = 'block';
            setTimeout(() => { el.classList.add('active'); }, 10);
            
            this.boundHandleMove = this.handleMove.bind(this);
            this.boundHandleEnd = this.handleEnd.bind(this);
            window.addEventListener('mousemove', this.boundHandleMove);
            window.addEventListener('touchmove', this.boundHandleMove, { passive: false });
            window.addEventListener('mouseup', this.boundHandleEnd);
            window.addEventListener('touchend', this.boundHandleEnd);
        },

        renderMainMenu: function() {
            this.petAnimationManager.stop();
            document.getElementById('parchment-menu').innerHTML = 
                '<div class="menu-title" style="text-align:center; font-weight:bold; margin-bottom:5px;">📜 冒險手冊</div>' +
                '<div class="menu-item" onclick="BookSystem.action(\'人物狀態\')">👤 人物狀態</div>' +
                '<div class="menu-item" onclick="BookSystem.action(\'裝備物品\')">🎒 裝備物品</div>' +
                '<div class="menu-item" onclick="BookSystem.action(\'我的寵物\')">🐾 我的寵物</div>' +
                '<div class="menu-item" onclick="BookSystem.action(\'加入隊伍\')">🤝 加入隊伍</div>' +
                '<div class="menu-item" onclick="BookSystem.action(\'離開隊伍\')">🏃 離開隊伍</div>' +
                '<div class="menu-item" onclick="BookSystem.action(\'立即存檔\')">💾 立即存檔</div>' +
                '<div style="text-align:center; margin-top:5px; cursor:pointer; font-size:11px;" onclick="BookSystem.close()">[ 關閉 ]</div>';
        },

        renderInventoryPage: async function() {
            this.petAnimationManager.stop();
            const menu = document.getElementById('parchment-menu');
            menu.innerHTML = '<div style="text-align:center; padding:20px;">🎒 正在翻找包包...</div>';

            try {
                const localData = JSON.parse(localStorage.getItem('game_user_data'));
                const username = localData ? localData.username : null;
                if (!username) {
                    throw new Error("無法獲取用戶名，請先登入！");
                }
                const res = await fetch(this.API_BASE + '/get-inventory?username=' + username);
                if (!res.ok) {
                    throw new Error(`伺服器回應錯誤: ${res.status} ${res.statusText}`);
                }
                const dbItems = await res.json();

                window.playerInventory = new Array(20).fill(null);
                window.playerEquipment = { head: null, weapon: null, body: null, feet: null, acc1: null, acc2: null, acc3: null, acc4: null };
                
                dbItems.forEach(function(item) {
                    const slot = parseInt(item.slot_id);
                    const itemData = {
                        id: item.item_id,
                        count: item.quantity,
                        instanceId: item.instance_id,
                        stats: { atk: item.atk, def: item.def }
                    };
                    
                    if (slot >= 0 && slot < 20) {
                        window.playerInventory[slot] = itemData;
                    } else if (slot >= 21 && slot <= 28) {
                        const eqMap = { 21:'head', 22:'weapon', 23:'body', 24:'feet', 25:'acc1', 26:'acc2', 27:'acc3', 28:'acc4' };
                        if (eqMap[slot]) window.playerEquipment[eqMap[slot]] = itemData;
                    }
                });

                let invHTML = '';
                for(let i=0; i<20; i++) {
                    invHTML += '<div class="inv-slot" id="inv-slot-' + i + '" ' +
                        'onmousedown="BookSystem.handleStart(event, ' + i + ')" ' +
                        'ontouchstart="BookSystem.handleStart(event, ' + i + ')"></div>';
                }

                menu.innerHTML = 
                    '<div style="text-align:center; font-weight:bold; margin-bottom:8px;">🎒 裝備物品</div>' +
                    '<div class="eq-paper-doll">' +
                        '<div class="slot" id="slot-head" style="margin-bottom: -8px; z-index: 10;" onclick="BookSystem.unequip(\'head\')"><span class="slot-tag tag-top">頭部</span></div>' +
                        '<div class="eq-main-row">' +
                            '<div class="eq-side-col">' +
                                '<div class="slot" id="slot-acc1" onclick="BookSystem.unequip(\'acc1\')"><span class="slot-tag tag-top">飾品一</span></div>' +
                                '<div class="slot" id="slot-weapon" onclick="BookSystem.unequip(\'weapon\')"><span class="slot-tag">武器</span></div>' +
                                '<div class="slot" id="slot-acc3" onclick="BookSystem.unequip(\'acc3\')"><span class="slot-tag">飾品三</span></div>' +
                            '</div>' +
                            '<div class="char-preview" id="char-preview-box"></div>' + 
                            '<div class="eq-side-col">' +
                                '<div class="slot" id="slot-acc2" onclick="BookSystem.unequip(\'acc2\')"><span class="slot-tag tag-top">飾品二</span></div>' +
                                '<div class="slot" id="slot-body" onclick="BookSystem.unequip(\'body\')"><span class="slot-tag">防具</span></div>' +
                                '<div class="slot" id="slot-acc4" onclick="BookSystem.unequip(\'acc4\')"><span class="slot-tag">飾品四</span></div>' +
                            '</div>' +
                        '</div>' +
                        '<div class="slot" id="slot-feet" style="margin-top: -8px; z-index: 10;" onclick="BookSystem.unequip(\'feet\')"><span class="slot-tag">鞋子</span></div>' +
                    '</div>' +
                    '<div class="inv-grid" id="main-inventory">' + invHTML + '</div>' +
                    '<div style="text-align:right; font-weight:bold; color:#8b5a2b; font-size:12px; margin-top:5px;">' +
                        '💰 GOLD: <span id="inv-gold-val">' + (window.userData ? window.userData.gold : 0) + '</span>' +
                    '</div>' +
                    '<div class="menu-item" style="margin-top:5px; background:#8d6e63; color:white;" onclick="BookSystem.renderMainMenu()">⬅️ 返回</div>';
                
                this.drawIcons();
                this.drawCharacterPreview();
            } catch (err) {
                console.error("【背包系統錯誤】無法從伺服器獲取物品:", err);
                menu.innerHTML = '<div style="text-align:center; padding:20px; color:red;">美子連不上伺服器...😭<br><small>詳細原因請查看瀏覽器控制台 (F12)</small></div>';
            }
        },

        drawCharacterPreview: function() {
            const previewBox = document.getElementById('char-preview-box');
            if (!previewBox) return;
            previewBox.innerHTML = '';

            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            const skinId = localData ? Number(localData.skin_id || 0) : 0;
            const cfg = window.heroConfig;
            const idleImg = window.allSkinAssets[skinId].idle;

            if (!cfg || !idleImg) {
                previewBox.innerText = "資源錯誤";
                return;
            }

            const cvs = document.createElement('canvas');
            cvs.width = 60;
            cvs.height = 85;
            const ctx = cvs.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            previewBox.appendChild(cvs);

            if (this.previewAnimFrame) cancelAnimationFrame(this.previewAnimFrame);

            const self = this;
            const HERO_SCALE = 0.22;

            const renderLoop = () => {
                if (!document.getElementById('char-preview-box')) return; 

                ctx.clearRect(0, 0, 60, 85);
                const now = Date.now();
                const f = Math.floor(now / 150) % cfg.frameData.totalFrames;
                const r = cfg.getFrameRect(f);
                
                const dW = cfg.frameData.fW * HERO_SCALE;
                const dH = cfg.frameData.fH * HERO_SCALE;
                
                const dx = (60 - dW) / 2;
                const dy = (85 - dH) / 2 + 5;
                
                ctx.drawImage(idleImg, r.x, r.y, r.width, r.height, dx, dy, dW, dH);
                
                self.previewAnimFrame = requestAnimationFrame(renderLoop);
            };
            
            renderLoop();
        },

        handleStart: function(e, index) {
            if (!window.playerInventory[index]) return;
            this.dragData.startIndex = index;
            this.dragData.startX = e.clientX || (e.touches && e.touches[0].clientX);
            this.dragData.startY = e.clientY || (e.touches && e.touches[0].clientY);
            this.dragData.isDragging = false; 
            this.dragData.slotElem = document.getElementById('inv-slot-' + index);
        },

        handleMove: function(e) {
            if (this.dragData.startIndex !== null) {
                const point = e.touches ? e.touches[0] : e;
                
                if (!this.dragData.isDragging) {
                    if (Math.abs(point.clientX - this.dragData.startX) > 3 || Math.abs(point.clientY - this.dragData.startY) > 3) {
                        this.dragData.isDragging = true;
                        this.dragData.slotElem.classList.add('dragging');
                        
                        const canvas = this.dragData.slotElem.querySelector('canvas');
                        if (canvas) {
                            const proxy = document.createElement('canvas');
                            proxy.className = 'drag-proxy';
                            proxy.width = canvas.width;
                            proxy.height = canvas.height;
                            proxy.getContext('2d').drawImage(canvas, 0, 0); 
                            
                            document.body.appendChild(proxy);
                            this.dragData.proxyEl = proxy;
                            this.updateProxyPos(point); 
                        }
                    }
                }
                
                if (this.dragData.isDragging) {
                    if (e.cancelable) e.preventDefault();
                    this.updateProxyPos(point);
                }
            }
        },

        updateProxyPos: function(point) {
            if (this.dragData.proxyEl) {
                this.dragData.proxyEl.style.left = (point.clientX - 20) + 'px';
                this.dragData.proxyEl.style.top = (point.clientY - 20) + 'px';
            }
        },

        handleEnd: async function(e) {
            if (this.dragData.isDragging) {
                const point = e.changedTouches ? e.changedTouches[0] : e;
                const target = document.elementFromPoint(point.clientX, point.clientY);
                const targetSlot = target ? target.closest('.inv-slot') : null;

                if (targetSlot) {
                    const endIndex = parseInt(targetSlot.id.replace('inv-slot-', ''));
                    if (this.dragData.startIndex !== endIndex) {
                        await this.swapItems(this.dragData.startIndex, endIndex);
                    }
                }
            } else if (this.dragData.startIndex !== null) {
                this.handleInvClick(this.dragData.startIndex);
            }
            
            if (this.dragData.proxyEl) this.dragData.proxyEl.remove();
            document.querySelectorAll('.inv-slot').forEach(s => s.classList.remove('dragging'));
            this.dragData = { startIndex: null, isDragging: false, startX: 0, startY: 0, proxyEl: null, slotElem: null };
        },

        swapItems: async function(from, to) {
            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            const username = localData ? localData.username : null;
            if (!username) return;

            const itemA = window.playerInventory[from];
            const itemB = window.playerInventory[to];

            const temp = window.playerInventory[from];
            window.playerInventory[from] = window.playerInventory[to];
            window.playerInventory[to] = temp;
            this.drawIcons();

            const swaps = [];
            if (itemA) swaps.push({ instanceId: itemA.instanceId, newSlot: to });
            if (itemB) swaps.push({ instanceId: itemB.instanceId, newSlot: from });

            if (swaps.length === 0) return;

            try {
                const response = await fetch(this.API_BASE + '/update-inventory-slots', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: username, swaps: swaps })
                });
                const result = await response.json();
                if (result.success) {
                    console.log(`✅ [美子筆記] 位置 ${from} 與 ${to} 存檔成功！`);
                }
            } catch (err) {
                console.error("嗚...同步失敗：", err);
            }
        },

        drawIcons: function() {
            const inventory = window.playerInventory || [];
            const self = this;
            inventory.forEach(function(item, index) {
                const slot = document.getElementById('inv-slot-' + index);
                if (slot) {
                    slot.innerHTML = ''; 
                    if (item && item.id !== undefined) self.drawSingleIcon(slot, item, true);
                }
            });

            const eq = window.playerEquipment || {};
            const eqSlots = ["head", "weapon", "body", "feet", "acc1", "acc2", "acc3", "acc4"];
            eqSlots.forEach(function(slotKey) {
                const eqItem = eq[slotKey];
                const slotEl = document.getElementById('slot-' + slotKey);
                if (slotEl) {
                    const existing = slotEl.querySelectorAll('canvas, .item-qty');
                    for(let i=0; i<existing.length; i++) existing[i].remove();
                    if (eqItem) self.drawSingleIcon(slotEl, eqItem, false);
                }
            });
        },

        drawSingleIcon: function(slot, item, isInv) {
            const db = window.ITEM_DATABASE;
            if (!db) return; 

            const dbData = db[String(item.id)];
            if (!dbData) return;

            let iconID = (dbData.iconID !== undefined) ? dbData.iconID : parseInt(item.id);
            
            if (window.getItemSpriteInfo) {
                const sprite = window.getItemSpriteInfo(iconID);
                if (!sprite || !sprite.sheet) return;

                const cvs = document.createElement('canvas');
                cvs.className = 'icon-img';
                cvs.width = 41; cvs.height = 40;
                const ctx = cvs.getContext('2d');
                ctx.imageSmoothingEnabled = false;

                const draw = function() {
                    ctx.clearRect(0, 0, 41, 40);
                    ctx.drawImage(sprite.sheet, sprite.sx, sprite.sy, sprite.sw, sprite.sh, 0, 0, 41, 40);
                };

                if (sprite.sheet.complete) draw(); else sprite.sheet.onload = draw;
                slot.appendChild(cvs);
            }
            
            if (isInv && item.count > 1) {
                const qty = document.createElement('div');
                qty.className = 'item-qty';
                qty.innerText = item.count;
                slot.appendChild(qty);
            }
        },

        handleInvClick: async function(index) {
            if (!window.playerInventory || !window.playerInventory[index]) return;
            const item = window.playerInventory[index];
            const db = window.ITEM_DATABASE;
            if (!db) return;

            const dbData = db[String(item.id)];
            if (!dbData) return;

            const equippableTypes = ['weapon', 'armor', 'head', 'feet', 'acc', 'body'];
            if (!equippableTypes.includes(dbData.type)) {
                alert("主人～ " + dbData.name + " 是消耗品或任務道具，不能穿在身上啦！");
                return;
            }

            if (!window.playerEquipment) window.playerEquipment = {};
            let targetSlotHTML = dbData.type;
            
            if (targetSlotHTML === 'acc') {
                targetSlotHTML = !window.playerEquipment.acc1 ? 'acc1' : 
                                 (!window.playerEquipment.acc2 ? 'acc2' : 
                                 (!window.playerEquipment.acc3 ? 'acc3' : 'acc4'));
            }

            const htmlToSqlMap = { 'head':21, 'weapon':22, 'body':23, 'feet':24, 'acc1':25, 'acc2':26, 'acc3':27, 'acc4':28 };
            const sqlSlotId = htmlToSqlMap[targetSlotHTML];

            try {
                const res = await fetch(this.API_BASE + '/equip-item', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ instance_id: item.instanceId, target_slot: sqlSlotId })
                });
                const result = await res.json();
                if (result.success) {
                    console.log("✅ 主人成功裝備了: " + dbData.name);
                    this.renderInventoryPage();
                }
            } catch (e) {
                console.error("嗚...連線失敗", e);
            }
        },

        unequip: async function(slotKey) {
            if (!window.playerEquipment || !window.playerEquipment[slotKey]) return;
            
            const eqItem = window.playerEquipment[slotKey];
            const emptyIndex = window.playerInventory.findIndex(i => i === null);
            if (emptyIndex === -1) {
                alert("主人～包包已經滿了，脫下來會掉到地上喔！請先清理包包！");
                return;
            }

            try {
                const res = await fetch(this.API_BASE + '/equip-item', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ instance_id: eqItem.instanceId, target_slot: emptyIndex })
                });
                const result = await res.json();
                if (result.success) {
                    console.log(`❌ 脫下了裝備`);
                    this.renderInventoryPage();
                }
            } catch (e) {
                console.error("嗚...脫裝備失敗", e);
            }
        },

        showStatus: async function(tab = 'basic') {
            this.petAnimationManager.stop();
            try {
                const localData = JSON.parse(localStorage.getItem('game_user_data'));
                const charId = localData ? (localData.char_id || localData.id) : null;
                const res = await fetch(this.API_BASE + '/get-ability/' + charId);
                const data = await res.json();
                if (data.success) {
                    this.currentPageData = data.ability;
                    this.renderStatusPage(tab);
                }
            } catch (e) { this.renderMainMenu(); }
        },

        renderStatusPage: function(tab) {
            const p = this.currentPageData;
            if (!p) return;
            const menu = document.getElementById('parchment-menu');
            const combat = this.calculateCombatStats(p.bp);
            const ele = p.ele || { earth:0, water:0, fire:0, wind:0 };
            const avatarPath = (p.skin_id || 0) === 0 ? "model/icon.jpg" : "model" + (Number(p.skin_id) + 1) + "/icon.jpg";
            const hpPer = Math.min(100, (p.hp / combat.maxHp) * 100);
            const mpPer = Math.min(100, (p.mp / combat.maxMp) * 100);
            const nextExp = Math.pow(p.level, 4);
            const expPer = Math.min(100, (p.exp / nextExp) * 100);

            let contentHTML = "";
            if (tab === 'basic') {
                const attrMap = { vit: "體力", str: "力量", tgh: "強度", agi: "速度", mag: "魔法" };
                for (let key in attrMap) {
                    contentHTML += '<div class="stat-row">' +
                        '<span>' + attrMap[key] + '</span>' +
                        '<span class="stat-val">' + (p.bp[key] || 0) + '</span>' +
                        (p.bp_points > 0 ? '<button class="add-btn" onclick="BookSystem.addPoint(\'' + key + '\')">+</button>' : '<span></span>') +
                    '</div>';
                }
            } else {
                contentHTML = 
                    '<div class="stat-row"><span>攻擊 ATK</span><span class="stat-val">' + combat.atk + '</span></div>' +
                    '<div class="stat-row"><span>防禦 DEF</span><span class="stat-val">' + combat.def + '</span></div>' +
                    '<div class="stat-row"><span>敏捷 AGI</span><span class="stat-val">' + combat.agi + '</span></div>' +
                    '<div class="stat-row"><span>命中 HIT</span><span class="stat-val">' + combat.hit + '%</span></div>' +
                    '<div class="stat-row"><span>閃避 AVD</span><span class="stat-val">' + combat.avd + '%</span></div>';
            }
            
            // ❤️【戰鬥位置設定】邏輯判斷
            const isPetActive = window.player && window.player.active_pet;
            let currentPos = p.battle_pos || 1;
            if (isPetActive && currentPos === 2) {
                currentPos = 1; // 如果寵物出戰，且玩家位置在2，則自動修正為1
            }

            menu.innerHTML = 
                '<div class="tab-box">' +
                    '<button class="tab-btn ' + (tab === 'basic' ? 'active' : '') + '" onclick="BookSystem.renderStatusPage(\'basic\')">基礎 BP</button>' +
                    '<button class="tab-btn ' + (tab === 'combat' ? 'active' : '') + '" onclick="BookSystem.renderStatusPage(\'combat\')">戰鬥能力</button>' +
                '</div>' +
                '<div class="profile-box">' +
                    '<div class="avatar-box"><img src="' + avatarPath + '" style="width:100%; height:100%; object-fit:cover;"></div>' +
                    '<div class="info-box">' +
                        '<div style="font-size:13px; font-weight:bold;">' + p.char_name + ' <span style="color:#d35400; font-size:10px;">Lv.' + p.level + '</span></div>' +
                        '<div class="bar-container">' +
                            '<div class="bar-text">' + p.hp + ' / ' + combat.maxHp + '</div>' +
                            '<div class="bar-fill hp-bg" style="width:' + hpPer + '%"></div>' +
                        '</div>' +
                        '<div class="bar-container">' +
                            '<div class="bar-text">' + p.mp + ' / ' + combat.maxMp + '</div>' +
                            '<div class="bar-fill mp-bg" style="width:' + mpPer + '%"></div>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
                '<div style="font-size:10px; font-weight:bold; display:flex; justify-content:space-between; margin-top:2px;">' +
                    '<span>EXP</span><span>' + p.exp + ' / ' + nextExp + '</span>' +
                '</div>' +
                '<div class="exp-bar"><div class="exp-fill" style="width:' + expPer + '%"></div></div>' +
                '<div class="stat-section">' + (tab === 'basic' ? '屬性配點 (BP: ' + p.bp_points + ')' : '詳細戰鬥數據') + '</div>' +
                contentHTML +
                '<div class="stat-section">元素屬性</div>' +
                '<div class="ele-grid">' +
                    '<div class="ele-item bg-earth"><span>地</span><span>' + ele.earth + '</span></div>' +
                    '<div class="ele-item bg-water"><span>水</span><span>' + ele.water + '</span></div>' +
                    '<div class="ele-item bg-fire"><span>火</span><span>' + ele.fire + '</span></div>' +
                    '<div class="ele-item bg-wind"><span>風</span><span>' + ele.wind + '</span></div>' +
                '</div>' +
                // ❤️【戰鬥位置設定】顯示區域
                '<div class="stat-section" style="margin-top: 10px;">戰鬥位置設定</div>' +
                `<div style="font-size: 10px; color: #3e2723; text-align: center; margin: 5px 0;">${isPetActive ? '寵物出戰中，自動佔據 2 號位' : '選擇你在戰鬥中的初始站位'}</div>` +
                this.getBattlePositionButtonsHTML(currentPos) +

                '<div class="menu-item" style="margin-top:10px; background:#8d6e63; color:white; padding:5px;" onclick="BookSystem.renderMainMenu()">⬅️ 返回</div>';
        },

        getBattlePositionButtonsHTML: function(currentPos) {
            let html = '<div class="pos-select-box">';
            const isPetActive = window.player && window.player.active_pet;
            [1, 2, 3].forEach(pos => {
                const isActive = (currentPos === pos);
                const isDisabled = isPetActive && pos === 2;
                html += `<button 
                    class="pos-btn ${isActive ? 'active' : ''}" 
                    ${isDisabled ? 'disabled' : ''} 
                    onclick="BookSystem.setBattlePosition(${pos})">
                    ${pos}
                </button>`;
            });
            html += '</div>';
            return html;
        },

        setBattlePosition: async function(pos) {
            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            const charId = localData ? (localData.char_id || localData.id) : null;
            if (!charId) return alert("無法獲取角色資訊！");

            if (window.player && window.player.active_pet && pos === 2) {
                alert("寵物出戰時，無法選擇中間位置！寵物會自動佔據2號位。");
                return;
            }

            try {
                const res = await fetch(this.API_BASE + '/set-battle-position', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ charId: charId, position: pos })
                });
                const result = await res.json();

                if (result.success) {
                    console.log(`✅ [Book] 戰鬥位置已儲存: ${pos}`);
                    if (this.currentPageData) {
                        this.currentPageData.battle_pos = pos;
                    }
                    if (window.player) {
                        window.player.battle_pos = pos;
                    }
                    const activeTabBtn = document.querySelector('#parchment-menu .tab-btn.active');
                    const currentTab = activeTabBtn && activeTabBtn.innerText.includes('基礎') ? 'basic' : 'combat';
                    this.renderStatusPage(currentTab);

                } else {
                    throw new Error(result.message || "更新失敗");
                }
            } catch (err) {
                alert(`設定位置失敗: ${err.message}`);
            }
        },

        addPoint: async function(attr) {
            try {
                const localData = JSON.parse(localStorage.getItem('game_user_data'));
                const charId = localData ? (localData.char_id || localData.id) : null;
                const res = await fetch(this.API_BASE + '/add-point', {
                    method: 'POST', 
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ charId: charId, attr: attr })
                });
                const data = await res.json();
                if (data.success) {
                    this.showStatus('basic');
                    if (window.myBattleBP) {
                        window.myBattleBP[attr] = (window.myBattleBP[attr] || 0) + 1;
                        const battleCache = { bp: window.myBattleBP, skin: window.mySelectedSkin || 0 };
                        sessionStorage.setItem('player_battle_data', JSON.stringify(battleCache));
                    }
                }
            } catch (err) { alert("通訊失敗"); }
        },

        // 🐾 --- PET SYSTEM FUNCTIONS (NEW & SQL-CONNECTED) --- 🐾
        renderPetPage: async function() {
            this.petAnimationManager.stop();
            const menu = document.getElementById('parchment-menu');
            menu.innerHTML = '<div style="text-align:center; padding:20px; color:black;">🐾 正在連接寵物伺服器...</div>';
            
            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            const charId = localData ? (localData.char_id || localData.id) : null;
            const pets = await this.fetchPets(charId);

            let petListHTML = pets.slice(0, 5).map(pet => {
                const isActive = pet.is_active;
                const petDataString = JSON.stringify(pet).replace(/"/g, '&quot;');

                return `
                    <div class="pet-card ${isActive ? 'active' : ''}" data-pet-id="${pet.pet_id}" onclick='BookSystem.renderPetStatusPage(${petDataString})'>
                        <div class="pet-image">
                            <canvas width="40" height="40" class="pet-canvas" data-monster-id="${pet.monster_id}"></canvas>
                        </div>
                        <div class="pet-info">
                            <div class="pet-name">${pet.pet_name} <span class="pet-level">Lv.${pet.level}</span></div>
                            <div class="pet-status-tag ${isActive ? 'status-active' : 'status-resting'}">${isActive ? '出戰中' : '休息中'}</div>
                        </div>
                        <div class="pet-actions">
                             <button onclick="BookSystem.updatePetStatus(event, ${pet.pet_id}, ${!isActive})">${isActive ? '休息' : '出戰'}</button>
                        </div>
                    </div>
                `;
            }).join('');

            if (pets.length === 0) {
                petListHTML = '<div style="color:black; text-align:center; padding: 20px 0;">尚未擁有任何寵物</div>';
            }

            menu.innerHTML = `
                <div style="text-align:center; font-weight:bold; margin-bottom:8px;">🐾 我的寵物</div>
                <div class="pet-list-container">${petListHTML}</div>
                <div class="menu-item" style="margin-top:10px; background:#8d6e63; color:white;" onclick="BookSystem.renderMainMenu()">⬅️ 返回</div>
            `;

            // --- Start Animation ---
            document.querySelectorAll('.pet-canvas').forEach(canvas => {
                this.petAnimationManager.add(canvas, canvas.dataset.monsterId, 0.45, 'idle');
            });
            this.petAnimationManager.start();
        },

        renderPetStatusPage: function(pet, isRenaming = false) {
             this.petAnimationManager.stop();
             const menu = document.getElementById('parchment-menu');
             const petDataString = JSON.stringify(pet).replace(/"/g, '&quot;');
             const originalName = (window.MonsterDB && window.MonsterDB[pet.monster_id]) ? window.MonsterDB[pet.monster_id].name : pet.pet_name;

             const totalBP = 40 + (pet.level - 1) * 5;
             const growthRates = pet.bp;
             const currentBP = {
                 vit: Math.floor(totalBP * (growthRates.vit / 100)),
                 str: Math.floor(totalBP * (growthRates.str / 100)),
                 tgh: Math.floor(totalBP * (growthRates.tgh / 100)),
                 agi: Math.floor(totalBP * (growthRates.agi / 100)),
                 mag: Math.floor(totalBP * (growthRates.mag / 100))
             };

             const combat = this.calculateCombatStats(currentBP);

             const hpPer = Math.min(100, (pet.hp / combat.maxHp) * 100);
             const mpPer = Math.min(100, (pet.mp / combat.maxMp) * 100);
             const nextExp = Math.pow(pet.level, 4);
             const expPer = Math.min(100, (pet.exp / nextExp) * 100);

             let bpContentHTML = "";
             const attrMap = { vit: "體力", str: "力量", tgh: "強度", agi: "速度", mag: "魔法" };
             for (let key in attrMap) {
                bpContentHTML += `<div class="stat-row"><span>${attrMap[key]}</span><span class="stat-val">${currentBP[key] || 0}</span></div>`;
             }

             let nameSectionHTML = '';
             let actionButtonsHTML = '';
             let creatorInfoHTML = '';

             if (pet.creator_name) {
                creatorInfoHTML = `<div style="font-size: 10px; color: #3e2723; text-align: center; margin-bottom: 5px; font-weight: bold;">由 ${pet.creator_name} 創造</div>`;
             }

             if (isRenaming) {
                nameSectionHTML = `
                    <div class="pet-rename-container">
                        <input type="text" id="pet-rename-input" value="${pet.pet_name}" maxlength="7" placeholder="輸入新名字(最多7字)">
                        <button onclick='BookSystem.handleSaveName(${petDataString})'>儲存</button>
                        <button onclick='document.getElementById("pet-rename-input").value = "${originalName}"'>重置</button>
                    </div>
                `;
                 actionButtonsHTML = `
                    <div class="pet-status-actions">
                         <button class="btn-release" onclick='BookSystem.confirmReleasePet(${petDataString})'>放生</button>
                    </div>
                 `;
            } else {
                nameSectionHTML = `<div style="text-align:center; font-weight:bold; margin-bottom:8px;">${pet.pet_name} 的狀態</div>`;
                actionButtonsHTML = `
                    <div class="pet-status-actions">
                         <button class="btn-rename" onclick='BookSystem.renderPetStatusPage(${petDataString}, true)'>命名</button>
                         <button class="btn-release" onclick='BookSystem.confirmReleasePet(${petDataString})'>放生</button>
                    </div>
                `;
            }

             menu.innerHTML = `
                ${nameSectionHTML}
                ${creatorInfoHTML}
                <div class="profile-box"> 
                    <div class="avatar-box" style="background: #e6c9a8;">
                         <canvas width="50" height="50" class="pet-canvas" data-monster-id="${pet.monster_id}"></canvas>
                    </div>
                    <div class="info-box">
                        <div style="font-size:13px; font-weight:bold;">${pet.pet_name} <span style="color:#d35400; font-size:10px;">Lv.${pet.level}</span></div>
                        <div class="bar-container">
                            <div class="bar-text">${pet.hp} / ${combat.maxHp}</div>
                            <div class="bar-fill hp-bg" style="width:${hpPer}%"></div>
                        </div>
                        <div class="bar-container">
                            <div class="bar-text">${pet.mp} / ${combat.maxMp}</div>
                            <div class="bar-fill mp-bg" style="width:${mpPer}%"></div>
                        </div>
                    </div>
                </div>
                <div style="font-size:10px; font-weight:bold; display:flex; justify-content:space-between; margin-top:2px;">
                    <span>EXP</span><span>${pet.exp} / ${nextExp}</span>
                </div>
                <div class="exp-bar"><div class="exp-fill" style="width:${expPer}%"></div></div>
                <div class="stat-section">詳細戰鬥數據</div>
                <div class="stat-row"><span>攻擊 ATK</span><span class="stat-val">${combat.atk}</span></div>
                <div class="stat-row"><span>防禦 DEF</span><span class="stat-val">${combat.def}</span></div>
                <div class="stat-row"><span>敏捷 AGI</span><span class="stat-val">${combat.agi}</span></div>
                <div class="stat-row"><span>命中 HIT</span><span class="stat-val">${combat.hit}%</span></div>
                <div class="stat-row"><span>閃避 AVD</span><span class="stat-val">${combat.avd}%</span></div>
                <div class="stat-section">基礎配點 (BP)</div>
                ${bpContentHTML}
                ${actionButtonsHTML}
                <div class="menu-item" style="margin-top:10px; background:#8d6e63; color:white;" onclick="BookSystem.renderPetPage()">⬅️ 返回寵物列表</div>
            `;
            
            // --- Start Animation ---
            document.querySelectorAll('.pet-canvas').forEach(canvas => {
                this.petAnimationManager.add(canvas, canvas.dataset.monsterId, 0.55, 'run');
            });
            this.petAnimationManager.start();
        },
        
        handleSaveName: function(pet) {
            const input = document.getElementById('pet-rename-input');
            if (!input) return;
            const newName = input.value.trim();

            if (newName.length === 0) {
                alert("寵物名字不能是空白的！");
                return;
            }
            if (newName.length > 7) {
                alert("名字太長了！請不要超過7個字。");
                return;
            }
            this.handleRename(pet.pet_id, newName);
        },

        handleRename: async function(petId, name) {
            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            const charId = localData ? (localData.char_id || localData.id) : null;
            if (!charId) return;

            try {
                const res = await fetch(`${this.API_BASE}/rename-pet`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ charId, petId, newName: name })
                });
                const result = await res.json();
                if (result.success) {
                    alert("寵物已成功改名！");
                    this.renderPetPage(); 
                } else {
                    throw new Error(result.message);
                }
            } catch (err) {
                alert(`改名失敗: ${err.message}`);
            }
        },

        confirmReleasePet: function(pet) {
            const confirmation = confirm(`您確定要放生 "${pet.pet_name}" (Lv.${pet.level}) 嗎？\n這個操作無法復原！`);
            if (confirmation) {
                this.handleRelease(pet.pet_id);
            }
        },

        handleRelease: async function(petId) {
            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            const charId = localData ? (localData.char_id || localData.id) : null;
            if (!charId) return;

            try {
                const res = await fetch(`${this.API_BASE}/release-pet`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ charId, petId })
                });
                const result = await res.json();
                if (result.success) {
                    alert("寵物已經被放生了。");
                    this.renderPetPage(); 
                } else {
                    throw new Error(result.message);
                }
            } catch (err) {
                alert(`放生失敗: ${err.message}`);
            }
        },
        
        updatePetStatus: async function(event, petId, toBeActive) {
            event.stopPropagation();
        
            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            const charId = localData ? (localData.char_id || localData.id) : null;
            if (!charId) return alert("無法獲取角色資訊，請重新登入。");
        
            try {
                const res = await fetch(`${this.API_BASE}/update-pet-status`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ charId, petId, isActive: toBeActive })
                });
                const result = await res.json();
        
                if (result.success) {
                    console.log(`✅ [Book] 後端確認寵物 ${petId} 狀態已變更！`);
                    
                    // 1. 從伺服器獲取最新的完整寵物列表
                    const pets = await this.fetchPets(charId);
                    const currentPet = pets.find(p => p.is_active);

                    // 2. 準備要傳遞給遊戲核心的寵物資訊
                    let petInfo = null;
                    if (currentPet) {
                        petInfo = {
                            pet_id: currentPet.pet_id,
                            monster_id: currentPet.monster_id,
                            name: currentPet.pet_name,
                            level: currentPet.level,
                            bp: currentPet.bp,
                            hp: currentPet.hp,
                            mp: currentPet.mp
                        };
                    }
                    
                    // ❤️【終極橋樑】呼叫 game.js 中的官方函數來更新寵物狀態
                    if (typeof window.updateMyPlayerPet === 'function') {
                        window.updateMyPlayerPet(petInfo);
                        console.log("❤️ [Book] 已透過官方橋樑發送更新指令！", petInfo);
                    } else {
                        console.error("找不到官方更新函數 window.updateMyPlayerPet");
                    }

                    // 3. 更新 sessionStorage 供下次重整使用 (此為輔助)
                    const rawData = JSON.parse(sessionStorage.getItem('player_battle_data')) || {};
                    if (petInfo) {
                        rawData.active_pet = petInfo;
                    } else {
                       delete rawData.active_pet;
                    }
                    sessionStorage.setItem('player_battle_data', JSON.stringify(rawData));
        
                    // 4. 刷新寵物書 UI
                    this.renderPetPage();
        
                } else {
                    throw new Error(result.message || "更新失敗");
                }
            } catch (err) {
                alert(`更新寵物狀態失敗: ${err.message}`);
                console.error("更新寵物狀態出錯:", err);
                this.renderPetPage();
            }
        },
        
        fetchPets: async function(charId) {
             if (!charId) return [];
             try {
                const res = await fetch(`${this.API_BASE}/get-pets/${charId}`);
                if (!res.ok) {
                    console.error(`伺服器錯誤: ${res.status}`);
                    return [];
                }
                const result = await res.json();
                if (result.success && Array.isArray(result.pets)) {
                    return result.pets;
                }
             } catch (err) {
                console.error("獲取寵物列表失敗 (fetchPets):", err);
             }
             return [];
        },

        close: function() {
            const el = document.getElementById('book-overlay');
            if (el) { el.classList.remove('active'); setTimeout(function() { if(!el.classList.contains('active')) el.style.display = 'none'; }, 500); }
            
            this.petAnimationManager.stop(); 
            if (this.boundHandleMove) {
                window.removeEventListener('mousemove', this.boundHandleMove);
                window.removeEventListener('touchmove', this.boundHandleMove);
            }
            if (this.boundHandleEnd) {
                window.removeEventListener('mouseup', this.boundHandleEnd);
                window.removeEventListener('touchend', this.boundHandleEnd);
            }
            if (this.previewAnimFrame) {
                cancelAnimationFrame(this.previewAnimFrame);
            }
        },

        action: function(type) {
            if (type === '人物狀態') this.showStatus('basic');
            else if (type === '裝備物品') this.renderInventoryPage();
            else if (type === '我的寵物') this.renderPetPage();
            else if (type === '加入隊伍') { window.isJoinMode = true; alert("【加入模式】請在畫面上點擊玩家進行跟隨"); this.close(); }
            else if (type === '離開隊伍') { 
                const currentParty = window.myCurrentParty;
                if (currentParty) {
                    if (currentParty.leader === window.myId) {
                        if (confirm("確定要解散隊伍嗎？")) if (window.disbandParty) window.disbandParty();
                    } else {
                        if (confirm("確定要離開隊伍嗎？")) if (window.leaveParty) window.leaveParty();
                    }
                } else alert("你不在隊伍中");
                this.close(); 
            } 
            else if (type === '立即存檔') { if (window.saveMyData) window.saveMyData(); alert("存檔已送出"); this.close(); }
            else this.close();
        }
    };
}
initBookSystem();
