// function/book.js - 成長與隊伍系統整合 (拍檔 古典魔力奢華風 語音/音效無錯完美版) ❤️

function _tx(s) {
    return (typeof window !== 'undefined' && window.PIKA_LANG === 'en' && typeof window.tx === 'function') ? window.tx(s) : s;
}

function initBookSystem() {
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initBookSystem);
        return;
    }
    
    if (document.getElementById('book-overlay')) return;

    const nativeAlert = window.alert.bind(window);
    const nativeConfirm = window.confirm.bind(window);
    function alert(msg) {
        if (typeof window.toast === 'function') {
            const s = String(msg ?? '');
            const tone = /失敗|無法|不足|錯誤|連線|不能|沒有|滿了|請先|請到|僅能|尚未|需要|不可|未載入|整理|超過|空白/.test(s)
                ? 'error'
                : /成功|已|獲得|使用了|傳送至|變為|改為|更新/.test(s)
                    ? 'ok'
                    : undefined;
            window.toast(s, tone ? { tone } : undefined);
            return;
        }
        nativeAlert(msg);
    }
    async function confirmAsync(msg) {
        if (typeof window.confirmParchment === 'function') {
            return window.confirmParchment(msg);
        }
        return nativeConfirm(msg);
    }

    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes parchmentPopIn {
            0% { opacity: 0; transform: translate(-50%, -43%) scale(0.9); filter: blur(5px); }
            100% { opacity: 1; transform: translate(-50%, -50%) scale(1); filter: blur(0px); }
        }
        #book-overlay { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; z-index: 10000; pointer-events: none; background: rgba(0, 0, 0, 0); transition: background 0.4s ease; }
        
        /* 🎨 究極重製：還原魔力寶貝奢華半透明羊皮紙底盤 */
        #parchment-menu { 
            position: fixed; 
            top: 50%; 
            left: 50%; 
            transform: translate(-50%, -50%); 
            background: linear-gradient(135deg, rgba(247, 237, 213, 0.88) 0%, rgba(238, 222, 185, 0.84) 50%, rgba(220, 199, 155, 0.88) 100%); 
            border: 4px solid #2b1a0a; 
            width: 300px; 
            padding: 52px 14px 14px 14px; 
            border-radius: 12px; 
            box-shadow: 0 20px 50px rgba(0,0,0,0.65), inset 0 0 15px rgba(138, 111, 72, 0.15); 
            pointer-events: auto; 
            opacity: 0; 
            color: #2b1a0a; 
            font-family: 'Times New Roman', "Microsoft JhengHei", "微軟正黑體", sans-serif; 
            box-sizing: border-box;
        }
        
        #book-overlay.active { display: block; background: rgba(0, 0, 0, 0.45); pointer-events: auto; }
        #book-overlay.active #parchment-menu { opacity: 1; animation: parchmentPopIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        
        /* 🎨 新魔力鋼琴烤漆立體標題欄 */
        .menu-title {
            position: absolute;
            top: 4px;
            left: 4px;
            right: 4px;
            height: 38px;
            background: linear-gradient(to bottom, #4d7ec4 0%, #3a629e 30%, #2e538a 70%, #1c3761 100%);
            border-radius: 8px 8px 0 0;
            color: #ffffff;
            font-weight: bold;
            font-size: 14px;
            line-height: 38px;
            text-align: center;
            letter-spacing: 2px;
            text-shadow: 1px 1px 3px rgba(0, 0, 0, 0.8);
            border-bottom: 1px solid rgba(0,0,0,0.3);
            box-shadow: inset 0 1px 0 rgba(255,255,255,0.3);
        }

        /* 📑 現代俐落頁籤 (Tabs) */
        .tab-box { display: flex; gap: 4px; margin-bottom: 12px; }
        .tab-btn { flex: 1; padding: 7px; background: rgba(173, 151, 111, 0.4); color: #3d2514; border: 1px solid rgba(138, 111, 72, 0.5); border-radius: 6px; cursor: pointer; font-size: 11px; font-weight: bold; transition: all 0.2s; }
        .tab-btn.active { background: linear-gradient(to bottom, #4d7ec4, #2e538a); color: white; border-color: #1c3761; box-shadow: 0 2px 4px rgba(0,0,0,0.2); }
        
        .profile-box { display: flex; gap: 10px; margin-bottom: 10px; border-bottom: 1px solid rgba(138, 111, 72, 0.3); padding-bottom: 10px; }
        .avatar-box { width: 52px; height: 52px; border: 2px solid #8a6f48; background: rgba(255,255,255,0.5); overflow: hidden; border-radius: 8px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.1); }
        .info-box { flex: 1; display: flex; flex-direction: column; gap: 3px; }
        
        /* 📊 精緻條狀圖 (HP / MP / EXP) */
        .bar-container { height: 14px; background: #222; border-radius: 7px; border: 1px solid rgba(138, 111, 72, 0.4); position: relative; overflow: hidden; box-shadow: inset 0 2px 3px rgba(0,0,0,0.5); }
        .bar-fill { height: 100%; transition: width 0.3s; box-shadow: inset 0 1px 0 rgba(255,255,255,0.2); }
        .hp-bg { background: linear-gradient(to bottom, #52be80, #27ae60); }
        .mp-bg { background: linear-gradient(to bottom, #5dade2, #2980b9); }
        .bar-text { position: absolute; width: 100%; text-align: center; font-size: 9px; color: white; line-height: 13px; font-weight: bold; text-shadow: 1px 1px 1px #000; z-index: 2; }
        .exp-bar { height: 7px; background: #222; border-radius: 4px; margin-top: 3px; border: 1px solid rgba(138, 111, 72, 0.3); box-shadow: inset 0 1px 2px rgba(0,0,0,0.5); }
        .exp-fill { height: 100%; background: linear-gradient(to right, #f4d03f, #f39c12); }

        .skill-scroll-area {
            max-height: 210px;
            overflow-y: auto;
            overflow-x: hidden;
            -webkit-overflow-scrolling: touch;
            margin-bottom: 8px;
            padding-right: 2px;
        }
        .skill-scroll-area::-webkit-scrollbar { width: 7px; }
        .skill-scroll-area::-webkit-scrollbar-thumb {
            background: rgba(92, 58, 33, 0.45);
            border-radius: 4px;
        }
        .skill-scroll-area.life-scroll { max-height: 120px; }
        .skill-card {
            cursor: pointer;
            background: rgba(255,255,255,0.28);
            border: 1px solid rgba(138, 111, 72, 0.35);
            border-radius: 6px;
            padding: 8px 8px 8px 4px;
            margin-bottom: 6px;
            font-size: 14px;
        }
        .skill-card.skill-card-draggable .skill-drag-handle { cursor: grab; }
        .skill-detail-overlay {
            position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 12000;
            display: flex; align-items: center; justify-content: center;
        }
        .skill-detail-panel {
            width: 280px; max-height: 70vh; overflow-y: auto;
            background: linear-gradient(to bottom, #f5e6c4, #e8d4a8);
            border: 2px solid #5c3a21; border-radius: 8px; padding: 14px 16px;
            color: #2b1a0a; box-shadow: 0 8px 24px rgba(0,0,0,0.5);
        }
        .skill-detail-panel h3 { margin: 0 0 8px; font-size: 16px; color: #5c3a21; }
        .skill-detail-panel p { margin: 0 0 10px; font-size: 13px; line-height: 1.55; }
        .skill-detail-close { margin-top: 8px; text-align: center; cursor: pointer; color: #8a6f48; font-weight: bold; }
        .skill-card-head { display: flex; align-items: center; gap: 6px; justify-content: space-between; }
        .skill-card-left { display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0; }
        .skill-drag-handle {
            cursor: grab;
            user-select: none;
            touch-action: none;
            color: #8a6f48;
            font-size: 17px;
            width: 24px;
            text-align: center;
            flex-shrink: 0;
            line-height: 1;
        }
        .skill-slot-badge {
            background: linear-gradient(to bottom, #4d7ec4, #2e538a);
            color: #fff;
            font-size: 12px;
            font-weight: bold;
            border-radius: 4px;
            padding: 2px 7px;
            min-width: 20px;
            text-align: center;
            flex-shrink: 0;
        }
        .skill-card.dragging { opacity: 0.45; }
        .skill-card.drag-over { border-color: #d35400; box-shadow: 0 0 0 2px rgba(211,84,0,0.35); }
        .skill-name { font-size: 15px; font-weight: bold; color: #2b1a0a; }
        .skill-lv { color: #d35400; }
        .skill-meta-line { font-size: 12px; color: #5c4731; margin-top: 4px; padding-left: 30px; }
        .skill-hint { font-size: 11px; color: #8a6f48; margin: 2px 0 6px; font-style: italic; }
        
        /* 🏷️ 內凹凹槽數據區段 */
        .stat-section { font-size: 11px; color: #fff; background: linear-gradient(to right, #4a3b2c, #31261c); padding: 3px 8px; border-radius: 4px; margin: 8px 0 5px; font-weight: bold; text-shadow: 1px 1px 1px #000; box-shadow: inset 0 1px 2px rgba(0,0,0,0.3); }
        .stat-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 5px; font-size: 12px; font-weight: bold; border-bottom: 1px dashed rgba(138, 111, 72, 0.4); padding-bottom: 2px; }
        .stat-val { color: #1a5276; font-family: monospace; font-size: 13px; }
        .add-btn { background: #2980b9; color: #fff; border: none; width: 18px; height: 18px; border-radius: 4px; cursor: pointer; font-weight: bold; line-height: 18px; box-shadow: 0 1px 3px rgba(0,0,0,0.2); }
        .add-btn:hover { background: #3498db; }
        
        .ele-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin-top: 4px; }
        .ele-item { display: flex; justify-content: space-between; padding: 2px 6px; border-radius: 4px; color: #fff; font-size: 10px; font-weight: bold; text-shadow: 1px 1px 1px #000; }
        .bg-earth { background: #27ae60; } .bg-water { background: #2980b9; } .bg-fire { background: #e74c3c; } .bg-wind { background: #9a9a1a; }

        /* 🛡️ 紙娃娃裝備區 - 3D 內凹質感優化 */
        .eq-paper-doll { display: flex; flex-direction: column; align-items: center; background: rgba(138, 111, 72, 0.08); padding: 14px 6px; border-radius: 8px; margin-bottom: 10px; border: 1.5px solid rgba(138, 111, 72, 0.4); box-shadow: inset 0 2px 6px rgba(0,0,0,0.05); }
        .eq-main-row { display: flex; align-items: center; gap: 10px; margin: 4px 0; }
        .eq-side-col { display: flex; flex-direction: column; gap: 14px; }
        
        /* 📦 3D 內凹式商品/裝備格子 */
        .slot { 
            width: 38px; 
            height: 38px; 
            background: linear-gradient(to bottom, rgba(180, 165, 135, 0.5) 0%, rgba(215, 200, 175, 0.6) 100%); 
            border-top: 1.5px solid rgba(80, 60, 40, 0.35);
            border-left: 1.5px solid rgba(80, 60, 40, 0.35);
            border-bottom: 1.5px solid rgba(255, 255, 255, 0.6);
            border-right: 1.5px solid rgba(255, 255, 255, 0.6);
            display: flex; align-items: center; justify-content: center; position: relative; cursor: pointer; border-radius: 6px; 
            box-shadow: inset 1px 1px 3px rgba(0,0,0,0.1);
        }
        .slot:hover { border-color: #e67e22; box-shadow: 0 0 5px rgba(230,126,34,0.5); }
        .slot-tag { position: absolute; bottom: -13px; width: 100%; text-align: center; font-size: 8.5px; color: #4a3b2c; font-weight: bold; white-space: nowrap; pointer-events: none; }
        .tag-top { bottom: auto; top: -13px; }

        /* 🐾 馴獸師之王 — 沿用裝備紙娃娃槽位風格 */
        .beast-king-doll {
            display: flex;
            flex-direction: row;
            flex-wrap: nowrap;
            justify-content: center;
            align-items: flex-start;
            gap: 8px;
            overflow-x: auto;
            background: rgba(138, 111, 72, 0.08);
            padding: 14px 10px 22px;
            border-radius: 8px;
            margin: 8px;
            border: 1.5px solid rgba(138, 111, 72, 0.4);
            box-shadow: inset 0 2px 6px rgba(0,0,0,0.05);
        }
        .beast-king-slot {
            flex: 0 0 auto;
            width: 44px;
            height: 44px;
            margin-bottom: 14px;
            background: linear-gradient(to bottom, rgba(180, 165, 135, 0.5) 0%, rgba(215, 200, 175, 0.6) 100%);
            border-top: 1.5px solid rgba(80, 60, 40, 0.35);
            border-left: 1.5px solid rgba(80, 60, 40, 0.35);
            border-bottom: 1.5px solid rgba(255, 255, 255, 0.6);
            border-right: 1.5px solid rgba(255, 255, 255, 0.6);
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            cursor: pointer;
            border-radius: 6px;
            box-shadow: inset 1px 1px 3px rgba(0,0,0,0.1);
        }
        .beast-king-slot:hover:not(.locked):not(.main) { border-color: #e67e22; box-shadow: 0 0 5px rgba(230,126,34,0.5); }
        .beast-king-slot.main {
            border: 2px solid #c0392b;
            box-shadow: inset 0 0 4px rgba(192,57,43,0.25), 0 0 4px rgba(192,57,43,0.3);
            cursor: default;
        }
        .beast-king-slot.recommended {
            border: 2px solid #27ae60;
            box-shadow: inset 0 0 3px rgba(39,174,96,0.2), 0 0 4px rgba(39,174,96,0.25);
        }
        .beast-king-slot.recommended .beast-king-slot-tag::before {
            content: '首隻額外 ';
            color: #1e8449;
            font-size: 7px;
        }
        .beast-king-slot.locked {
            background: linear-gradient(to bottom, rgba(160, 150, 140, 0.45) 0%, rgba(190, 180, 170, 0.5) 100%);
            cursor: not-allowed;
            pointer-events: none;
        }
        .beast-king-slot.locked::after {
            content: '✕';
            position: absolute;
            color: #c0392b;
            font-size: 22px;
            font-weight: bold;
            line-height: 1;
            text-shadow: 0 0 2px rgba(255,255,255,0.6);
        }
        .beast-king-slot-tag {
            position: absolute;
            bottom: -12px;
            width: 100%;
            text-align: center;
            font-size: 8.5px;
            color: #4a3b2c;
            font-weight: bold;
            white-space: nowrap;
            pointer-events: none;
        }
        .beast-king-slot canvas.pet-canvas { width: 36px; height: 36px; image-rendering: pixelated; pointer-events: none; }
        
        .char-preview { width: 62px; height: 88px; background: rgba(0,0,0,0.15); border: 1px solid rgba(138, 111, 72, 0.5); border-radius: 6px; display: flex; align-items: center; justify-content: center; overflow: hidden; position: relative; box-shadow: inset 0 2px 4px rgba(0,0,0,0.1); }
        
        /* 🎒 背包網格 - 還原截圖灰色凹槽背景 */
        .inv-grid { 
            display: grid; 
            grid-template-columns: repeat(5, 1fr); 
            gap: 4px; 
            background: linear-gradient(to bottom, #d2c1a7, #c4b195); 
            padding: 6px; 
            border: 2px solid #8a6f48; 
            border-radius: 8px; 
            box-shadow: inset 0 3px 6px rgba(0,0,0,0.15);
        }
        
        /* 背包內凹格子 */
        .inv-slot { 
            width: 44px; 
            height: 44px; 
            background: linear-gradient(to bottom, rgba(195, 180, 150, 0.55) 0%, rgba(220, 205, 180, 0.65) 100%); 
            border-top: 1.5px solid rgba(80, 60, 40, 0.4);
            border-left: 1.5px solid rgba(80, 60, 40, 0.4);
            border-bottom: 1.5px solid rgba(255, 255, 255, 0.6);
            border-right: 1.5px solid rgba(255, 255, 255, 0.6);
            position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer; touch-action: none; border-radius: 6px; 
        }
        .inv-slot:hover { border-color: #e67e22; box-shadow: 0 0 4px rgba(230,126,34,0.4); }
        .inv-slot.dragging { opacity: 0.3; border: 2px dashed #e67e22; }
        
        .drag-proxy { position: fixed; pointer-events: none; z-index: 20000; width: 40px; height: 40px; opacity: 0.9; transform: scale(1.15); transition: none; filter: drop-shadow(0 2px 6px rgba(0,0,0,0.3)); }
        
        canvas.icon-img { width: 36px; height: 36px; image-rendering: pixelated; pointer-events: none; }
        .item-qty { position: absolute; bottom: 2px; right: 2px; color: #00ffcc; font-size: 9px; font-weight: bold; text-shadow: 1px 1px #000; pointer-events: none; }

        .mora-shop-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 6px;
            background: linear-gradient(to bottom, #d2c1a7, #c4b195);
            padding: 8px;
            border: 2px solid #8a6f48;
            border-radius: 8px;
            box-shadow: inset 0 3px 6px rgba(0,0,0,0.15);
            width: 100%;
            max-width: 100%;
            max-height: min(360px, 55vh);
            overflow-x: hidden;
            overflow-y: auto;
            -webkit-overflow-scrolling: touch;
            overscroll-behavior: contain;
            box-sizing: border-box;
        }
        .mora-shop-grid::-webkit-scrollbar { width: 7px; }
        .mora-shop-grid::-webkit-scrollbar-thumb {
            background: rgba(92, 58, 33, 0.45);
            border-radius: 4px;
        }
        .mora-shop-cell {
            background: linear-gradient(to bottom, rgba(210,195,165,0.7), rgba(230,215,190,0.85));
            border: 1.5px solid #8a6f48;
            border-radius: 8px;
            padding: 6px 4px 8px;
            cursor: pointer;
            text-align: center;
            min-height: 96px;
            min-width: 0;
            max-width: 100%;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: flex-start;
            gap: 3px;
            box-sizing: border-box;
            overflow: hidden;
        }
        .mora-shop-cell:hover { border-color: #e67e22; box-shadow: 0 0 5px rgba(230,126,34,0.4); }
        .mora-shop-icon {
            width: 44px;
            height: 44px;
            flex-shrink: 0;
            background: linear-gradient(to bottom, rgba(195,180,150,0.55), rgba(220,205,180,0.65));
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-top: 1.5px solid rgba(80,60,40,0.35);
            border-left: 1.5px solid rgba(80,60,40,0.35);
            border-bottom: 1.5px solid rgba(255,255,255,0.55);
            border-right: 1.5px solid rgba(255,255,255,0.55);
        }
        .mora-shop-name {
            font-size: 10px;
            font-weight: bold;
            color: #2b1a0a;
            line-height: 1.2;
            width: 100%;
            max-width: 100%;
            overflow: hidden;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            word-break: break-word;
        }
        .mora-shop-price {
            font-size: 10px;
            font-weight: bold;
            color: #b15b00;
            font-family: Georgia, serif;
            line-height: 1.35;
            width: 100%;
            max-width: 100%;
            word-break: break-word;
            overflow-wrap: anywhere;
        }
        
        /* 📜 典藏古典功能鈕 */
        .menu-item { 
            background: linear-gradient(to bottom, #f2ded1 0%, #e0c2a8 50%, #cca383 100%); 
            margin: 6px 0; 
            padding: 8px; 
            text-align: center; 
            border-radius: 6px; 
            cursor: pointer; 
            border: 1.5px solid #8a6f48; 
            font-weight: bold; 
            font-size: 13px; 
            color: #3d2514;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.4);
            transition: all 0.15s;
        }
        .menu-item:hover {
            background: linear-gradient(to bottom, #ffffff 0%, #e8cca7 50%, #dfb491 100%);
            border-color: #b15b00;
            transform: translateY(-1px);
        }
        
        /* 🐾 寵物欄位樣式調整 */
        .pet-list-container { max-height: 350px; overflow-y: auto; background: rgba(138, 111, 72, 0.08); padding: 5px; border-radius: 6px; border: 1.5px solid #8a6f48; }
        .pet-card { display: flex; align-items: center; gap: 10px; background: linear-gradient(to right, #4a3b2c, #31261c); padding: 8px; border-radius: 6px; margin-bottom: 5px; cursor: pointer; border-left: 5px solid transparent; transition: all 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.15); }
        .pet-card:hover { background: linear-gradient(to right, #594735, #3d3023); }
        .pet-card.active { border-left-color: #f1c40f; box-shadow: 0 0 8px rgba(241,196,15,0.3); }
        .pet-image { width: 40px; height: 40px; background: #eedca5; border-radius: 6px; display:flex; align-items:center; justify-content:center; flex-shrink:0; border: 1px solid #8a6f48; }
        .pet-image canvas, .avatar-box canvas { width: 100%; height: 100%; image-rendering: pixelated; }
        .pet-info { flex: 1; color: white; min-width: 0; text-shadow: 1px 1px 1px #000; }
        .pet-name { font-weight: bold; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .pet-level { font-size: 10px; color: #bdbdbd; }
        .pet-status-tag { font-size: 9px; font-weight: bold; color: white; padding: 2px 5px; border-radius: 4px; display: inline-block; margin-top: 2px; }
        .status-active { background: #27ae60; }
        .status-resting { background: #7f8c8d; }
        .status-dead { background: #c0392b; }
        .pet-actions { flex-shrink: 0; }
        .pet-actions button { padding: 4px 8px; font-size: 10px; border-radius: 4px; border: 1px solid #1c3761; cursor: pointer; background: linear-gradient(to bottom, #4d7ec4, #2e538a); color: white; font-weight: bold; box-shadow: 0 1px 3px rgba(0,0,0,0.2); }

        /* 寵物召喚面板 */
        .pet-summon-panel {
            margin: 6px 8px;
            padding: 8px;
            border-radius: 8px;
            border: 1.5px solid rgba(138, 111, 72, 0.45);
            background: linear-gradient(to bottom, #d2c1a7, #c4b195);
            box-shadow: inset 0 2px 6px rgba(0,0,0,0.12);
            display: flex;
            flex-direction: column;
            max-height: 360px;
        }
        .pet-summon-cost {
            font-size: 11px;
            color: #4a3728;
            text-align: center;
            padding: 4px 6px 8px;
            line-height: 1.45;
            border-bottom: 1px dashed rgba(74, 55, 40, 0.35);
            margin-bottom: 8px;
            flex-shrink: 0;
        }
        .pet-summon-scroll {
            max-height: 280px;
            overflow-y: auto;
            overflow-x: hidden;
            -webkit-overflow-scrolling: touch;
            padding-right: 2px;
        }
        .pet-summon-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 6px;
        }
        .pet-summon-card {
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 6px 4px 8px;
            min-height: 88px;
            background: linear-gradient(to bottom, rgba(195, 180, 150, 0.55) 0%, rgba(220, 205, 180, 0.65) 100%);
            border-top: 1.5px solid rgba(80, 60, 40, 0.35);
            border-left: 1.5px solid rgba(80, 60, 40, 0.35);
            border-bottom: 1.5px solid rgba(255, 255, 255, 0.55);
            border-right: 1.5px solid rgba(255, 255, 255, 0.55);
            border-radius: 6px;
            cursor: pointer;
            position: relative;
            box-shadow: inset 1px 1px 3px rgba(0,0,0,0.08);
        }
        .pet-summon-card:hover:not(.locked):not(.insufficient) {
            border-color: #e67e22;
            box-shadow: 0 0 5px rgba(230,126,34,0.45);
        }
        .pet-summon-card.locked {
            cursor: not-allowed;
            opacity: 0.72;
            pointer-events: none;
        }
        .pet-summon-card.insufficient {
            cursor: not-allowed;
            opacity: 0.38;
            pointer-events: none;
        }
        .pet-summon-card.locked::after {
            content: '✕';
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -60%);
            color: #c0392b;
            font-size: 22px;
            font-weight: bold;
            text-shadow: 0 0 2px rgba(255,255,255,0.6);
        }
        .pet-summon-icon {
            width: 44px;
            height: 44px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: rgba(0,0,0,0.08);
            border-radius: 6px;
            border: 1px solid rgba(138, 111, 72, 0.35);
            margin-bottom: 4px;
        }
        .pet-summon-icon canvas {
            width: 40px;
            height: 40px;
            image-rendering: pixelated;
            pointer-events: none;
        }
        .pet-summon-name {
            font-size: 10px;
            font-weight: bold;
            color: #2b1a0a;
            text-align: center;
            line-height: 1.25;
            max-width: 100%;
            overflow: hidden;
            text-overflow: ellipsis;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            min-height: 2.5em;
        }
        .pet-summon-meta {
            font-size: 8.5px;
            color: #6b5344;
            text-align: center;
            margin-top: 2px;
            line-height: 1.2;
        }
        .pet-summon-meta.low {
            color: #c0392b;
            font-weight: bold;
        }
        .pet-summon-warn {
            color: #c0392b;
            font-weight: bold;
            font-size: 10px;
            margin-top: 4px;
        }
        .pet-summon-lock-tag {
            font-size: 8px;
            color: #8b4513;
            font-weight: bold;
            margin-top: 2px;
        }

        .pet-status-actions { display: flex; gap: 5px; margin-top: 12px; }
        .pet-status-actions button { flex: 1; padding: 7px; border-radius: 6px; border: 1px solid rgba(0,0,0,0.2); color: white; font-weight: bold; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.15); }
        .btn-rename { background: linear-gradient(to bottom, #3498db, #2980b9); }
        .btn-release { background: linear-gradient(to bottom, #e74c3c, #c0392b); }
        .btn-detail { background: linear-gradient(to bottom, #8e44ad, #6c3483); }
        .btn-command { background: linear-gradient(to bottom, #16a085, #117864); }
        .pet-rename-container { display: flex; gap: 5px; margin-bottom: 10px; align-items: center; justify-content: center; }
        .pet-rename-container input { flex: 1; padding: 6px; border-radius: 4px; border: 1px solid #8a6f48; font-size: 12px; text-align: center; background: rgba(255,255,255,0.7); color: #2b1a0a; }
        .pet-rename-container button { padding: 6px 10px; border-radius: 4px; border: none; background: linear-gradient(to bottom, #4d7ec4, #2e538a); color: white; cursor: pointer; font-weight: bold; font-size: 12px; }
        .detail-panel {
            margin-top: 8px;
            padding: 10px;
            border-radius: 8px;
            background: linear-gradient(to bottom, rgba(84, 62, 42, 0.16), rgba(65, 45, 30, 0.24));
            border: 1px solid rgba(92, 64, 38, 0.5);
            box-shadow: inset 0 1px 3px rgba(0,0,0,0.2);
        }
        .detail-hint {
            margin-top: 8px;
            padding: 6px 8px;
            font-size: 10px;
            color: #5c4731;
            background: rgba(255,255,255,0.35);
            border-radius: 6px;
            border: 1px dashed rgba(138, 111, 72, 0.6);
        }
        .command-grid {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 6px;
            margin-top: 8px;
        }
        .command-card {
            min-height: 48px;
            border-radius: 7px;
            border: 1px solid rgba(0,0,0,0.25);
            box-shadow: inset 0 1px 0 rgba(255,255,255,0.2), 0 1px 2px rgba(0,0,0,0.15);
            padding: 4px 3px;
            text-align: center;
            color: #fff;
            text-shadow: 1px 1px 1px rgba(0,0,0,0.6);
            cursor: default;
        }
        .command-card.atk { background: linear-gradient(to bottom, #c0392b, #922b21); }
        .command-card.def { background: linear-gradient(to bottom, #2e86c1, #1f618d); }
        .command-card.standby { background: linear-gradient(to bottom, #7f8c8d, #616a6b); }
        .command-card.force-atk { background: linear-gradient(to bottom, #1c1c1c, #7b241c); border-color: rgba(192,57,43,0.9); }
        .command-card.force-def { background: linear-gradient(to bottom, #1c1c1c, #1f618d); border-color: rgba(46,134,193,0.9); }
        .command-card.force-standby { background: linear-gradient(to bottom, #1c1c1c, #4d5656); border-color: rgba(127,140,141,0.9); }
        .command-card.tech { background: linear-gradient(to bottom, #d35400, #a04000); border-color: rgba(230,126,34,0.9); }
        .command-card.magic { background: linear-gradient(to bottom, #8e44ad, #6c3483); border-color: rgba(155,89,182,0.9); }
        .command-card.selectable { cursor: pointer; box-shadow: 0 0 0 2px #f1c40f; }
        .command-card.disabled { opacity: 0.35; pointer-events: none; }
        .command-slot { font-size: 10px; font-weight: bold; opacity: 0.95; }
        .command-name { font-size: 11px; font-weight: bold; margin-top: 2px; }
        .command-sub { font-size: 9px; opacity: 0.9; margin-top: 1px; }
        .command-force-tag {
            margin-top: 2px;
            font-size: 9px;
            font-weight: bold;
            color: #ffe08a;
            letter-spacing: 1px;
        }
        .command-legend {
            display: flex;
            gap: 6px;
            margin-top: 8px;
            justify-content: center;
            flex-wrap: wrap;
        }
        .command-legend-item {
            font-size: 10px;
            font-weight: bold;
            color: #fff;
            padding: 3px 7px;
            border-radius: 12px;
            border: 1px solid rgba(0,0,0,0.25);
        }
        .legend-atk { background: #a93226; }
        .legend-tech { background: #d35400; }
        .legend-magic { background: #8e44ad; }
        .legend-def { background: #2874a6; }
        .legend-standby { background: #626567; }

        /* ❤️【戰鬥位置設定】佈局美化 */
        .pos-select-box { display: flex; justify-content: center; gap: 8px; margin: 10px 0; flex-wrap: wrap; }
        .pos-btn { 
            width: 38px; 
            height: 38px; 
            border: 1.5px solid #8a6f48; 
            background: linear-gradient(to bottom, #f2ded1, #e0c2a8); 
            color: #3e2723; 
            font-size: 14px; 
            font-weight: bold; 
            border-radius: 6px; 
            cursor: pointer; 
            box-shadow: 0 2px 4px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.4);
            transition: all 0.15s;
        }
        .pos-btn.active { background: linear-gradient(to bottom, #4d7ec4, #2e538a); color: white; border-color: #1c3761; box-shadow: inset 0 2px 4px rgba(0,0,0,0.3); }
        .pos-btn:disabled { background: linear-gradient(to bottom, #bdc3c7, #95a5a6); color: #7f8c8d; cursor: not-allowed; border-color: #95a5a6; box-shadow: none; }

        .item-detail-panel {
            margin-top: 8px;
            padding: 10px;
            background: rgba(255,255,255,0.45);
            border: 1.5px solid #8a6f48;
            border-radius: 8px;
            font-size: 11px;
            color: #3d2514;
        }
        .item-detail-header { display: flex; gap: 8px; align-items: center; margin-bottom: 6px; }
        .item-detail-icon { width: 40px; height: 40px; flex-shrink: 0; }
        .item-detail-name { font-weight: bold; font-size: 13px; color: #1a5276; }
        .item-detail-desc { line-height: 1.4; margin-bottom: 6px; color: #4a3b2c; }
        .item-detail-stats { font-size: 10px; color: #6b5344; margin-bottom: 6px; }
        .item-detail-actions { display: flex; gap: 6px; flex-wrap: wrap; }
        .item-detail-btn {
            flex: 1;
            min-width: 70px;
            padding: 6px;
            text-align: center;
            border-radius: 6px;
            cursor: pointer;
            font-weight: bold;
            font-size: 11px;
            border: 1.5px solid #8a6f48;
            background: linear-gradient(to bottom, #f2ded1, #e0c2a8);
            color: #3d2514;
        }
        .item-detail-btn.primary { background: linear-gradient(to bottom, #4d7ec4, #2e538a); color: white; border-color: #1c3761; }
        .item-detail-btn.danger { background: linear-gradient(to bottom, #e74c3c, #c0392b); color: white; border-color: #922b21; }
        .item-detail-close { text-align: center; margin-top: 6px; cursor: pointer; font-size: 10px; color: #8a6f48; font-weight: bold; }

        .discard-overlay {
            position: fixed;
            top: 0; left: 0; width: 100%; height: 100%;
            z-index: 21000;
            background: rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            pointer-events: auto;
        }
        .discard-dialog {
            background: linear-gradient(135deg, #f7edd5, #dcc79b);
            border: 3px solid #2b1a0a;
            border-radius: 10px;
            padding: 16px;
            width: 240px;
            text-align: center;
            color: #2b1a0a;
            font-family: 'Times New Roman', "Microsoft JhengHei", sans-serif;
        }
        .discard-dialog input {
            width: 60px;
            text-align: center;
            padding: 4px;
            border: 1px solid #8a6f48;
            border-radius: 4px;
            margin: 8px 0;
        }
        .discard-dialog-btns { display: flex; gap: 8px; margin-top: 10px; }
        .discard-dialog-btns button {
            flex: 1;
            padding: 7px;
            border-radius: 6px;
            border: 1px solid #8a6f48;
            cursor: pointer;
            font-weight: bold;
        }
        .slot.dragging { opacity: 0.3; border: 2px dashed #e67e22; }

        .friend-list-container { max-height: 280px; overflow-y: auto; background: rgba(138, 111, 72, 0.08); padding: 5px; border-radius: 6px; border: 1.5px solid #8a6f48; }
        .friend-card { display: flex; align-items: center; gap: 8px; background: linear-gradient(to right, #4a3b2c, #31261c); padding: 6px 8px; border-radius: 6px; margin-bottom: 5px; border-left: 4px solid transparent; }
        .friend-card:hover { border-left-color: #4d7ec4; }
        .friend-card-main { flex: 1; display: flex; align-items: center; gap: 8px; cursor: pointer; min-width: 0; }
        .friend-avatar { width: 36px; height: 36px; border: 2px solid #8a6f48; border-radius: 6px; flex-shrink: 0; background: rgba(255,255,255,0.5); }
        .friend-info { flex: 1; color: white; min-width: 0; text-shadow: 1px 1px 1px #000; }
        .friend-name { font-weight: bold; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .friend-meta { font-size: 10px; color: #bdbdbd; display: flex; align-items: center; gap: 6px; }
        .online-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
        .online-dot.on { background: #2ecc71; box-shadow: 0 0 4px #2ecc71; }
        .online-dot.off { background: #7f8c8d; }
        .unread-badge { background: #e74c3c; color: white; font-size: 9px; padding: 1px 5px; border-radius: 8px; font-weight: bold; }
        .friend-del-btn { padding: 4px 7px; font-size: 10px; border-radius: 4px; border: 1px solid #922b21; cursor: pointer; background: linear-gradient(to bottom, #e74c3c, #c0392b); color: white; font-weight: bold; flex-shrink: 0; }
        .friend-chat-area { max-height: 180px; overflow-y: auto; background: rgba(255,255,255,0.35); border: 1px solid #8a6f48; border-radius: 6px; padding: 8px; margin-bottom: 8px; font-size: 11px; }
        .friend-msg { margin-bottom: 6px; line-height: 1.35; }
        .friend-msg.me { text-align: right; color: #1a5276; }
        .friend-msg.them { text-align: left; color: #3d2514; }
        .friend-msg-sender { font-weight: bold; font-size: 10px; color: #8a6f48; }
        .friend-send-row { display: flex; gap: 5px; }
        .friend-send-row input { flex: 1; padding: 6px; border-radius: 4px; border: 1px solid #8a6f48; font-size: 11px; background: rgba(255,255,255,0.7); }
        .friend-send-row button { padding: 6px 10px; border-radius: 4px; border: none; background: linear-gradient(to bottom, #4d7ec4, #2e538a); color: white; cursor: pointer; font-weight: bold; font-size: 11px; }
        .friend-chat-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; padding-bottom: 8px; border-bottom: 1px solid rgba(138,111,72,0.3); }
    `;
    document.head.appendChild(style);

    const overlay = document.createElement('div');
    overlay.id = 'book-overlay';
    overlay.onclick = function(e) { if(e.target.id === 'book-overlay') BookSystem.close(); };
    document.body.appendChild(overlay);

    const CHARACTER_ICON_SHEET = 'character/icon.webp';
    const PLAYER_IDLE_PATHS = [
        'character/player_idle01.webp', 'character/player_idle02.webp',
        'character/player_idle03.webp', 'character/player_idle04.webp',
        'character/player_idle05.webp', 'character/player_idle06.webp',
        'character/player_idle07.webp', 'character/player_idle08.webp',
        'character/player_idle09.webp', 'character/player_idle10.webp'
    ];

    window.BookSystem = {
        API_BASE: 'https://molai.mycloudnas.com:3001', 
        currentPageData: null,
        inventoryGold: 0,
        detailContext: null,
        discardContext: null,
        _playerIdleImages: {},
        boundHandleMove: null,
        boundHandleEnd: null,
        previewAnimFrame: null,
        HTML_TO_SQL_MAP: { head: 21, weapon: 22, body: 23, feet: 24, acc1: 25, acc2: 26, acc3: 27, acc4: 28 },
        SQL_TO_HTML_MAP: { 21: 'head', 22: 'weapon', 23: 'body', 24: 'feet', 25: 'acc1', 26: 'acc2', 27: 'acc3', 28: 'acc4' },
        EQUIPPABLE_TYPES: ['weapon', 'armor', 'head', 'feet', 'acc', 'body'],
        USABLE_TYPES: ['consumable', 'consume', 'pet_command', 'pet_skill_upgrade'],
        dragData: {
            sourceType: null,
            startIndex: null,
            startEqKey: null,
            isDragging: false,
            startX: 0,
            startY: 0,
            proxyEl: null,
            slotElem: null
        },
        _activeChatFriendId: null,
        _friendsView: null, // 'list' | 'chat' | null
        _friendsList: [],
        _friendUnreadTotal: 0,
        FRIEND_MAX: 30,

        _getSkinId: function(skinId) {
            return Math.min(Math.max(Number(skinId) || 0, 0), 9);
        },

        expThreshold: function(level, isPet) {
            if (level <= 0) return 0;
            let mult = 1.02;
            if (level <= 20) mult = 1.2;
            else if (level <= 40) mult = 1.1;
            else if (level <= 60) mult = 1.05;
            const hero = Math.floor(Math.pow(level, 4) * mult);
            return isPet ? Math.max(1, Math.floor(hero / 2)) : hero;
        },

        calcExpProgress: function(level, exp, isPet) {
            const floor = this.expThreshold(Math.max(0, level - 1), isPet);
            const ceil = this.expThreshold(level, isPet);
            const span = ceil - floor;
            const current = Math.max(0, exp - floor);
            return {
                floor, ceil, span, current,
                remaining: Math.max(0, ceil - exp),
                percent: span > 0 ? Math.min(100, (current / span) * 100) : 100,
            };
        },

        getCharacterIconStyle: function(skinId, boxSize = 52) {
            const id = this._getSkinId(skinId);
            const col = id % 5;
            const row = Math.floor(id / 5);
            const scale = boxSize / 128;
            return `background-image:url('${CHARACTER_ICON_SHEET}');background-position:-${col * boxSize}px -${row * boxSize}px;background-size:${640 * scale}px ${256 * scale}px;background-repeat:no-repeat;`;
        },

        _getPlayerIdleImage: function(skinId) {
            const id = this._getSkinId(skinId);
            if (!this._playerIdleImages[id]) {
                const img = new Image();
                img.src = PLAYER_IDLE_PATHS[id];
                this._playerIdleImages[id] = img;
            }
            return this._playerIdleImages[id];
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
                const mIdStr = String(monsterId);
                const mdb = window.MonsterDB;
                if (!mdb && !this._monsterDbWarned) {
                    this._monsterDbWarned = true;
                    console.warn('[BookSystem] window.MonsterDB 未載入，寵物 skin 可能顯示錯誤');
                }
                let skinRow = (mdb && mdb[mIdStr] && mdb[mIdStr].id != null)
                    ? parseInt(mdb[mIdStr].id, 10) : NaN;
                if (isNaN(skinRow)) {
                    skinRow = mIdStr.includes('_') ? parseInt(mIdStr.split('_')[1], 10) : parseInt(mIdStr, 10);
                }
                if (isNaN(skinRow)) return;
                this.canvasesToUpdate.push({ 
                    ctx: canvas.getContext('2d'), 
                    monsterId: skinRow, 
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

        BASE_EVADE_RATE: 5,
        MIN_EVADE_RATE: 5,
        MAX_EVADE_RATE: 95,

        calcRelativeEvadeBonus: function(defenderAgi, attackerAgi) {
            const defAgi = Number(defenderAgi) || 0;
            const atkAgi = Number(attackerAgi) || 0;
            if (atkAgi <= 0) return defAgi > 0 ? 100 : 0;
            const ratio = defAgi / atkAgi;
            if (ratio <= 1) return 0;
            const complete = Math.floor(ratio) - 1;
            let bonus = 0;
            for (let i = 0; i < complete; i++) bonus += 50 / Math.pow(2, i);
            bonus += (ratio - Math.floor(ratio)) * (50 / Math.pow(2, complete));
            return bonus;
        },

        calcPhysicalEvadeRate: function(attackerAgi, defenderAgi, evadeBonus, hitBonus) {
            const baseEvade = this.BASE_EVADE_RATE + (Number(evadeBonus) || 0);
            const relative = this.calcRelativeEvadeBonus(defenderAgi, attackerAgi);
            const raw = baseEvade + relative - (Number(hitBonus) || 0);
            return Math.max(this.MIN_EVADE_RATE, Math.min(this.MAX_EVADE_RATE, raw));
        },

        calcPhysicalHitRate: function(attackerAgi, defenderAgi, evadeBonus, hitBonus) {
            return 100 - this.calcPhysicalEvadeRate(attackerAgi, defenderAgi, evadeBonus, hitBonus);
        },

        getMasteryAtkBonus: function() {
            let sum = 0;
            (window.playerSkills || []).forEach(function(sk) {
                if (sk.meta && sk.meta.skillKind === 'weapon_mastery') {
                    sum += 20 * (sk.level || 1);
                } else if (sk.computedStats && sk.computedStats.atkBonus) {
                    sum += sk.computedStats.atkBonus;
                }
            });
            return sum;
        },

        getMasteryMpBonus: function() {
            let sum = 0;
            (window.playerSkills || []).forEach(function(sk) {
                if (sk.meta && sk.meta.skillKind === 'mp_mastery') {
                    const perLv = sk.meta.mpPerLevel || (sk.skillKey === 'life_magic_mastery' ? 150 : 0);
                    sum += perLv * (sk.level || 1);
                } else if (sk.computedStats && sk.computedStats.mpBonus) {
                    sum += sk.computedStats.mpBonus;
                }
            });
            return sum;
        },

        getMasteryHpBonus: function() {
            let sum = 0;
            (window.playerSkills || []).forEach(function(sk) {
                if (sk.meta && sk.meta.skillKind === 'hp_mastery') {
                    const perLv = sk.meta.hpPerLevel || (sk.skillKey === 'life_stamina_mastery' ? 70 : 0);
                    sum += perLv * (sk.level || 1);
                } else if (sk.computedStats && sk.computedStats.hpBonus && sk.meta?.skillKind === 'hp_mastery') {
                    sum += sk.computedStats.hpBonus;
                }
            });
            return sum;
        },

        getMasteryArmorBonuses: function() {
            let def = 0;
            let hp = 0;
            (window.playerSkills || []).forEach(function(sk) {
                if (sk.meta && sk.meta.skillKind === 'armor_mastery') {
                    const defPerLv = sk.meta.defPerLevel || (sk.skillKey === 'life_armor_mastery' ? 5 : 0);
                    const hpPerLv = sk.meta.hpPerLevel || (sk.skillKey === 'life_armor_mastery' ? 30 : 0);
                    def += defPerLv * (sk.level || 1);
                    hp += hpPerLv * (sk.level || 1);
                } else if (sk.computedStats && sk.meta?.skillKind === 'armor_mastery') {
                    if (sk.computedStats.defBonus) def += sk.computedStats.defBonus;
                    if (sk.computedStats.hpBonus) hp += sk.computedStats.hpBonus;
                }
            });
            return { def, hp };
        },

        getBpRefinementBonuses: function() {
            const out = { vit: 0, str: 0, tgh: 0, agi: 0, mag: 0 };
            (window.playerSkills || []).forEach(function(sk) {
                if (sk.meta && sk.meta.skillKind === 'bp_refinement' && sk.meta.bpStat) {
                    const perLv = sk.meta.bpPerLevel || 5;
                    out[sk.meta.bpStat] = (out[sk.meta.bpStat] || 0) + perLv * (sk.level || 1);
                } else if (sk.computedStats && sk.computedStats.bpStat && sk.computedStats.bpBonus) {
                    out[sk.computedStats.bpStat] = (out[sk.computedStats.bpStat] || 0) + sk.computedStats.bpBonus;
                }
            });
            return out;
        },

        getRefinementHitBonus: function() {
            let sum = 0;
            (window.playerSkills || []).forEach(function(sk) {
                if (sk.meta && sk.meta.skillKind === 'hit_refinement') {
                    const base = sk.meta.basePct ?? 10;
                    const step = sk.meta.pctPerLevel ?? 5;
                    sum += base + ((sk.level || 1) - 1) * step;
                } else if (sk.computedStats && sk.computedStats.hitPct) {
                    sum += sk.computedStats.hitPct;
                }
            });
            return sum;
        },

        getRefinementEvadeBonus: function() {
            let sum = 0;
            (window.playerSkills || []).forEach(function(sk) {
                if (sk.meta && sk.meta.skillKind === 'evade_refinement') {
                    const base = sk.meta.basePct ?? 10;
                    const step = sk.meta.pctPerLevel ?? 5;
                    sum += base + ((sk.level || 1) - 1) * step;
                } else if (sk.computedStats && sk.computedStats.evadePct) {
                    sum += sk.computedStats.evadePct;
                }
            });
            return sum;
        },

        getRefinementCritBonus: function() {
            let sum = 0;
            (window.playerSkills || []).forEach(function(sk) {
                if (sk.meta && sk.meta.skillKind === 'crit_refinement') {
                    const base = sk.meta.basePct ?? 10;
                    const step = sk.meta.pctPerLevel ?? 5;
                    sum += base + ((sk.level || 1) - 1) * step;
                } else if (sk.computedStats && sk.computedStats.critPct) {
                    sum += sk.computedStats.critPct;
                }
            });
            return sum;
        },

        getRefinementCtrBonus: function() {
            let sum = 0;
            (window.playerSkills || []).forEach(function(sk) {
                if (sk.meta && sk.meta.skillKind === 'ctr_refinement') {
                    const base = sk.meta.basePct ?? 10;
                    const step = sk.meta.pctPerLevel ?? 5;
                    sum += base + ((sk.level || 1) - 1) * step;
                } else if (sk.computedStats && sk.computedStats.ctrPct) {
                    sum += sk.computedStats.ctrPct;
                }
            });
            return sum;
        },

        getEquippedWeaponBonuses: function() {
            const w = window.WeaponInstanceStats;
            const eq = window.playerEquipment && window.playerEquipment.weapon;
            if (!eq) return { atk: 0, agi: 0, hit: 0, crit: 0, ctr: 0 };
            if (w && w.sumWeaponBonuses) return w.sumWeaponBonuses(eq);
            return {
                atk: Number(eq.stats && eq.stats.atk) || 0,
                agi: Number(eq.stats && eq.stats.agi) || 0,
                hit: Number(eq.stats && eq.stats.hit) || 0,
                crit: Number(eq.stats && eq.stats.crit) || 0,
                ctr: Number(eq.stats && eq.stats.ctr) || 0,
            };
        },

        getEquippedArmorBonuses: function() {
            const w = window.WeaponInstanceStats;
            const eq = window.playerEquipment && window.playerEquipment.body;
            if (!eq) return { def: 0, evade: 0 };
            if (w && w.sumArmorBonuses) return w.sumArmorBonuses(eq);
            return {
                def: Number(eq.stats && eq.stats.def) || 0,
                evade: Number(eq.stats && eq.stats.evade) || 0,
            };
        },

        getEquippedFeetBonuses: function() {
            const w = window.WeaponInstanceStats;
            const eq = window.playerEquipment && window.playerEquipment.feet;
            if (!eq) return { def: 0, agi: 0 };
            if (w && w.sumFeetBonuses) return w.sumFeetBonuses(eq);
            return {
                def: Number(eq.stats && eq.stats.def) || 0,
                agi: Number(eq.stats && eq.stats.agi) || 0,
            };
        },

        getEquippedHeadBonuses: function() {
            const w = window.WeaponInstanceStats;
            const eq = window.playerEquipment && window.playerEquipment.head;
            if (!eq) return { def: 0, hp: 0, mp: 0 };
            if (w && w.sumHeadBonuses) return w.sumHeadBonuses(eq);
            return {
                def: Number(eq.stats && eq.stats.def) || 0,
                hp: Number(eq.stats && eq.stats.hp) || 0,
                mp: Number(eq.stats && eq.stats.mp) || 0,
            };
        },

        getEquippedAccBonuses: function() {
            const slots = ['acc1', 'acc2', 'acc3', 'acc4'];
            const rows = [];
            for (const key of slots) {
                const eq = window.playerEquipment && window.playerEquipment[key];
                if (!eq) continue;
                rows.push({
                    item_id: eq.id,
                    id: eq.id,
                    stats: eq.stats,
                    atk: eq.stats && eq.stats.atk,
                    def: eq.stats && eq.stats.def,
                    ext_agi: eq.stats && eq.stats.agi,
                    ext_tgh: eq.stats && eq.stats.hp,
                    ext_mag: eq.stats && eq.stats.mp,
                    bon_vit: eq.stats && eq.stats.vit,
                    bon_str: eq.stats && eq.stats.str,
                    bon_tgh: eq.stats && eq.stats.tgh,
                    bon_agi: eq.stats && eq.stats.agi,
                    bon_mag: eq.stats && eq.stats.mag,
                    hit_rate: eq.stats && eq.stats.hit,
                    crit_rate: eq.stats && eq.stats.crit,
                    ctr_rate: eq.stats && eq.stats.ctr,
                    evade_rate: eq.stats && eq.stats.evade,
                    crit_dmg: eq.stats && eq.stats.critDmg,
                    hp_regen: eq.stats && eq.stats.hpRegen,
                });
            }
            if (window.WeaponInstanceStats && window.WeaponInstanceStats.sumAccessoryBonuses) {
                return window.WeaponInstanceStats.sumAccessoryBonuses(rows);
            }
            if (window.AccessoryStats && window.AccessoryStats.sumAccessoryBonusesFromRows) {
                return window.AccessoryStats.sumAccessoryBonusesFromRows(rows);
            }
            const out = { atk: 0, def: 0, agi: 0, hp: 0, mp: 0, hit: 0, crit: 0, ctr: 0, evade: 0, critDmg: 0, hpRegen: 0 };
            for (const key of slots) {
                const eq = window.playerEquipment && window.playerEquipment[key];
                if (!eq || !eq.stats) continue;
                out.atk += Number(eq.stats.atk) || 0;
                out.def += Number(eq.stats.def) || 0;
                out.agi += Number(eq.stats.agi) || 0;
                out.hp += Number(eq.stats.hp) || 0;
                out.mp += Number(eq.stats.mp) || 0;
            }
            return out;
        },

        syncPlayerStatsFromEquipResult: function(result) {
            if (!result || result.maxHp == null) return;
            if (window.player) {
                window.player.hp = result.hp;
                window.player.mp = result.mp;
                window.player.max_hp = result.maxHp;
                window.player.max_mp = result.maxMp;
            }
            const ud = localStorage.getItem('game_user_data');
            if (ud) {
                try {
                    const parsed = JSON.parse(ud);
                    parsed.hp = result.hp;
                    parsed.mp = result.mp;
                    parsed.max_hp = result.maxHp;
                    parsed.max_mp = result.maxMp;
                    localStorage.setItem('game_user_data', JSON.stringify(parsed));
                } catch (e) { /* ignore */ }
            }
        },

        calculateCombatStats: function(bp) {
            const bpRef = this.getBpRefinementBonuses();
            const v = (bp.vit || 0) + (bpRef.vit || 0);
            const s = (bp.str || 0) + (bpRef.str || 0);
            const t = (bp.tgh || 0) + (bpRef.tgh || 0);
            const a = (bp.agi || 0) + (bpRef.agi || 0);
            const m = (bp.mag || 0) + (bpRef.mag || 0);
            const f = Math.floor;
            const weapon = this.getEquippedWeaponBonuses();
            const armor = this.getEquippedArmorBonuses();
            const feet = this.getEquippedFeetBonuses();
            const head = this.getEquippedHeadBonuses();
            const acc = this.getEquippedAccBonuses();
            const armorMastery = this.getMasteryArmorBonuses();
            const baseMaxHp = f(50 + v * 10 + s * 2 + t * 2 + a * 2 + m);
            const maxHp = baseMaxHp + this.getMasteryHpBonus() + head.hp + armorMastery.hp + acc.hp;
            const baseMaxMp = f(20 + v * 2 + s * 2 + t * 2 + a * 2 + m * 20);
            const maxMp = baseMaxMp + this.getMasteryMpBonus() + head.mp + acc.mp;
            const baseAtk = f(20 + v + s * 3 + t * 0.5 + a * 0.5 + m * 1.5);
            const atk = baseAtk + this.getMasteryAtkBonus() + weapon.atk + acc.atk;
            const def = f(v + s * 0.5 + t * 3 + a * 0.5 + m * 0.75) + armor.def + feet.def + head.def + armorMastery.def + acc.def;
            const agi = f(v + s * 0.5 + t * 0.5 + a * 3 + m * 0.75) + weapon.agi + feet.agi + acc.agi;
            const minDmg = Math.max(1, f(atk * 0.1));
            const refAgi = 40;
            const hitRefBonus = this.getRefinementHitBonus();
            const evadeRefBonus = this.getRefinementEvadeBonus() + armor.evade;
            const hitVsRef = this.calcPhysicalHitRate(agi, refAgi, 0, weapon.hit + hitRefBonus + (acc.hit || 0));
            const beHitVsRef = this.calcPhysicalHitRate(refAgi, agi, evadeRefBonus + (acc.evade || 0), 0);
            const critRate = this.computeBookCritRate({ critBonus: weapon.crit + this.getRefinementCritBonus() + (acc.crit || 0) });
            const counterRate = this.computeBookCounterRate({ ctrBonus: weapon.ctr + this.getRefinementCtrBonus() + (acc.ctr || 0) });
            return {
                maxHp,
                maxMp,
                atk,
                def,
                agi,
                minDmg,
                hitVsRef,
                beHitVsRef,
                dodgeVsRef: 100 - beHitVsRef,
                critRate,
                counterRate,
                weaponBonus: weapon,
                armorBonus: armor,
                feetBonus: feet,
                headBonus: head,
                accBonus: acc,
            };
        },

        calcPetAbsoluteBP: function(pet) {
            const pack = this.getPetRefinementPack(pet);
            if (pack) return pack.refinedBP;
            const rebirthBonus = Math.max(0, Number(pet.rebirth_bp) || 0);
            const totalBP = 40 + ((pet.level || 1) - 1) * 5 + rebirthBonus;
            const growth = pet.bp || { vit: 20, str: 20, tgh: 20, agi: 20, mag: 20 };
            const sum = Object.values(growth).reduce((a, b) => a + b, 0) || 1;
            const abs = {};
            for (const k in growth) abs[k] = (totalBP * growth[k]) / sum;
            return abs;
        },

        getPetRefinementPack: function(pet) {
            const fn = window.PetRefinementFromCommands?.buildPetCombatFromPet;
            if (!fn || !pet) return null;
            return fn(pet, (key) => {
                if (window.SKILL_DATABASE?.[key]) return window.SKILL_DATABASE[key];
                return window.PetRefinementFromCommands?.getRefinementSkillMeta?.(key) || null;
            });
        },

        petRefinementHint: function(value, suffix) {
            const n = Number(value) || 0;
            if (!n) return '';
            return ' <span style="font-size:9px;color:#b15b00">(+' + n + suffix + ')</span>';
        },

        calculatePetCombatStats: function(pet) {
            const pack = this.getPetRefinementPack(pet);
            const f = Math.floor;
            let maxHp, maxMp, atk, def, agi;
            // pack.stats 已含體型倍率（只乘純 BP，精修之後再加）
            if (pack?.stats) {
                maxHp = Number(pack.stats.hp) || 0;
                maxMp = Number(pack.stats.mp) || 0;
                atk = Number(pack.stats.atk) || 0;
                def = Number(pack.stats.def) || 0;
                agi = Number(pack.stats.agi) || 0;
            } else {
                const bp = this.calcPetAbsoluteBP(pet);
                const v = bp.vit || 0, s = bp.str || 0, t = bp.tgh || 0, a = bp.agi || 0, m = bp.mag || 0;
                const pure = {
                    hp: f(50 + v * 10 + s * 2 + t * 2 + a * 2 + m),
                    mp: f(20 + v * 2 + s * 2 + t * 2 + a * 2 + m * 20),
                    atk: f(20 + v + s * 3 + t * 0.5 + a * 0.5 + m * 1.5),
                    def: f(v + s * 0.5 + t * 3 + a * 0.5 + m * 0.75),
                    agi: f(v + s * 0.5 + t * 0.5 + a * 3 + m * 0.75),
                };
                const scale = this.normalizePetScale(pet?.scale);
                let sized = pure;
                if (scale > 1) {
                    sized = {
                        ...pure,
                        atk: f(pure.atk + pure.atk * (scale - 1)),
                        hp: f(pure.hp + pure.hp * (scale - 1)),
                    };
                } else if (scale < 1 && scale > 0) {
                    sized = {
                        ...pure,
                        agi: f(pure.agi + pure.agi * ((1 / scale) - 1)),
                    };
                }
                maxHp = sized.hp;
                maxMp = sized.mp;
                atk = sized.atk;
                def = sized.def;
                agi = sized.agi;
            }
            const minDmg = Math.max(1, f(atk * 0.1));
            const refAgi = 40;
            const hitBonus = pack?.pctBonus?.hit || 0;
            const evadeBonus = pack?.pctBonus?.evade || 0;
            const hitVsRef = this.calcPhysicalHitRate(agi, refAgi, 0, hitBonus);
            const beHitVsRef = this.calcPhysicalHitRate(refAgi, agi, evadeBonus, 0);
            return {
                maxHp,
                maxMp,
                atk,
                def,
                agi,
                minDmg,
                hitVsRef,
                beHitVsRef,
                dodgeVsRef: 100 - beHitVsRef,
                bpBonus: pack?.bpBonus || null,
                pctBonus: pack?.pctBonus || null,
                statDelta: pack?.statDelta || null,
                baseBP: pack?.baseBP || null,
            };
        },

        computeBookCritRate: function(unitLike) {
            const base = 5;
            const bonus = Number(unitLike && (unitLike.critBonus ?? unitLike.crit_bonus ?? unitLike.crit ?? 0)) || 0;
            return Math.max(0, Math.min(100, base + bonus));
        },

        computeBookCounterRate: function(unitLike) {
            const base = 5;
            const bonus = Number(unitLike && (unitLike.ctrBonus ?? unitLike.ctr_bonus ?? unitLike.counter ?? unitLike.ctr ?? 0)) || 0;
            return Math.max(0, Math.min(100, base + bonus));
        },

        normalizeElementAttributes: function(attrs) {
            if (!attrs || typeof attrs !== 'object') {
                return { earth: 0, water: 0, fire: 0, wind: 0 };
            }
            return {
                earth: Number(attrs.earth) || 0,
                water: Number(attrs.water) || 0,
                fire: Number(attrs.fire) || 0,
                wind: Number(attrs.wind) || 0,
            };
        },

        getPetElementAttributes: function(pet) {
            if (!pet) return { earth: 0, water: 0, fire: 0, wind: 0 };
            if (pet.attributes) return this.normalizeElementAttributes(pet.attributes);
            const mdb = window.MonsterDB;
            if (mdb && pet.monster_id && mdb[pet.monster_id] && mdb[pet.monster_id].attributes) {
                return this.normalizeElementAttributes(mdb[pet.monster_id].attributes);
            }
            return { earth: 0, water: 0, fire: 0, wind: 0 };
        },

        normalizePetScale: function(rawScale) {
            const n = Number(rawScale);
            const safe = Number.isFinite(n) ? n : 1;
            return Math.max(0.3, Math.min(2.5, Number(safe.toFixed(2))));
        },

        getPetSizeLabel: function(pet) {
            const scale = this.normalizePetScale(pet?.scale);
            const labels = ['超細粒', '極細', '好細', '偏細', '中細', '中等', '中大', '偏大', '巨大', '超巨'];
            const ratio = (scale - 0.3) / 2.2;
            const idx = Math.max(0, Math.min(9, Math.floor(ratio * 10)));
            return { label: labels[idx], level: idx + 1, scale };
        },

        buildElementGridHTML: function(ele) {
            const e = ele || { earth: 0, water: 0, fire: 0, wind: 0 };
            return '<div class="stat-section">元素屬性</div>' +
                '<div class="ele-grid">' +
                    '<div class="ele-item bg-earth"><span>地</span><span>' + e.earth + '</span></div>' +
                    '<div class="ele-item bg-water"><span>水</span><span>' + e.water + '</span></div>' +
                    '<div class="ele-item bg-fire"><span>火</span><span>' + e.fire + '</span></div>' +
                    '<div class="ele-item bg-wind"><span>風</span><span>' + e.wind + '</span></div>' +
                '</div>';
        },

        getCommandCardMeta: function(cmd) {
            const raw = String(cmd || '').trim();
            const skillMatch = raw.match(/^skill_(.+)_lv(\d+)$/);
            if (skillMatch) {
                const skillKey = skillMatch[1];
                const lv = skillMatch[2];
                const fallbackNames = {
                    ml_v2_combo: '連擊',
                    ml_v2_power_slash: '強力斬',
                    ml_v2_armor_break: '破防擊',
                    ml_v2_counter_stance: '主動反擊',
                    ml_v2_flash_strike: '閃擊',
                    ml_v2_position_guard: '位置保護',
                    life_vit_refinement: '體力精修',
                    life_hit_refinement: '命中精修',
                    life_evade_refinement: '閃避精修',
                    life_crit_refinement: '暴擊精修',
                    life_ctr_refinement: '反擊精修',
                    life_str_refinement: '力量精修',
                    life_tgh_refinement: '強度精修',
                    life_agi_refinement: '速度精修',
                    life_mag_refinement: '魔法精修',
                    ml_v2_magic_earth: '落石魔法',
                    ml_v2_magic_fire: '火焰魔法',
                    ml_v2_magic_water: '水螺旋魔法',
                    ml_v2_magic_wind: '閃電魔法',
                    ml_v2_group_magic_earth: '三連落石魔法',
                    ml_v2_group_magic_fire: '三連火焰魔法',
                    ml_v2_group_magic_water: '三連水螺旋魔法',
                    ml_v2_group_magic_wind: '三連閃電魔法',
                    ml_v2_group_heal: '三連治療',
                };
                const dbName = window.SKILL_DATABASE?.[skillKey]?.name || fallbackNames[skillKey];
                const label = dbName ? `${dbName} Lv${lv}` : `${skillKey} Lv${lv}`;
                const isMagic = skillKey.startsWith('ml_v2_magic_') || skillKey.startsWith('ml_v2_group_magic_');
                const isTechnique = skillKey === 'ml_v2_combo' || skillKey === 'ml_v2_power_slash'
                    || skillKey === 'ml_v2_armor_break'
                    || skillKey === 'ml_v2_counter_stance'
                    || skillKey === 'ml_v2_flash_strike'
                    || skillKey === 'ml_v2_position_guard'
                    || skillKey === 'ml_combo' || skillKey === 'ml_power_slash';
                const meta = window.SKILL_DATABASE?.[skillKey]
                    || window.PetRefinementFromCommands?.getRefinementSkillMeta?.(skillKey);
                const isRefinement = meta?.subCategory === 'refinement'
                    || meta?.skillKind === 'hit_refinement'
                    || meta?.skillKind === 'evade_refinement'
                    || meta?.skillKind === 'crit_refinement'
                    || meta?.skillKind === 'ctr_refinement'
                    || meta?.skillKind === 'bp_refinement';
                if (isRefinement) {
                    return {
                        cls: 'def',
                        name: label,
                        sub: '精修指令（防禦）',
                        type: 'def',
                        forced: false,
                    };
                }
                const skillLv = Math.max(1, parseInt(lv, 10) || 1);
                const mpSub = isTechnique ? ` · MP ${skillLv * 5}` : '';
                return {
                    cls: isMagic ? 'magic' : 'tech',
                    name: label,
                    sub: (isMagic ? '魔法指令' : '鬥技指令') + mpSub,
                    type: isMagic ? 'standby' : 'atk',
                    forced: false,
                };
            }
            if (raw === 'attack' || raw === 'force_attack') {
                const forced = raw === 'force_attack';
                return { cls: forced ? 'force-atk' : 'atk', name: '攻擊', sub: forced ? '攻擊指令' : '一般攻擊', type: 'atk', forced };
            }
            if (raw === 'defense' || raw === 'force_defense') {
                const forced = raw === 'force_defense';
                return { cls: forced ? 'force-def' : 'def', name: '防禦', sub: forced ? '防禦指令' : '一般防禦', type: 'def', forced };
            }
            const forced = raw === 'force_standby';
            return { cls: forced ? 'force-standby' : 'standby', name: '待機', sub: forced ? '待機指令' : '一般待機', type: 'standby', forced };
        },

        open: function() {
            if (window.isInTrade) {
                alert('交易中無法開啟手冊');
                return;
            }
            if (window.isBattling && window.TutorialSystem?.getStep?.() === 'battle_win') {
                setTimeout(() => this.open(), 300);
                return;
            }
            if (window.TutorialSystem?.isActive?.() && !window.TutorialSystem.allowGameAction('open_book')) {
                return;
            }
            if (window.ActionSystem && typeof window.ActionSystem.close === 'function') {
                window.ActionSystem.close();
            }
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
            try { window.playSfx?.('menu_open'); } catch (_) {}
            window.TutorialSystem?.onEvent?.('book_opened');
            window.TutorialSystem?.refreshSpotlight?.();
            
            this.boundHandleMove = this.handleMove.bind(this);
            this.boundHandleEnd = this.handleEnd.bind(this);
            window.addEventListener('mousemove', this.boundHandleMove);
            window.addEventListener('touchmove', this.boundHandleMove, { passive: false });
            window.addEventListener('mouseup', this.boundHandleEnd);
            window.addEventListener('touchend', this.boundHandleEnd);
        },

        renderMainMenu: function() {
            this.petAnimationManager.stop();
            this._friendsView = null;
            this._activeChatFriendId = null;
            document.getElementById('parchment-menu').innerHTML = 
                '<div class="menu-title">📜 ' + _tx('冒險手冊') + '</div>' +
                '<div class="menu-item" id="book-menu-status" onclick="BookSystem.action(\'人物狀態\')">👤 ' + _tx('人物狀態') + '</div>' +
                '<div class="menu-item" id="book-menu-equip" onclick="BookSystem.action(\'裝備物品\')">🎒 ' + _tx('裝備物品') + '</div>' +
                '<div class="menu-item" onclick="BookSystem.action(\'技能列表\')">📖 ' + _tx('技能列表') + '</div>' +
                '<div class="menu-item" id="book-menu-pets" onclick="BookSystem.action(\'我的寵物\')">🐾 ' + _tx('我的寵物') + '</div>' +
                '<div class="menu-item" id="book-menu-mora-shop" onclick="BookSystem.action(\'摩拉商城\')">💎 ' + _tx('摩拉商城') + '</div>' +
                '<div class="menu-item" onclick="BookSystem.action(\'我的好友\')">👥 ' + _tx('我的好友') + '</div>' +
                '<div class="menu-item" onclick="BookSystem.action(\'系統設定\')">⚙️ ' + _tx('系統設定') + '</div>' +
                '<div class="menu-item" id="book-menu-logout" onclick="BookSystem.action(\'登出回城\')">🏠 ' + _tx('登出回城') + '</div>' +
                '<div style="text-align:center; margin-top:8px; cursor:pointer; font-size:11px; font-weight:bold; color:#8a6f48;" onclick="BookSystem.close()">[ ' + _tx('關閉手冊') + ' ]</div>';
            window.TutorialSystem?.refreshSpotlight?.();
        },

        loadPlayerInventoryFromServer: async function() {
            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            const username = localData ? localData.username : null;
            if (!username) {
                return { success: false, message: '無法獲取用戶名，請先登入！' };
            }
            try {
                const invRes = await fetch(this.API_BASE + '/get-inventory?username=' + encodeURIComponent(username));
                if (!invRes.ok) {
                    return { success: false, message: '伺服器回應錯誤: ' + invRes.status };
                }
                const dbItems = await invRes.json();
                window.playerInventory = new Array(20).fill(null);
                window.playerEquipment = { head: null, weapon: null, body: null, feet: null, acc1: null, acc2: null, acc3: null, acc4: null };
                dbItems.forEach(function(item) {
                    const slot = parseInt(item.slot_id, 10);
                    const itemDef = typeof window.getItemInfo === 'function'
                        ? window.getItemInfo(String(item.item_id))
                        : null;
                    const Acc = window.AccessoryStats;
                    const isAccessory = Acc && Acc.isAccessoryLootId(item.item_id);

                    let stats;
                    if (isAccessory && slot >= 25 && slot <= 28) {
                        // 裝備中飾物：完整解析
                        const accStats = Acc.accessoryStatsFromDbRow(item);
                        stats = {
                            ...accStats,
                            accLevel: accStats.accLevel,
                            accQuality: accStats.accQuality,
                        };
                    } else if (isAccessory) {
                        // 背包中飾物：保留 acc_level/acc_quality 嘅 LV 訊息，但唔重算 stats（DB 已經存咗 bon_* 喺 row 入面）
                        stats = {
                            vit: Number(item.bon_vit) || 0,
                            str: Number(item.bon_str) || 0,
                            tgh: Number(item.bon_tgh) || 0,
                            agi: Number(item.bon_agi) || 0,
                            mag: Number(item.bon_mag) || 0,
                            hit: Number(item.hit_rate) || 0,
                            crit: Number(item.crit_rate) || 0,
                            ctr: Number(item.ctr_rate) || 0,
                            evade: Number(item.evade_rate) || 0,
                            critDmg: Number(item.crit_dmg) || 0,
                            hpRegen: Number(item.hp_regen) || 0,
                            accLevel: Number(item.acc_level) || 1,
                            accQuality: Number(item.acc_quality) || 0,
                        };
                    } else {
                        stats = window.WeaponInstanceStats
                            ? window.WeaponInstanceStats.statsFromDbRow(item, itemDef)
                            : { atk: item.atk, def: item.def };
                    }

                    if (!isAccessory && slot >= 25 && slot <= 28) {
                        // 裝備中非飾物（如頭盔/靴）
                        stats = {
                            atk: Number(item.atk) || 0,
                            def: Number(item.def) || 0,
                            agi: Number(item.ext_agi) || 0,
                            hp: Number(item.ext_tgh) || 0,
                            mp: Number(item.ext_mag) || 0,
                        };
                    }

                    // 統一從 DB row 拎 acc_level/acc_quality（如果 row 冇，用 stats 內嘅）
                    const accLevelRaw = item.acc_level != null ? Number(item.acc_level)
                        : (stats.accLevel != null ? Number(stats.accLevel) : null);
                    const accQualityRaw = item.acc_quality != null ? Number(item.acc_quality)
                        : (stats.accQuality != null ? Number(stats.accQuality) : null);

                    const itemData = {
                        id: item.item_id,
                        count: item.quantity,
                        instanceId: item.instance_id,
                        creatorName: item.creator_name || null,
                        stats: stats,
                        accLevel: accLevelRaw,
                        accQuality: accQualityRaw,
                    };
                    if (slot >= 0 && slot < 20) {
                        window.playerInventory[slot] = itemData;
                    } else if (slot >= 21 && slot <= 28) {
                        const eqMap = { 21:'head', 22:'weapon', 23:'body', 24:'feet', 25:'acc1', 26:'acc2', 27:'acc3', 28:'acc4' };
                        if (eqMap[slot]) window.playerEquipment[eqMap[slot]] = itemData;
                    }
                });
                return { success: true };
            } catch (err) {
                return { success: false, message: err.message || '載入背包失敗' };
            }
        },

        renderInventoryPage: async function() {
            this.petAnimationManager.stop();
            this.closeItemDetail();
            window.TutorialSystem?.clearSpotlight?.();
            const menu = document.getElementById('parchment-menu');
            menu.innerHTML = '<div class="menu-title">🎒 裝備物品</div><div style="text-align:center; padding:30px; font-weight:bold; color:#5c4731;">🎒 正在翻找包包...</div>';

            try {
                const localData = JSON.parse(localStorage.getItem('game_user_data'));
                const username = localData ? localData.username : null;
                const charId = localData ? (localData.char_id || localData.id) : null;
                if (!username) {
                    throw new Error("無法獲取用戶名，請先登入！");
                }

                this.inventoryGold = 0;
                const invLoad = await this.loadPlayerInventoryFromServer();
                if (!invLoad.success) {
                    throw new Error(invLoad.message || '載入背包失敗');
                }

                if (charId) {
                    try {
                        const goldRes = await fetch(this.API_BASE + '/get-ability/' + charId);
                        const goldData = await goldRes.json();
                        if (goldData.success && goldData.ability) {
                            this.inventoryGold = goldData.ability.gold ?? 0;
                        }
                    } catch (e) {
                        console.warn('[BookSystem] load gold failed', e);
                    }
                    try {
                        const skillRes = await fetch(this.API_BASE + '/get-skills/' + charId);
                        const skillData = await skillRes.json();
                        if (skillData.success) window.playerSkills = skillData.skills || [];
                    } catch (e) {
                        console.warn('[BookSystem] load skills failed', e);
                    }
                }

                const eqSlotTags = {
                    head: '頭部', acc1: '飾品一', weapon: '武器', acc3: '飾品三',
                    acc2: '飾品二', body: '防具', acc4: '飾品四', feet: '鞋子'
                };
                const eqSlotStyles = {
                    head: 'margin-bottom: -8px; z-index: 10;',
                    feet: 'margin-top: -8px; z-index: 10;'
                };
                const tagTopSlots = ['head', 'acc1', 'acc2'];

                function buildEqSlot(key) {
                    const tagClass = tagTopSlots.includes(key) ? 'slot-tag tag-top' : 'slot-tag';
                    const extraStyle = eqSlotStyles[key] || '';
                    return '<div class="slot" id="slot-' + key + '" style="' + extraStyle + '" ' +
                        'onmousedown="BookSystem.handleEqStart(event, \'' + key + '\')" ' +
                        'ontouchstart="BookSystem.handleEqStart(event, \'' + key + '\')">' +
                        '<span class="' + tagClass + '">' + eqSlotTags[key] + '</span></div>';
                }

                let invHTML = '';
                for (let i = 0; i < 20; i++) {
                    invHTML += '<div class="inv-slot" id="inv-slot-' + i + '" ' +
                        'onmousedown="BookSystem.handleStart(event, ' + i + ')" ' +
                        'ontouchstart="BookSystem.handleStart(event, ' + i + ')"></div>';
                }

                menu.innerHTML = 
                    '<div class="menu-title">🎒 裝備物品</div>' +
                    '<div class="eq-paper-doll">' +
                        buildEqSlot('head') +
                        '<div class="eq-main-row">' +
                            '<div class="eq-side-col">' +
                                buildEqSlot('acc1') +
                                buildEqSlot('weapon') +
                                buildEqSlot('acc3') +
                            '</div>' +
                            '<div class="char-preview" id="char-preview-box"></div>' +
                            '<div class="eq-side-col">' +
                                buildEqSlot('acc2') +
                                buildEqSlot('body') +
                                buildEqSlot('acc4') +
                            '</div>' +
                        '</div>' +
                        buildEqSlot('feet') +
                    '</div>' +
                    '<div class="inv-grid" id="main-inventory">' + invHTML + '</div>' +
                    '<div id="item-detail-panel" class="item-detail-panel" style="display:none;"></div>' +
                    '<div style="text-align:right; font-weight:bold; color:#b15b00; font-size:12px; margin-top:6px; font-family:Georgia;">' +
                        '💰 GOLD: <span id="inv-gold-val">' + (this.inventoryGold || 0).toLocaleString() + '</span>' +
                    '</div>' +
                    '<div class="menu-item" style="margin-top:5px; background:linear-gradient(to bottom, #bdab8c, #8d6e63); color:white;" onclick="BookSystem.renderMainMenu()">⬅️ 返回主選單</div>';
                
                this.drawIcons();
                this.drawCharacterPreview();
            } catch (err) {
                console.error("【背包系統錯誤】無法從伺服器獲取物品:", err);
                menu.innerHTML = '<div class="menu-title">🎒 系統錯誤</div><div style="text-align:center; padding:20px; color:red; font-weight:bold;">美子連不上伺服器...😭<br><small>詳細原因請查看瀏覽器控制台 (F12)</small></div>';
            }
        },

        drawCharacterPreview: function() {
            const previewBox = document.getElementById('char-preview-box');
            if (!previewBox) return;
            previewBox.innerHTML = '';

            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            const skinId = this._getSkinId(localData?.skin_id);
            const idleImg = this._getPlayerIdleImage(skinId);

            const cvs = document.createElement('canvas');
            cvs.width = 60;
            cvs.height = 85;
            const ctx = cvs.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            previewBox.appendChild(cvs);

            if (this.previewAnimFrame) cancelAnimationFrame(this.previewAnimFrame);

            const self = this;
            const PREVIEW_SCALE = 0.7;

            const renderLoop = () => {
                if (!document.getElementById('char-preview-box')) return;

                ctx.clearRect(0, 0, 60, 85);
                if (!idleImg.complete) {
                    self.previewAnimFrame = requestAnimationFrame(renderLoop);
                    return;
                }

                const f = Math.floor(Date.now() / 333) % 6;
                const dW = 128 * PREVIEW_SCALE;
                const dH = 128 * PREVIEW_SCALE;
                const dx = (60 - dW) / 2;
                const dy = (85 - dH) / 2 + 5;
                ctx.drawImage(idleImg, f * 128, 0, 128, 128, dx, dy, dW, dH);

                self.previewAnimFrame = requestAnimationFrame(renderLoop);
            };

            renderLoop();
        },

        handleStart: function(e, index) {
            if (!window.playerInventory[index]) return;
            if (e.cancelable) e.preventDefault();
            this.dragData.sourceType = 'inv';
            this.dragData.startIndex = index;
            this.dragData.startEqKey = null;
            this.dragData.startX = e.clientX || (e.touches && e.touches[0].clientX);
            this.dragData.startY = e.clientY || (e.touches && e.touches[0].clientY);
            this.dragData.isDragging = false;
            this.dragData.slotElem = document.getElementById('inv-slot-' + index);
        },

        handleEqStart: function(e, slotKey) {
            if (!window.playerEquipment || !window.playerEquipment[slotKey]) return;
            if (e.cancelable) e.preventDefault();
            this.dragData.sourceType = 'eq';
            this.dragData.startEqKey = slotKey;
            this.dragData.startIndex = null;
            this.dragData.startX = e.clientX || (e.touches && e.touches[0].clientX);
            this.dragData.startY = e.clientY || (e.touches && e.touches[0].clientY);
            this.dragData.isDragging = false;
            this.dragData.slotElem = document.getElementById('slot-' + slotKey);
        },

        handleEqClick: function(e, slotKey) {
            if (this.dragData.isDragging) return;
            if (!window.playerEquipment || !window.playerEquipment[slotKey]) return;
            this.showItemDetail({ source: 'eq', slotKey: slotKey });
        },

        _beginDragProxy: function(point) {
            if (!this.dragData.slotElem) return;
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
        },

        _isDragActive: function() {
            return this.dragData.sourceType === 'inv'
                ? this.dragData.startIndex !== null
                : this.dragData.startEqKey !== null;
        },

        handleMove: function(e) {
            if (!this._isDragActive()) return;
            const point = e.touches ? e.touches[0] : e;

            if (!this.dragData.isDragging) {
                if (Math.abs(point.clientX - this.dragData.startX) > 3 || Math.abs(point.clientY - this.dragData.startY) > 3) {
                    this._beginDragProxy(point);
                }
            }

            if (this.dragData.isDragging) {
                if (e.cancelable) e.preventDefault();
                this.updateProxyPos(point);
            }
        },

        updateProxyPos: function(point) {
            if (this.dragData.proxyEl) {
                this.dragData.proxyEl.style.left = (point.clientX - 20) + 'px';
                this.dragData.proxyEl.style.top = (point.clientY - 20) + 'px';
            }
        },

        handleEnd: async function(e) {
            const wasDragging = this.dragData.isDragging;
            const sourceType = this.dragData.sourceType;
            const startIndex = this.dragData.startIndex;
            const startEqKey = this.dragData.startEqKey;

            if (wasDragging) {
                const point = e.changedTouches ? e.changedTouches[0] : e;
                const target = document.elementFromPoint(point.clientX, point.clientY);
                const targetInvSlot = target ? target.closest('.inv-slot') : null;
                const targetEqSlot = target ? target.closest('.slot[id^="slot-"]') : null;

                if (targetInvSlot && sourceType === 'inv') {
                    const endIndex = parseInt(targetInvSlot.id.replace('inv-slot-', ''), 10);
                    if (startIndex !== endIndex) {
                        await this.handleInvDrop(startIndex, endIndex);
                    }
                } else if (targetInvSlot && sourceType === 'eq') {
                    const endIndex = parseInt(targetInvSlot.id.replace('inv-slot-', ''), 10);
                    await this.moveEqToInv(startEqKey, endIndex);
                } else if (targetEqSlot) {
                    const targetEqKey = targetEqSlot.id.replace('slot-', '');
                    if (sourceType === 'inv') {
                        await this.equipWithSwap({ targetEqKey: targetEqKey, invIndex: startIndex });
                    } else if (sourceType === 'eq' && startEqKey !== targetEqKey) {
                        await this.equipWithSwap({ targetEqKey: targetEqKey, sourceEqKey: startEqKey });
                    }
                } else if (sourceType === 'inv') {
                    const invGrid = document.getElementById('main-inventory');
                    const dropInsideInv = invGrid && invGrid.contains(target);
                    if (!dropInsideInv) {
                        const item = window.playerInventory[startIndex];
                        if (item) {
                            const dbData = window.ITEM_DATABASE && window.ITEM_DATABASE[String(item.id)];
                            this.showDiscardConfirm(item, dbData);
                        }
                    }
                }
            } else if (sourceType === 'inv' && startIndex !== null) {
                this.handleInvClick(startIndex);
            } else if (sourceType === 'eq' && startEqKey) {
                this.handleEqClick(e, startEqKey);
            }

            if (this.dragData.proxyEl) this.dragData.proxyEl.remove();
            document.querySelectorAll('.inv-slot, .slot').forEach(s => s.classList.remove('dragging'));
            this.dragData = {
                sourceType: null, startIndex: null, startEqKey: null,
                isDragging: false, startX: 0, startY: 0, proxyEl: null, slotElem: null
            };
        },

        getStackMeta: function(itemId) {
            const db = window.ITEM_DATABASE;
            const dbData = db && db[String(itemId)];
            return {
                stackable: dbData ? dbData.stackable !== false : true,
                maxStack: (dbData && dbData.maxStack) || 99,
                name: dbData && dbData.name,
            };
        },

        getItemCount: function(item) {
            if (!item) return 0;
            const c = Number(item.count);
            return Number.isFinite(c) && c > 0 ? c : 1;
        },

        countInventoryItemQty: function(itemId) {
            const inv = window.playerInventory || [];
            let sum = 0;
            for (let i = 0; i < inv.length; i++) {
                const item = inv[i];
                if (item && Number(item.id) === Number(itemId)) {
                    sum += this.getItemCount(item);
                }
            }
            return sum;
        },

        isStackableItem: function(item) {
            if (!item || item.id == null) return false;
            return this.getStackMeta(item.id).stackable;
        },

        canMergeStacks: function(itemA, itemB) {
            if (!itemA || !itemB) return false;
            if (Number(itemA.id) !== Number(itemB.id)) return false;
            return this.isStackableItem(itemA);
        },

        reloadInventoryAndDraw: async function() {
            const invLoad = await this.loadPlayerInventoryFromServer();
            if (!invLoad.success) {
                alert(invLoad.message || '載入背包失敗');
                return false;
            }
            this.drawIcons();
            return true;
        },

        handleInvDrop: async function(from, to) {
            const inv = window.playerInventory || [];
            const itemA = inv[from];
            const itemB = inv[to];
            if (!itemA) return;

            if (!itemB) {
                if (this.isStackableItem(itemA) && this.getItemCount(itemA) > 1) {
                    const dbData = window.ITEM_DATABASE && window.ITEM_DATABASE[String(itemA.id)];
                    this.showSplitStackPrompt(itemA, dbData, from, to);
                    return;
                }
                await this.moveInvSlot(from, to);
                return;
            }

            if (this.canMergeStacks(itemA, itemB)) {
                await this.mergeStacks(from, to);
                return;
            }

            await this.swapItems(from, to);
        },

        moveInvSlot: async function(from, to) {
            const username = this.getUsername();
            if (!username) return;
            const itemA = window.playerInventory[from];
            if (!itemA) return;

            try {
                const res = await fetch(this.API_BASE + '/update-inventory-slots', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        username: username,
                        swaps: [{ instanceId: itemA.instanceId, newSlot: to }],
                    }),
                });
                const result = await res.json();
                if (!result.success) {
                    alert(result.message || '移動失敗');
                    return;
                }
                await this.reloadInventoryAndDraw();
            } catch (err) {
                console.error('移動物品失敗', err);
                alert('連線失敗');
            }
        },

        mergeStacks: async function(from, to) {
            const username = this.getUsername();
            if (!username) return;

            try {
                const res = await fetch(this.API_BASE + '/merge-inventory-stacks', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: username, fromSlot: from, toSlot: to }),
                });
                const result = await res.json();
                if (!result.success) {
                    alert(result.message || '合併失敗');
                    return;
                }
                await this.reloadInventoryAndDraw();
            } catch (err) {
                console.error('合併物品失敗', err);
                alert('連線失敗');
            }
        },

        showSplitStackPrompt: function(item, dbData, from, to) {
            const name = (dbData && dbData.name) || ('物品' + item.id);
            const maxQty = this.getItemCount(item);
            this.splitStackContext = { from: from, to: to, item: item, maxQty: maxQty };

            let overlay = document.getElementById('split-stack-overlay');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'split-stack-overlay';
                document.body.appendChild(overlay);
            }

            overlay.className = 'discard-overlay';
            overlay.innerHTML =
                '<div class="discard-dialog">' +
                    '<div style="font-weight:bold;margin-bottom:6px;">分拆到空格</div>' +
                    '<div style="color:#1a5276;font-weight:bold;">' + name + '</div>' +
                    '<div style="margin-top:8px;font-size:11px;">移動數量（共 ' + maxQty + '）：' +
                        '<input id="split-stack-qty-input" type="number" min="1" max="' + maxQty + '" value="1" style="width:52px;margin:0 4px;">' +
                        '<button type="button" style="padding:2px 8px;font-size:10px;cursor:pointer;" onclick="BookSystem.setSplitStackQtyAll()">全部</button></div>' +
                    '<div class="discard-dialog-btns">' +
                        '<button style="background:#3498db;color:white;" onclick="BookSystem.confirmSplitStack()">確定</button>' +
                        '<button style="background:#bdc3c7;" onclick="BookSystem.cancelSplitStack()">取消</button>' +
                    '</div>' +
                '</div>';
            overlay.style.display = 'flex';
            overlay.onclick = function(e) {
                if (e.target === overlay) BookSystem.cancelSplitStack();
            };
        },

        cancelSplitStack: function() {
            this.splitStackContext = null;
            const overlay = document.getElementById('split-stack-overlay');
            if (overlay) overlay.style.display = 'none';
        },

        setSplitStackQtyAll: function() {
            const ctx = this.splitStackContext;
            if (!ctx) return;
            const input = document.getElementById('split-stack-qty-input');
            if (input) input.value = String(ctx.maxQty);
        },

        confirmSplitStack: async function() {
            const ctx = this.splitStackContext;
            if (!ctx) return;

            const username = this.getUsername();
            if (!username) return;

            let qty = 1;
            const input = document.getElementById('split-stack-qty-input');
            if (input) {
                qty = parseInt(input.value, 10) || 1;
                qty = Math.max(1, Math.min(qty, ctx.maxQty));
            }

            this.cancelSplitStack();

            try {
                const res = await fetch(this.API_BASE + '/split-inventory-stack', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        username: username,
                        fromSlot: ctx.from,
                        toSlot: ctx.to,
                        quantity: qty,
                    }),
                });
                const result = await res.json();
                if (!result.success) {
                    alert(result.message || '分拆失敗');
                    return;
                }
                await this.reloadInventoryAndDraw();
            } catch (err) {
                console.error('分拆物品失敗', err);
                alert('連線失敗');
            }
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
                    // 關鍵：swap 後重新讀 DB 一次，確保飾物嘅 acc_level/accQuality 唔會因為
                    // 之前任何路徑（守衛任務 syncInventoryCache / 舊 data）污染咗 client state。
                    await this.reloadInventoryAndDraw();
                } else {
                    // 伺服器拒絕：本地 swap 還原
                    const revert = window.playerInventory[from];
                    window.playerInventory[from] = window.playerInventory[to];
                    window.playerInventory[to] = revert;
                    this.drawIcons();
                    alert(result.message || '交換失敗');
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

            const Acc = window.AccessoryStats;
            const isLootAcc = Acc && Acc.isAccessoryLootId(item.id);
            const qualityIdx = isLootAcc
                ? (item.accQuality != null ? Number(item.accQuality) : Acc.getQualityIndexById(item.id))
                : (dbData.quality != null ? Number(dbData.quality) : -1);
            const qualityColors = ['#ffffff', '#00ff00', '#0088ff', '#aa00ff', '#ff8800'];
            if (qualityIdx >= 0 && qualityIdx <= 4) {
                slot.style.background = '#6b6b6b';
                slot.style.boxShadow = `inset 0 0 0 2px ${qualityColors[qualityIdx]}, 0 0 6px ${qualityColors[qualityIdx]}`;
            }

            if (dbData.iconPath) {
                const img = document.createElement('img');
                img.className = 'icon-img';
                img.src = dbData.iconPath;
                img.width = 41;
                img.height = 40;
                img.style.width = '41px';
                img.style.height = '40px';
                img.style.objectFit = 'contain';
                img.style.imageRendering = 'auto';
                slot.appendChild(img);
                if (isInv && item.count > 1) {
                    const qty = document.createElement('div');
                    qty.className = 'item-qty';
                    qty.innerText = item.count;
                    slot.appendChild(qty);
                }
                return;
            }

            let iconID = (dbData.iconID !== undefined) ? dbData.iconID : parseInt(item.id);
            const hasScript = !!(window.ScriptIcon?.getScriptIconId?.(item.id));
            const scriptSprite = hasScript ? window.ScriptIcon.getScriptIconSpriteInfo(item.id) : null;
            const sprite = scriptSprite || (window.getItemSpriteInfo ? window.getItemSpriteInfo(iconID) : null);

            if (!sprite || !sprite.sheet) {
                if (hasScript) {
                    const cvsPending = document.createElement('canvas');
                    cvsPending.className = 'icon-img';
                    cvsPending.width = 41;
                    cvsPending.height = 40;
                    slot.appendChild(cvsPending);
                    let tries = 0;
                    const tryDraw = () => {
                        if (window.ScriptIcon?.drawScriptIconInBox?.(cvsPending.getContext('2d'), item.id, 0, 0, 41, 40)) {
                            return;
                        }
                        if (++tries < 40) setTimeout(tryDraw, 120);
                    };
                    tryDraw();
                }
            } else {
                const cvs = document.createElement('canvas');
                cvs.className = 'icon-img';
                cvs.width = 41; cvs.height = 40;
                const ctx = cvs.getContext('2d');
                ctx.imageSmoothingEnabled = false;

                const draw = function() {
                    ctx.clearRect(0, 0, 41, 40);
                    if (hasScript && window.ScriptIcon?.drawScriptIconInBox) {
                        window.ScriptIcon.drawScriptIconInBox(ctx, item.id, 0, 0, 41, 40);
                    } else {
                        ctx.drawImage(sprite.sheet, sprite.sx, sprite.sy, sprite.sw, sprite.sh, 0, 0, 41, 40);
                    }
                };

                if (sprite.sheet.complete || sprite.sheet instanceof HTMLCanvasElement) draw();
                else sprite.sheet.onload = draw;
                slot.appendChild(cvs);
            }

            if (isInv && item.count > 1) {
                const qty = document.createElement('div');
                qty.className = 'item-qty';
                qty.innerText = item.count;
                slot.appendChild(qty);
            }
        },

        getExpectedEqKeyForItem: function(dbData) {
            if (!dbData) return null;
            if (dbData.type === 'acc') return null;
            if (dbData.type === 'armor') {
                if (dbData.subType === 'feet') return 'feet';
                if (dbData.subType === 'head' || dbData.subType === 'mage_head') return 'head';
                return 'body';
            }
            const map = { weapon: 'weapon', head: 'head', body: 'body', feet: 'feet' };
            return map[dbData.type] || null;
        },

        canEquipToSlot: function(dbData, targetEqKey) {
            if (!dbData || !this.EQUIPPABLE_TYPES.includes(dbData.type)) return false;
            if (dbData.type === 'acc') return targetEqKey.startsWith('acc');
            const expected = this.getExpectedEqKeyForItem(dbData);
            return expected === targetEqKey;
        },

        resolveEquipTargetKey: function(dbData) {
            if (!dbData) return null;
            if (dbData.type === 'acc') {
                const eq = window.playerEquipment || {};
                if (!eq.acc1) return 'acc1';
                if (!eq.acc2) return 'acc2';
                if (!eq.acc3) return 'acc3';
                return 'acc4';
            }
            if (dbData.type === 'armor') {
                if (dbData.subType === 'feet') return 'feet';
                if (dbData.subType === 'head' || dbData.subType === 'mage_head') return 'head';
                return 'body';
            }
            const map = { weapon: 'weapon', head: 'head', body: 'body', feet: 'feet' };
            return map[dbData.type] || null;
        },

        getUsername: function() {
            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            return localData ? localData.username : null;
        },

        getCharId: function() {
            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            return localData ? (localData.char_id || localData.id) : null;
        },

        getSkillLevelByKey: function(skillKey) {
            const sk = (window.playerSkills || []).find(function(s) { return s.skillKey === skillKey; });
            return sk ? (sk.level || 1) : 0;
        },

        meetsSkillReq: function(dbData) {
            if (!dbData || !dbData.skillReq) return { ok: true };
            const req = dbData.skillReq;
            const have = this.getSkillLevelByKey(req.skillKey);
            if (have >= req.level) return { ok: true };
            const meta = window.WEAPON_CLASS_META;
            let name = req.skillKey;
            if (req.skillKey === 'life_stamina_mastery') name = '體力精通';
            else if (req.skillKey === 'life_armor_mastery') name = '防具精通';
            else if (meta) {
                for (const k in meta) {
                    if (meta[k].masteryKey === req.skillKey) { name = meta[k].masteryName; break; }
                }
            }
            return { ok: false, message: '需要' + name + ' LV' + req.level + '（目前 LV' + have + '）' };
        },

        formatItemStats: function(item, dbData) {
            const Acc = window.AccessoryStats;
            if (Acc && Acc.isAccessoryLootId(item.id) && item.stats) {
                const s = item.stats;
                const parts = [];
                if (s.vit) parts.push('體力 +' + s.vit);
                if (s.str) parts.push('力量 +' + s.str);
                if (s.tgh) parts.push('強度 +' + s.tgh);
                if (s.agi) parts.push('敏捷 +' + s.agi);
                if (s.mag) parts.push('魔法 +' + s.mag);
                if (s.hit) parts.push('命中 +' + s.hit + '%');
                if (s.crit) parts.push('暴擊 +' + s.crit + '%');
                if (s.ctr) parts.push('反擊 +' + s.ctr + '%');
                if (s.evade) parts.push('閃避 +' + s.evade + '%');
                if (s.critDmg) parts.push('暴傷 +' + s.critDmg + '%');
                if (s.hpRegen) parts.push('回合回血 +' + s.hpRegen);
                const lv = item.accLevel != null ? Number(item.accLevel)
                    : (s.accLevel != null ? Number(s.accLevel) : null);
                if (lv != null) parts.unshift('LV' + lv);
                return parts.join(' · ');
            }
            if (window.WeaponInstanceStats && window.WeaponInstanceStats.formatRolledStats) {
                return window.WeaponInstanceStats.formatRolledStats(item.stats, dbData);
            }
            const parts = [];
            const stats = item.stats || dbData.stats || {};
            const range = dbData.statsRange || {};
            if (stats.atk) parts.push('ATK ' + stats.atk);
            else if (range.atk) parts.push('ATK ' + range.atk[0] + '–' + range.atk[1]);
            if (stats.def) parts.push('DEF ' + stats.def);
            else if (range.def) parts.push('DEF ' + range.def[0] + '–' + range.def[1]);
            if (range.evade) parts.push('閃避 +' + range.evade[0] + '–' + range.evade[1] + '%');
            if (stats.matk) parts.push('MATK ' + stats.matk);
            if (range.hit) parts.push('命中 +' + range.hit[0] + '–' + range.hit[1] + '%');
            if (range.crit) parts.push('暴擊 +' + range.crit[0] + '–' + range.crit[1] + '%');
            if (range.ctr) parts.push('反擊 +' + range.ctr[0] + '–' + range.ctr[1] + '%');
            if (range.agi) parts.push('敏捷 +' + range.agi[0] + '–' + range.agi[1]);
            return parts.length ? parts.join(' · ') : '';
        },

        closeItemDetail: function() {
            this.detailContext = null;
            const panel = document.getElementById('item-detail-panel');
            if (panel) {
                panel.style.display = 'none';
                panel.innerHTML = '';
            }
        },

        showItemDetail: function(ctx) {
            const db = window.ITEM_DATABASE;
            if (!db) return;

            let item = null;
            if (ctx.source === 'inv') {
                item = window.playerInventory[ctx.index];
            } else if (ctx.source === 'eq') {
                item = window.playerEquipment[ctx.slotKey];
            }
            if (!item) return;

            const dbData = db[String(item.id)];
            if (!dbData) return;

            this.detailContext = { source: ctx.source, index: ctx.index, slotKey: ctx.slotKey, item: item, dbData: dbData };

            const panel = document.getElementById('item-detail-panel');
            if (!panel) return;

            const statsText = this.formatItemStats(item, dbData);
            const canUse = this.USABLE_TYPES.includes(dbData.type) || !!dbData.jumpTo;
            const canEquip = this.EQUIPPABLE_TYPES.includes(dbData.type);
            const isEquipped = ctx.source === 'eq';
            const Acc = window.AccessoryStats;
            let displayName = dbData.name || '未知物品';
            if (Acc && Acc.isAccessoryLootId(item.id)) {
                const lv = item.accLevel != null ? Number(item.accLevel)
                    : (item.stats && item.stats.accLevel != null ? Number(item.stats.accLevel) : null);
                // Debug log：幫助追蹤「搬動後變 LV1」問題
                if (window.__ACC_LV_DEBUG__) {
                    console.log('[acc-detail]', item.id, 'instanceId=', item.instanceId,
                        'item.accLevel=', item.accLevel,
                        'stats.accLevel=', item.stats && item.stats.accLevel,
                        'resolved lv=', lv);
                }
                if (lv != null) {
                    displayName = Acc.accessoryDisplayName(item.id, lv);
                }
            }

            let actionsHTML = '';
            if (canUse && !isEquipped) {
                actionsHTML += '<div class="item-detail-btn primary" onclick="BookSystem.useItemFromDetail()">使用</div>';
            }
            if (canEquip && !isEquipped) {
                actionsHTML += '<div class="item-detail-btn primary" onclick="BookSystem.equipFromDetail()">裝備</div>';
            }
            if (isEquipped) {
                actionsHTML += '<div class="item-detail-btn" onclick="BookSystem.unequipFromDetail()">卸下</div>';
            }

            panel.innerHTML =
                '<div class="item-detail-header">' +
                    '<div class="item-detail-icon" id="item-detail-icon-box"></div>' +
                    '<div><div class="item-detail-name">' + displayName + '</div>' +
                    (item.count > 1 ? '<div style="font-size:10px;color:#6b5344;">數量：' + item.count + '</div>' : '') +
                    '</div>' +
                '</div>' +
                '<div class="item-detail-desc">' + (dbData.description || '沒有說明。') + '</div>' +
                (statsText ? '<div class="item-detail-stats">' + statsText + '</div>' : '') +
                (item.creatorName && item.creatorName !== 'System'
                    ? '<div style="font-size:10px;color:#78281f;text-align:center;margin:4px 0;font-weight:bold;">🧬 製作者：' + item.creatorName + '</div>'
                    : '') +
                (actionsHTML ? '<div class="item-detail-actions">' + actionsHTML + '</div>' : '') +
                '<div class="item-detail-close" onclick="BookSystem.closeItemDetail()">[ 關閉 ]</div>';

            panel.style.display = 'block';
            const iconBox = document.getElementById('item-detail-icon-box');
            if (iconBox) this.drawSingleIcon(iconBox, item, false);
        },

        handleInvClick: function(index) {
            this.showItemDetail({ source: 'inv', index: index });
        },

        useItemFromDetail: async function() {
            const ctx = this.detailContext;
            if (!ctx || ctx.source !== 'inv') return;

            if (ctx.dbData?.type === 'pet_command') {
                await this.usePetCommandItemFromDetail();
                return;
            }

            if (ctx.dbData?.type === 'pet_skill_upgrade') {
                await this.usePetSkillUpgradeItemFromDetail();
                return;
            }

            if (Number.isFinite(Number(ctx.dbData?.petScaleDelta)) && Number(ctx.dbData.petScaleDelta) !== 0) {
                await this.usePetScaleItemFromDetail();
                return;
            }

            if (window.isBattling || window.isInTrade) return alert('目前無法使用');

            const username = this.getUsername();
            const charId = this.getCharId();
            if (!username || !charId) return;

            let result;
            try {
                const res = await fetch(this.API_BASE + '/use-item', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        username: username,
                        charId: charId,
                        instanceId: ctx.item.instanceId,
                        quantity: 1
                    })
                });
                result = await res.json();
            } catch (e) {
                console.error('使用物品失敗', e);
                return alert('連線失敗，無法使用物品');
            }

            if (!result.success) {
                return alert(result.message || '使用失敗');
            }

            if (result.jumpTo) {
                try {
                    if (typeof window.performJumpto !== 'function') {
                        throw new Error('地圖引擎未就緒');
                    }
                    const dest = await window.performJumpto(result.jumpTo);
                    this.closeItemDetail();
                    const overlay = document.getElementById('book-overlay');
                    if (overlay) {
                        overlay.classList.remove('active');
                        overlay.style.display = 'none';
                    }
                    const floorLabel = dest.mapId === 'map011'
                        ? '神秘的女巫迷宮 第 ' + dest.floor + ' 層'
                        : dest.mapId === 'map004'
                        ? '地下迷宮 第 ' + dest.floor + ' 層'
                        : dest.mapId;
                    alert('已傳送至 ' + floorLabel + '（' + dest.x + ', ' + dest.y + '）');
                } catch (e) {
                    console.error('傳送失敗', e);
                    alert('傳送失敗，請稍後再試');
                }
                return;
            }

            if (result.skillSlotMax != null) {
                if (window.player) window.player.skill_slot_max = result.skillSlotMax;
                if (this.currentPageData) this.currentPageData.skill_slot_max = result.skillSlotMax;
                alert('使用了 ' + ctx.dbData.name + '！技能位上限變為 ' + result.skillSlotMax);
                this.renderInventoryPage();
                return;
            }

            if (result.ele) {
                if (window.player) window.player.ele = result.ele;
                if (this.currentPageData) this.currentPageData.ele = result.ele;
                const elabel = { earth: '地', water: '水', fire: '火', wind: '風' };
                const major = Object.keys(result.ele || {}).find(function(k) { return Number(result.ele[k]) >= 10; });
                alert('使用了 ' + ctx.dbData.name + '！元素屬性已改為' + (elabel[major] || '') + '10');
                this.renderInventoryPage();
                return;
            }

            if (result.pet) {
                const petName = result.pet.pet_name || result.pet.name || '寵物';
                alert('使用了 ' + ctx.dbData.name + '！獲得了「' + petName + '」');
                this.renderInventoryPage();
                return;
            }

            if (result.hp != null) {
                if (window.player) {
                    window.player.hp = result.hp;
                    window.player.mp = result.mp;
                    window.player.max_hp = result.maxHp;
                    window.player.max_mp = result.maxMp;
                }
                alert('使用了 ' + ctx.dbData.name + '，HP ' + result.hp + '/' + result.maxHp);
            } else {
                alert('使用了 ' + ctx.dbData.name);
            }
            this.renderInventoryPage();
        },

        MORA_SHOP_CATALOG: [
            { itemId: 800, price: 5000, listPrice: 10000 },
            { itemId: 801, price: 3000 },
            { itemId: 802, price: 3000 },
            { itemId: 803, price: 3000 },
            { itemId: 804, price: 3000 },
            { itemId: 805, price: 10000 },
            { itemId: 806, price: 10000 },
            { itemId: 741, price: 10000, listPrice: 20000 },
            { itemId: 742, price: 10000, listPrice: 20000 },
            { itemId: 743, price: 10000, listPrice: 20000 },
            { itemId: 744, price: 10000, listPrice: 20000 },
        ],

        formatMoraShopPriceHtml: function(entry) {
            const price = Number(entry?.price) || 0;
            const listPrice = Number(entry?.listPrice) || 0;
            if (listPrice > price && price > 0) {
                return '<span style="text-decoration:line-through;color:#8d6e63;margin-right:4px;">'
                    + listPrice.toLocaleString() + 'G</span>'
                    + '<span style="color:#c0392b;font-weight:bold;">' + price.toLocaleString() + 'G</span>'
                    + '<span style="margin-left:4px;color:#c0392b;font-size:10px;font-weight:bold;">50% OFF</span>';
            }
            return price.toLocaleString() + 'G';
        },

        renderMoraShopPage: async function() {
            this.petAnimationManager.stop();
            const menu = document.getElementById('parchment-menu');
            const charId = this.getCharId();
            let gold = 0;
            if (charId) {
                try {
                    const goldRes = await fetch(this.API_BASE + '/get-ability/' + charId);
                    const goldData = await goldRes.json();
                    if (goldData.success && goldData.ability) {
                        gold = goldData.ability.gold ?? 0;
                    }
                } catch (e) { /* ignore */ }
            }
            this.moraShopGold = gold;

            let cells = '';
            const self = this;
            this.MORA_SHOP_CATALOG.forEach(function(entry, idx) {
                const info = typeof window.getItemInfo === 'function'
                    ? window.getItemInfo(String(entry.itemId))
                    : (window.ITEM_DATABASE && window.ITEM_DATABASE[String(entry.itemId)]);
                const name = info?.name || ('物品' + entry.itemId);
                cells +=
                    '<div class="mora-shop-cell" data-mora-idx="' + idx + '" onclick="BookSystem.showMoraShopItemDetail(' + idx + ')">' +
                        '<div class="mora-shop-icon" id="mora-shop-icon-' + idx + '"></div>' +
                        '<div class="mora-shop-name">' + name + '</div>' +
                        '<div class="mora-shop-price">' + self.formatMoraShopPriceHtml(entry) + '</div>' +
                    '</div>';
            });

            menu.innerHTML =
                '<div class="menu-title">💎 ' + _tx('摩拉商城') + '</div>' +
                '<div style="text-align:right; font-weight:bold; color:#b15b00; font-size:12px; margin:2px 4px 6px; font-family:Georgia;">' +
                    '💰 GOLD: <span id="mora-shop-gold">' + gold.toLocaleString() + '</span>' +
                '</div>' +
                '<div class="mora-shop-grid">' + cells + '</div>' +
                '<div id="mora-shop-detail" class="item-detail-panel" style="display:none;"></div>' +
                '<div class="menu-item" style="margin-top:8px; background:linear-gradient(to bottom, #bdab8c, #8d6e63); color:white;" onclick="BookSystem.renderMainMenu()">⬅️ 返回主選單</div>';

            this.drawMoraShopIcons();
        },

        drawMoraShopIcons: function() {
            const self = this;
            this.MORA_SHOP_CATALOG.forEach(function(entry, idx) {
                const box = document.getElementById('mora-shop-icon-' + idx);
                if (!box) return;
                box.innerHTML = '';
                self.drawSingleIcon(box, { id: entry.itemId, count: 1 }, false);
            });
        },

        getMoraShopEntryInfo: function(catalogIndex) {
            const entry = this.MORA_SHOP_CATALOG[catalogIndex];
            if (!entry) return null;
            const info = typeof window.getItemInfo === 'function'
                ? window.getItemInfo(String(entry.itemId))
                : (window.ITEM_DATABASE && window.ITEM_DATABASE[String(entry.itemId)]);
            return {
                entry: entry,
                name: info?.name || ('物品' + entry.itemId),
                description: info?.description || '沒有說明。',
            };
        },

        closeMoraShopDetail: function() {
            this.moraShopBuyIndex = null;
            const panel = document.getElementById('mora-shop-detail');
            if (panel) {
                panel.style.display = 'none';
                panel.innerHTML = '';
            }
        },

        /** 第 1 次：顯示物品介紹，詢問是否購買 */
        showMoraShopItemDetail: function(catalogIndex) {
            const data = this.getMoraShopEntryInfo(catalogIndex);
            if (!data) return;
            if (window.isBattling || window.isInTrade) {
                this.showMoraShopMessage('目前無法購買');
                return;
            }
            this.moraShopBuyIndex = catalogIndex;
            const panel = document.getElementById('mora-shop-detail');
            if (!panel) return;
            const priceHtml = this.formatMoraShopPriceHtml(data.entry);
            panel.style.display = 'block';
            panel.innerHTML =
                '<div class="item-detail-header">' +
                    '<div class="item-detail-icon" id="mora-detail-icon"></div>' +
                    '<div>' +
                        '<div class="item-detail-name">' + data.name + '</div>' +
                        '<div style="font-size:11px;color:#b15b00;font-weight:bold;">售價 ' + priceHtml + '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="item-detail-desc">' + data.description + '</div>' +
                '<div class="item-detail-stats">是否要以 ' + data.entry.price.toLocaleString() + 'G 購買此物品？</div>' +
                '<div class="item-detail-actions">' +
                    '<div class="item-detail-btn primary" onclick="BookSystem.confirmMoraShopBuy(' + catalogIndex + ')">購買</div>' +
                    '<div class="item-detail-btn" onclick="BookSystem.closeMoraShopDetail()">返回</div>' +
                '</div>';
            const iconBox = document.getElementById('mora-detail-icon');
            if (iconBox) this.drawSingleIcon(iconBox, { id: data.entry.itemId, count: 1 }, false);
            panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        },

        /** 第 2 次：再次確認購買 */
        confirmMoraShopBuy: function(catalogIndex) {
            const data = this.getMoraShopEntryInfo(catalogIndex);
            if (!data) return;
            const panel = document.getElementById('mora-shop-detail');
            if (!panel) return;
            const priceHtml = this.formatMoraShopPriceHtml(data.entry);
            panel.style.display = 'block';
            panel.innerHTML =
                '<div class="item-detail-header">' +
                    '<div class="item-detail-icon" id="mora-detail-icon"></div>' +
                    '<div>' +
                        '<div class="item-detail-name">' + data.name + '</div>' +
                        '<div style="font-size:11px;color:#b15b00;font-weight:bold;">售價 ' + priceHtml + '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="item-detail-desc">請再次確認：將花費 <b style="color:#b15b00;">' + data.entry.price.toLocaleString() + 'G</b> 購買「' + data.name + '」。</div>' +
                '<div class="item-detail-actions">' +
                    '<div class="item-detail-btn primary" onclick="BookSystem.executeMoraShopBuy(' + catalogIndex + ')">確定購買</div>' +
                    '<div class="item-detail-btn" onclick="BookSystem.showMoraShopItemDetail(' + catalogIndex + ')">返回</div>' +
                '</div>';
            const iconBox = document.getElementById('mora-detail-icon');
            if (iconBox) this.drawSingleIcon(iconBox, { id: data.entry.itemId, count: 1 }, false);
        },

        showMoraShopMessage: function(message, isError) {
            const panel = document.getElementById('mora-shop-detail');
            if (!panel) return;
            panel.style.display = 'block';
            panel.innerHTML =
                '<div class="item-detail-desc" style="color:' + (isError ? '#c0392b' : '#1e8449') + ';font-weight:bold;">' + message + '</div>' +
                '<div class="item-detail-close" onclick="BookSystem.closeMoraShopDetail()">[ 關閉 ]</div>';
        },

        executeMoraShopBuy: async function(catalogIndex) {
            const data = this.getMoraShopEntryInfo(catalogIndex);
            if (!data) return;
            if (window.isBattling || window.isInTrade) {
                this.showMoraShopMessage('目前無法購買', true);
                return;
            }

            const username = this.getUsername();
            const charId = this.getCharId();
            if (!username || !charId) {
                this.showMoraShopMessage('無法獲取角色資訊', true);
                return;
            }

            const panel = document.getElementById('mora-shop-detail');
            if (panel) {
                panel.style.display = 'block';
                panel.innerHTML = '<div class="item-detail-desc">購買中…</div>';
            }

            try {
                const res = await fetch(this.API_BASE + '/shop-buy', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        charId: charId,
                        username: username,
                        itemId: data.entry.itemId,
                        price: data.entry.price,
                        quantity: 1,
                    }),
                });
                const result = await res.json();
                if (!result.success) {
                    this.showMoraShopMessage(result.message || '購買失敗', true);
                    return;
                }
                this.moraShopGold = result.gold ?? this.moraShopGold;
                const goldEl = document.getElementById('mora-shop-gold');
                if (goldEl) goldEl.textContent = Number(this.moraShopGold).toLocaleString();
                this.showMoraShopMessage('已購買「' + data.name + '」');
            } catch (e) {
                console.error('摩拉商城購買失敗', e);
                this.showMoraShopMessage('連線失敗，無法購買', true);
            }
        },

        usePetScaleItemFromDetail: async function() {
            const ctx = this.detailContext;
            const delta = Number(ctx?.dbData?.petScaleDelta);
            if (!ctx || ctx.source !== 'inv' || !Number.isFinite(delta) || delta === 0) return;
            if (window.isBattling || window.isInTrade) return alert('目前無法使用');
            const charId = this.getCharId();
            if (!charId) return;
            this.closeItemDetail();
            const pets = await this.fetchPets(charId);
            if (!pets.length) {
                alert('你還沒有寵物');
                return;
            }
            this._petScaleItemCtx = {
                delta,
                itemName: ctx.dbData.name,
                instanceId: ctx.item.instanceId,
            };
            this.renderPetScaleItemPickPet(pets);
        },

        renderPetScaleItemPickPet: function(pets) {
            this.petAnimationManager.stop();
            const menu = document.getElementById('parchment-menu');
            const ctx = this._petScaleItemCtx;
            if (!ctx) return this.renderInventoryPage();
            const self = this;
            const rows = pets.map(p => {
                const size = self.getPetSizeLabel(p);
                const sign = ctx.delta > 0 ? '+' : '';
                return `<div class="pet-card" onclick="BookSystem.confirmPetScaleItemUse(${p.pet_id})">
                    <div class="pet-image"><canvas class="pet-canvas" data-monster-id="${p.monster_id}" width="40" height="40"></canvas></div>
                    <div>
                        <div style="font-weight:bold;">${p.pet_name || p.name || '寵物'}</div>
                        <div style="font-size:10px;">Lv.${p.level || 1} · ${size.label} x${size.scale.toFixed(2)}</div>
                        <div style="font-size:10px;color:#6b5344;">使用後 ${sign}${ctx.delta}</div>
                    </div>
                </div>`;
            }).join('');
            menu.innerHTML =
                '<div class="menu-title">🐾 選擇寵物</div>' +
                `<div style="font-size:11px;text-align:center;margin-bottom:8px;color:#4a3728;">使用「${ctx.itemName}」</div>` +
                rows +
                '<div class="menu-item" style="margin-top:10px;" onclick="BookSystem.renderInventoryPage()">⬅️ 取消</div>';
            document.querySelectorAll('.pet-canvas').forEach(canvas => {
                this.petAnimationManager.add(canvas, canvas.dataset.monsterId, 0.55, 'run');
            });
            this.petAnimationManager.start();
        },

        confirmPetScaleItemUse: async function(petId) {
            const ctx = this._petScaleItemCtx;
            const username = this.getUsername();
            const charId = this.getCharId();
            if (!ctx || !username || !charId) return;
            if (window.isBattling || window.isInTrade) return alert('目前無法使用');
            try {
                const res = await fetch(this.API_BASE + '/use-pet-scale-item', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        username,
                        charId,
                        instanceId: ctx.instanceId,
                        petId,
                    }),
                });
                const data = await res.json();
                if (!data.success) {
                    alert(data.message || '使用失敗');
                    return;
                }
                this._petScaleItemCtx = null;
                alert(
                    '使用成功！「' + (data.petName || '寵物') + '」體型 '
                    + Number(data.oldScale).toFixed(2) + ' → ' + Number(data.scale).toFixed(2)
                );
                await this.renderInventoryPage();
            } catch (e) {
                console.error('use-pet-scale-item failed', e);
                alert('連線失敗，無法使用物品');
            }
        },

        usePetCommandItemFromDetail: async function() {
            const ctx = this.detailContext;
            if (!ctx || ctx.source !== 'inv' || !ctx.dbData?.petCommandPatch) return;
            const charId = this.getCharId();
            if (!charId) return;
            this.closeItemDetail();
            const pets = await this.fetchPets(charId);
            if (!pets.length) {
                alert('你還沒有寵物');
                return;
            }
            this._petCmdItemCtx = {
                patch: ctx.dbData.petCommandPatch,
                itemName: ctx.dbData.name,
                instanceId: ctx.item.instanceId,
                fromLabel: ctx.dbData.petCommandPatch.from,
            };
            this.renderPetCommandItemPickPet(pets);
        },

        renderPetCommandItemPickPet: function(pets) {
            this.petAnimationManager.stop();
            const menu = document.getElementById('parchment-menu');
            const ctx = this._petCmdItemCtx;
            if (!ctx) return this.renderInventoryPage();
            const rows = pets.map(p => {
                const name = (p.pet_name || p.name || '寵物').replace(/'/g, "\\'");
                return `<div class="pet-card" onclick="BookSystem.renderPetCommandItemPickSlot(${p.pet_id})">
                    <div class="pet-image"><canvas class="pet-canvas" data-monster-id="${p.monster_id}" width="40" height="40"></canvas></div>
                    <div><div style="font-weight:bold;">${p.pet_name || p.name || '寵物'}</div><div style="font-size:10px;">Lv.${p.level || 1}</div></div>
                </div>`;
            }).join('');
            menu.innerHTML =
                '<div class="menu-title">🐾 選擇寵物</div>' +
                `<div style="font-size:11px;text-align:center;margin-bottom:8px;color:#4a3728;">使用「${ctx.itemName}」</div>` +
                rows +
                '<div class="menu-item" style="margin-top:10px;" onclick="BookSystem.renderInventoryPage()">⬅️ 取消</div>';
            document.querySelectorAll('.pet-canvas').forEach(canvas => {
                this.petAnimationManager.add(canvas, canvas.dataset.monsterId, 0.55, 'run');
            });
            this.petAnimationManager.start();
        },

        renderPetCommandItemPickSlot: async function(petId) {
            const ctx = this._petCmdItemCtx;
            const charId = this.getCharId();
            if (!ctx || !charId) return;
            const pets = await this.fetchPets(charId);
            const pet = pets.find(p => Number(p.pet_id) === Number(petId));
            if (!pet) {
                alert('找不到寵物');
                return;
            }
            const cmds = Array.isArray(pet.ai_commands) ? pet.ai_commands.slice(0, 20) : [];
            while (cmds.length < 20) cmds.push('standby');
            const from = ctx.patch.from;
            const matchPatch = window.PetCommandPatch?.matchesPetCommandPatch
                || ((cmd, p) => cmd === p.from);
            const fromLabel = window.PetCommandPatch?.petCommandPatchFromLabel?.(ctx.patch)
                || from;
            const hasAny = cmds.some(c => matchPatch(c, ctx.patch));
            if (!hasAny) {
                alert(`「${pet.pet_name || pet.name}」沒有可轉換的「${fromLabel}」指令格`);
                return;
            }
            this.petAnimationManager.stop();
            const menu = document.getElementById('parchment-menu');
            const cards = cmds.map((cmd, idx) => {
                const meta = this.getCommandCardMeta(cmd);
                const canPick = matchPatch(cmd, ctx.patch);
                const cls = 'command-card ' + meta.cls + (canPick ? ' selectable' : ' disabled');
                const onclick = canPick ? ` onclick="BookSystem.confirmPetCommandItemSlot(${petId}, ${idx})"` : '';
                return `<div class="${cls}"${onclick}>` +
                    `<div class="command-slot">#${idx + 1}</div>` +
                    `<div class="command-name">${meta.name}</div>` +
                    `<div class="command-sub">${meta.sub}</div>` +
                    (canPick ? '<div class="command-force-tag">可轉換</div>' : '') +
                '</div>';
            }).join('');
            this._petCmdPickList = pets;
            menu.innerHTML =
                '<div class="menu-title">🧠 選擇指令格</div>' +
                `<div style="font-size:12px;font-weight:bold;color:#2b1a0a;text-align:center;">${pet.pet_name || pet.name} · 點選一格「${fromLabel}」</div>` +
                '<div class="command-grid">' + cards + '</div>' +
                '<div class="menu-item" style="margin-top:10px;" onclick="BookSystem.renderPetCommandItemPickPet(BookSystem._petCmdPickList)">⬅️ 返回選寵物</div>';
        },

        confirmPetCommandItemSlot: async function(petId, slotIndex) {
            const ctx = this._petCmdItemCtx;
            const username = this.getUsername();
            const charId = this.getCharId();
            if (!ctx || !username || !charId) return;
            try {
                const res = await fetch(this.API_BASE + '/use-pet-command-item', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        username,
                        charId,
                        instanceId: ctx.instanceId,
                        petId,
                        slotIndex,
                    }),
                });
                const data = await res.json();
                if (!data.success) {
                    alert(data.message || '使用失敗');
                    return;
                }
                alert(`成功！第 ${slotIndex + 1} 格已更新指令`);
                this._petCmdItemCtx = null;
                this._petCmdPickList = null;
                await this.renderInventoryPage();
            } catch (e) {
                console.error('use-pet-command-item failed', e);
                alert('連線失敗');
            }
        },

        usePetSkillUpgradeItemFromDetail: async function() {
            const ctx = this.detailContext;
            if (!ctx || ctx.source !== 'inv' || ctx.dbData?.type !== 'pet_skill_upgrade') return;
            const tier = Number(ctx.dbData.petSkillUpgradeTier);
            if (!tier) return;
            const charId = this.getCharId();
            if (!charId) return;
            this.closeItemDetail();
            const pets = await this.fetchPets(charId);
            if (!pets.length) {
                alert('你還沒有寵物');
                return;
            }
            this._petSkillUpgradeCtx = {
                tier,
                itemName: ctx.dbData.name,
                instanceId: ctx.item.instanceId,
            };
            this.renderPetSkillUpgradePickPet(pets);
        },

        renderPetSkillUpgradePickPet: function(pets) {
            this.petAnimationManager.stop();
            const menu = document.getElementById('parchment-menu');
            const ctx = this._petSkillUpgradeCtx;
            if (!ctx) return this.renderInventoryPage();
            const rows = pets.map(p =>
                `<div class="pet-card" onclick="BookSystem.renderPetSkillUpgradePickSlot(${p.pet_id})">
                    <div class="pet-image"><canvas class="pet-canvas" data-monster-id="${p.monster_id}" width="40" height="40"></canvas></div>
                    <div><div style="font-weight:bold;">${p.pet_name || p.name || '寵物'}</div><div style="font-size:10px;">Lv.${p.level || 1}</div></div>
                </div>`
            ).join('');
            menu.innerHTML =
                '<div class="menu-title">🐾 選擇寵物</div>' +
                `<div style="font-size:11px;text-align:center;margin-bottom:8px;color:#4a3728;">使用「${ctx.itemName}」</div>` +
                rows +
                '<div class="menu-item" style="margin-top:10px;" onclick="BookSystem.renderInventoryPage()">⬅️ 取消</div>';
            document.querySelectorAll('.pet-canvas').forEach(canvas => {
                this.petAnimationManager.add(canvas, canvas.dataset.monsterId, 0.55, 'run');
            });
            this.petAnimationManager.start();
        },

        renderPetSkillUpgradePickSlot: async function(petId) {
            const ctx = this._petSkillUpgradeCtx;
            const charId = this.getCharId();
            if (!ctx || !charId) return;
            const pets = await this.fetchPets(charId);
            const pet = pets.find(p => Number(p.pet_id) === Number(petId));
            if (!pet) {
                alert('找不到寵物');
                return;
            }
            const tier = ctx.tier;
            const cmds = Array.isArray(pet.ai_commands) ? pet.ai_commands.slice(0, 20) : [];
            while (cmds.length < 20) cmds.push('standby');
            const canUpgrade = (cmd) => {
                const m = String(cmd || '').match(/^skill_(.+)_lv(\d+)$/);
                return m && (parseInt(m[2], 10) || 0) === tier && tier < 10;
            };
            const hasAny = cmds.some(canUpgrade);
            if (!hasAny) {
                alert(`「${pet.pet_name || pet.name}」沒有可升級的 Lv${tier} 技能格`);
                return;
            }
            this.petAnimationManager.stop();
            const menu = document.getElementById('parchment-menu');
            const cards = cmds.map((cmd, idx) => {
                const meta = this.getCommandCardMeta(cmd);
                const pick = canUpgrade(cmd);
                const nextMeta = pick ? this.getCommandCardMeta(cmd.replace(/_lv\d+$/, `_lv${tier + 1}`)) : null;
                const cls = 'command-card ' + meta.cls + (pick ? ' selectable' : ' disabled');
                const onclick = pick ? ` onclick="BookSystem.confirmPetSkillUpgradeSlot(${petId}, ${idx})"` : '';
                return `<div class="${cls}"${onclick}>` +
                    `<div class="command-slot">#${idx + 1}</div>` +
                    `<div class="command-name">${meta.name}</div>` +
                    `<div class="command-sub">${pick && nextMeta ? `→ ${nextMeta.name}` : meta.sub}</div>` +
                    (pick ? '<div class="command-force-tag">可升級</div>' : '') +
                '</div>';
            }).join('');
            this._petSkillUpgradePickList = pets;
            menu.innerHTML =
                '<div class="menu-title">🧠 選擇指令格</div>' +
                `<div style="font-size:12px;font-weight:bold;color:#2b1a0a;text-align:center;">${pet.pet_name || pet.name} · 點選 Lv${tier} 技能格</div>` +
                '<div class="command-grid">' + cards + '</div>' +
                '<div class="menu-item" style="margin-top:10px;" onclick="BookSystem.renderPetSkillUpgradePickPet(BookSystem._petSkillUpgradePickList)">⬅️ 返回選寵物</div>';
        },

        confirmPetSkillUpgradeSlot: async function(petId, slotIndex) {
            const ctx = this._petSkillUpgradeCtx;
            const username = this.getUsername();
            const charId = this.getCharId();
            if (!ctx || !username || !charId) return;
            try {
                const res = await fetch(this.API_BASE + '/use-pet-skill-upgrade-item', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        username,
                        charId,
                        instanceId: ctx.instanceId,
                        petId,
                        slotIndex,
                    }),
                });
                const data = await res.json();
                if (!data.success) {
                    alert(data.message || '使用失敗');
                    return;
                }
                alert(`成功！第 ${slotIndex + 1} 格技能已升級`);
                this._petSkillUpgradeCtx = null;
                this._petSkillUpgradePickList = null;
                await this.renderInventoryPage();
            } catch (e) {
                console.error('use-pet-skill-upgrade-item failed', e);
                alert('連線失敗');
            }
        },

        equipFromDetail: async function() {
            const ctx = this.detailContext;
            if (!ctx || ctx.source !== 'inv') return;

            const targetEqKey = this.resolveEquipTargetKey(ctx.dbData);
            if (!targetEqKey) {
                alert('此物品無法裝備');
                return;
            }
            await this.equipWithSwap({ targetEqKey: targetEqKey, invIndex: ctx.index });
            this.closeItemDetail();
        },

        unequipFromDetail: async function() {
            const ctx = this.detailContext;
            if (!ctx || ctx.source !== 'eq') return;
            await this.unequip(ctx.slotKey);
            this.closeItemDetail();
        },

        equipWithSwap: async function(opts) {
            const username = this.getUsername();
            if (!username) return;

            let draggedItem, swapInstanceId = null;
            const targetEqKey = opts.targetEqKey;
            const targetSqlSlot = this.HTML_TO_SQL_MAP[targetEqKey];
            if (targetSqlSlot == null) return;

            if (opts.invIndex != null) {
                draggedItem = window.playerInventory[opts.invIndex];
                if (!draggedItem) return;
                const dbData = window.ITEM_DATABASE && window.ITEM_DATABASE[String(draggedItem.id)];
                if (!this.canEquipToSlot(dbData, targetEqKey)) {
                    alert('此物品不能裝備在這個位置');
                    return;
                }
                const skillCheck = this.meetsSkillReq(dbData);
                if (!skillCheck.ok) {
                    alert(skillCheck.message);
                    return;
                }
                const existing = window.playerEquipment[targetEqKey];
                if (existing) swapInstanceId = existing.instanceId;
            } else if (opts.sourceEqKey) {
                draggedItem = window.playerEquipment[opts.sourceEqKey];
                if (!draggedItem) return;
                const dbData = window.ITEM_DATABASE && window.ITEM_DATABASE[String(draggedItem.id)];
                if (!this.canEquipToSlot(dbData, targetEqKey)) {
                    alert('此物品不能裝備在這個位置');
                    return;
                }
                const skillCheck = this.meetsSkillReq(dbData);
                if (!skillCheck.ok) {
                    alert(skillCheck.message);
                    return;
                }
                const existing = window.playerEquipment[targetEqKey];
                if (existing) swapInstanceId = existing.instanceId;
            } else {
                return;
            }

            try {
                const body = {
                    username: username,
                    instance_id: draggedItem.instanceId,
                    target_slot: targetSqlSlot
                };
                if (swapInstanceId) body.swap_instance_id = swapInstanceId;

                const res = await fetch(this.API_BASE + '/equip-item', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                });
                const result = await res.json();
                if (result.success) {
                    this.syncPlayerStatsFromEquipResult(result);
                    await this.renderInventoryPage();
                    if (window.TutorialSystem?.isActive?.()) {
                        const eq = window.playerEquipment || {};
                        if (Number(eq.weapon?.id) === 27 && Number(eq.body?.id) === 28
                            && Number(eq.head?.id) === 29 && Number(eq.feet?.id) === 30) {
                            window.TutorialSystem.onEvent('gear_equipped');
                        }
                    }
                } else {
                    alert(result.message || '裝備失敗');
                }
            } catch (e) {
                console.error('裝備失敗', e);
                alert('連線失敗，無法裝備');
            }
        },

        moveEqToInv: async function(sourceEqKey, invIndex) {
            const username = this.getUsername();
            if (!username) return;

            const eqItem = window.playerEquipment[sourceEqKey];
            if (!eqItem) return;

            const invItem = window.playerInventory[invIndex];
            const body = {
                username: username,
                instance_id: eqItem.instanceId,
                target_slot: invIndex
            };
            if (invItem) body.swap_instance_id = invItem.instanceId;

            try {
                const res = await fetch(this.API_BASE + '/equip-item', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                });
                const result = await res.json();
                if (result.success) {
                    this.syncPlayerStatsFromEquipResult(result);
                    await this.renderInventoryPage();
                } else {
                    alert(result.message || '移動失敗');
                }
            } catch (e) {
                console.error('移動裝備失敗', e);
            }
        },

        showDiscardConfirm: function(item, dbData) {
            const name = (dbData && dbData.name) || ('物品' + item.id);
            const stackable = dbData && dbData.stackable !== false && item.count > 1;
            this.discardContext = { item: item, dbData: dbData };

            let overlay = document.getElementById('discard-confirm-overlay');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'discard-confirm-overlay';
                document.body.appendChild(overlay);
            }

            overlay.className = 'discard-overlay';
            overlay.innerHTML =
                '<div class="discard-dialog">' +
                    '<div style="font-weight:bold;margin-bottom:6px;">確定要棄掉</div>' +
                    '<div style="color:#1a5276;font-weight:bold;">' + name + '</div>' +
                    (stackable
                        ? '<div style="margin-top:8px;font-size:11px;">棄掉數量：<input id="discard-qty-input" type="number" min="1" max="' + item.count + '" value="1"></div>'
                        : '') +
                    '<div class="discard-dialog-btns">' +
                        '<button style="background:#e74c3c;color:white;" onclick="BookSystem.confirmDiscard()">確定棄掉</button>' +
                        '<button style="background:#bdc3c7;" onclick="BookSystem.cancelDiscard()">取消</button>' +
                    '</div>' +
                '</div>';
            overlay.style.display = 'flex';
            overlay.onclick = function(e) {
                if (e.target === overlay) BookSystem.cancelDiscard();
            };
        },

        cancelDiscard: function() {
            this.discardContext = null;
            const overlay = document.getElementById('discard-confirm-overlay');
            if (overlay) overlay.style.display = 'none';
        },

        confirmDiscard: async function() {
            const ctx = this.discardContext;
            if (!ctx) return;

            const username = this.getUsername();
            if (!username) return;

            let qty = 1;
            const input = document.getElementById('discard-qty-input');
            if (input) {
                qty = parseInt(input.value, 10) || 1;
                qty = Math.max(1, Math.min(qty, ctx.item.count));
            }

            this.cancelDiscard();

            try {
                const res = await fetch(this.API_BASE + '/discard-item', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        username: username,
                        instanceId: ctx.item.instanceId,
                        quantity: qty
                    })
                });
                const result = await res.json();
                if (result.success) {
                    await this.renderInventoryPage();
                } else {
                    alert(result.message || '棄掉失敗');
                }
            } catch (e) {
                console.error('棄掉物品失敗', e);
                alert('連線失敗，無法棄掉物品');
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

            const username = this.getUsername();
            if (!username) return;

            try {
                const res = await fetch(this.API_BASE + '/equip-item', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        username: username,
                        instance_id: eqItem.instanceId,
                        target_slot: emptyIndex
                    })
                });
                const result = await res.json();
                if (result.success) {
                    this.syncPlayerStatsFromEquipResult(result);
                    await this.renderInventoryPage();
                } else {
                    alert(result.message || '脫裝備失敗');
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
                const [abilityRes, skillRes] = await Promise.all([
                    fetch(this.API_BASE + '/get-ability/' + charId),
                    fetch(this.API_BASE + '/get-skills/' + charId),
                ]);
                const data = await abilityRes.json();
                try {
                    const skillData = await skillRes.json();
                    if (skillData.success) window.playerSkills = skillData.skills || [];
                } catch (e) { /* ignore */ }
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
            const avatarStyle = this.getCharacterIconStyle(p.skin_id);
            const hpPer = Math.min(100, (p.hp / combat.maxHp) * 100);
            const mpPer = Math.min(100, (p.mp / combat.maxMp) * 100);
            const expProg = this.calcExpProgress(p.level, p.exp, false);
            const expPer = expProg.percent;

            let contentHTML = "";
            if (tab === 'basic') {
                const attrMap = { vit: "體力", str: "力量", tgh: "強度", agi: "速度", mag: "魔法" };
                contentHTML += '<div id="book-bp-add-panel">';
                for (let key in attrMap) {
                    contentHTML += '<div class="stat-row">' +
                        '<span>' + attrMap[key] + '</span>' +
                        '<span class="stat-val">' + (p.bp[key] || 0) + '</span>' +
                        (p.bp_points > 0 ? '<button class="add-btn" onclick="BookSystem.addPoint(\'' + key + '\')">+</button>' : '<span></span>') +
                    '</div>';
                }
                contentHTML += '</div>';
            } else {
                const wb = combat.weaponBonus || {};
                const atkHint = wb.atk ? ' <span style="font-size:9px;color:#b15b00">(+' + wb.atk + ' 裝備)</span>' : '';
                const agiHint = wb.agi ? ' <span style="font-size:9px;color:#b15b00">(+' + wb.agi + ' 裝備)</span>' : '';
                contentHTML = 
                    '<div class="stat-row"><span>攻擊 ATK</span><span class="stat-val">' + combat.atk + atkHint + '</span></div>' +
                    '<div class="stat-row"><span>防禦 DEF</span><span class="stat-val">' + combat.def + '</span></div>' +
                    '<div class="stat-row"><span>敏捷 AGI</span><span class="stat-val">' + combat.agi + agiHint + '</span></div>' +
                    '<div class="menu-item" style="margin-top:8px; padding:6px; font-size:12px; background:linear-gradient(to bottom, #8e44ad, #6c3483); color:white;" onclick="BookSystem.renderCharacterDetailPage()">📊 查看詳細</div>' +
                    '<div class="stat-row"><span style="font-size:9px;color:#6b5344">其餘命中/閃避/暴擊/反擊已移到詳細頁</span></div>';
            }
            
            const isPetActive = window.player && window.player.active_pet;
            let currentPos = p.battle_pos || 1;
            if (isPetActive && currentPos === 2) {
                currentPos = 1; 
            }

            const isAdventurer = p.is_adventurer === 1 || p.is_adventurer === true;
            const showAdvTitle = p.show_adv_title !== 0 && p.show_adv_title !== false;
            const reputation = p.reputation ?? 0;
            const rankLabel = isAdventurer ? this.computeAdvRankLabel(reputation) : '（未註冊）';
            let advTitleHTML = '';
            if (isAdventurer) {
                advTitleHTML =
                    '<div class="stat-section">冒險者稱號</div>' +
                    '<div class="stat-row"><span>等級</span><span class="stat-val">' + rankLabel + '</span></div>' +
                    '<div class="stat-row"><span>聲望</span><span class="stat-val">' + reputation + '</span></div>' +
                    '<div class="menu-item" style="margin-top:4px; padding:6px; font-size:12px; background:linear-gradient(to bottom, #c9a227, #8b6914); color:white;" onclick="BookSystem.toggleShowAdvTitle(' + (!showAdvTitle) + ')">' +
                        (showAdvTitle ? '👁️ 隱藏稱號' : '👁️‍🗨️ 顯示稱號') +
                    '</div>';
            } else {
                advTitleHTML =
                    '<div class="stat-section">冒險者稱號</div>' +
                    '<div style="font-size:11px;color:#6b5344;padding:4px 8px;">尚未註冊冒險者。請到冒險者旅館註冊。</div>';
            }

            menu.innerHTML = 
                '<div class="menu-title">👤 人物狀態</div>' +
                '<div class="tab-box">' +
                    '<button class="tab-btn ' + (tab === 'basic' ? 'active' : '') + '" onclick="BookSystem.renderStatusPage(\'basic\')">基礎 BP</button>' +
                    '<button class="tab-btn ' + (tab === 'combat' ? 'active' : '') + '" onclick="BookSystem.renderStatusPage(\'combat\')">戰鬥能力</button>' +
                '</div>' +
                '<div class="profile-box">' +
                    '<div class="avatar-box" style="' + avatarStyle + '"></div>' +
                    '<div class="info-box">' +
                        '<div style="font-size:13px; font-weight:bold; color:#2b1a0a;">' + p.char_name + ' <span style="color:#d35400; font-size:10px; font-weight:bold;">Lv.' + p.level + '</span></div>' +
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
                '<div style="font-size:10px; font-weight:bold; display:flex; justify-content:space-between; margin-top:2px; color:#5c4731;">' +
                    '<span>EXP</span><span>' + expProg.current + ' / ' + expProg.span + '（還差 ' + expProg.remaining + '）</span>' +
                '</div>' +
                '<div class="exp-bar"><div class="exp-fill" style="width:' + expPer + '%"></div></div>' +
                '<div class="stat-section">' + (tab === 'basic' ? '屬性配點 (可配BP: ' + p.bp_points + ')' : '詳細戰鬥數據') + '</div>' +
                (tab === 'basic' && Number(p.rebirth_bp) > 0
                    ? '<div style="font-size:10px;color:#6a1b9a;margin:-2px 0 6px;">轉生BP累計: ' + Number(p.rebirth_bp) + '（基礎可配 40+' + Number(p.rebirth_bp) + '）</div>'
                    : '') +
                contentHTML +
                advTitleHTML +
                this.buildElementGridHTML(ele) +
                '<div class="stat-section" style="margin-top: 10px;">戰鬥位置設定</div>' +
                `<div style="font-size: 10px; color: #5c4731; text-align: center; margin: 4px 0; font-weight:bold;">${isPetActive ? '寵物出戰中，自動佔據 2 號前排位' : '選擇站位 (1→4 排列)'}</div>` +
                this.getBattlePositionButtonsHTML(currentPos) +
                '<div class="menu-item" style="margin-top:10px; background:linear-gradient(to bottom, #bdab8c, #8d6e63); color:white; padding:6px;" onclick="BookSystem.renderMainMenu()">⬅️ 返回</div>';
            window.TutorialSystem?.refreshSpotlight?.();
            if (tab === 'basic') {
                window.TutorialSystem?.checkAddBpComplete?.(p.bp_points);
            }
        },

        computeAdvRankLabel: function(reputation) {
            const thresholds = [0, 800, 4000, 20000, 100000, 500000, 2500000, 12500000];
            const labels = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'];
            const rep = Math.max(0, Number(reputation) || 0);
            let rank = 1;
            for (let i = thresholds.length - 1; i >= 0; i--) {
                if (rep >= thresholds[i]) { rank = i + 1; break; }
            }
            return (labels[rank - 1] || 'F') + '級冒險家';
        },

        toggleShowAdvTitle: async function(show) {
            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            const charId = localData ? (localData.char_id || localData.id) : null;
            if (!charId) return alert('無法獲取角色資訊！');
            try {
                const res = await fetch(this.API_BASE + '/set-show-adv-title', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ charId: charId, show: !!show }),
                });
                const result = await res.json();
                if (!result.success) throw new Error(result.message || '更新失敗');
                if (this.currentPageData) {
                    this.currentPageData.show_adv_title = result.showAdvTitle ? 1 : 0;
                }
                if (window.player) {
                    window.player.show_adv_title = result.showAdvTitle ? 1 : 0;
                    window.player.adv_title = result.advTitleLabel || '';
                }
                const activeTabBtn = document.querySelector('#parchment-menu .tab-btn.active');
                const currentTab = activeTabBtn && activeTabBtn.innerText.includes('基礎') ? 'basic' : 'combat';
                this.renderStatusPage(currentTab);
            } catch (err) {
                alert('設定稱號顯示失敗: ' + err.message);
            }
        },

        getBattlePositionButtonsHTML: function(currentPos) {
            let html = '<div class="pos-select-box">';
            const isPetActive = window.player && window.player.active_pet;
            [1, 2, 3, 4].forEach(pos => {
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
                    if (window.TutorialSystem?.getStep?.() === 'add_bp') {
                        window.TutorialSystem.noteBpPointAdded?.(data.new_points);
                    }
                }
            } catch (err) { alert("通訊失敗"); }
        },

        renderPetPage: async function() {
            this.petAnimationManager.stop();
            const menu = document.getElementById('parchment-menu');
            menu.innerHTML = '<div class="menu-title">🐾 我的寵物</div><div style="text-align:center; padding:30px; font-weight:bold; color:#5c4731;">🐾 正在連接寵物伺服器...</div>';
            
            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            const charId = localData ? (localData.char_id || localData.id) : null;
            const pets = await this.fetchPets(charId);

            let petListHTML = pets.slice(0, 5).map(pet => {
                const isActive = pet.is_active;
                const isDead = Number(pet.hp) <= 0;
                const petDataString = JSON.stringify(pet).replace(/"/g, '&quot;');
                const sizeInfo = this.getPetSizeLabel(pet);
                const deployBtnLabel = isActive ? '休息' : (isDead ? '無法出戰' : '出戰');
                const deployBtnDisabled = !isActive && isDead;
                const deployBtnClass = (window.TutorialSystem?.getStep?.() === 'deploy_pet' && !isActive && !isDead)
                    ? ' tutorial-pet-deploy-btn' : '';

                return `
                    <div class="pet-card ${isActive ? 'active' : ''}" data-pet-id="${pet.pet_id}" onclick='BookSystem.renderPetStatusPage(${petDataString})'>
                        <div class="pet-image">
                            <canvas width="40" height="40" class="pet-canvas" data-monster-id="${pet.monster_id}"></canvas>
                        </div>
                        <div class="pet-info">
                            <div class="pet-name">${pet.pet_name} <span class="pet-level">Lv.${pet.level}</span></div>
                            <div class="pet-level">身高大小: ${sizeInfo.label} (Lv.${sizeInfo.level})</div>
                            <div class="pet-status-tag ${isActive ? 'status-active' : (isDead ? 'status-dead' : 'status-resting')}">${isActive ? '出戰中' : (isDead ? '力竭' : '休息中')}</div>
                        </div>
                        <div class="pet-actions">
                             <button class="${deployBtnClass.trim()}" ${deployBtnDisabled ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : ''} onclick="BookSystem.updatePetStatus(event, ${pet.pet_id}, ${!isActive})">${deployBtnLabel}</button>
                        </div>
                    </div>
                `;
            }).join('');

            if (pets.length === 0) {
                petListHTML = '<div style="color:#5c4731; text-align:center; padding: 20px 0; font-weight:bold;">尚未擁有任何寵物</div>';
            }

            menu.innerHTML = `
                <div class="menu-title">🐾 我的寵物</div>
                <div class="pet-list-container">${petListHTML}</div>
                <div class="menu-item" style="margin-top:10px; background:linear-gradient(to bottom, #bdab8c, #8d6e63); color:white;" onclick="BookSystem.renderMainMenu()">⬅️ 返回</div>
            `;

            document.querySelectorAll('.pet-canvas').forEach(canvas => {
                this.petAnimationManager.add(canvas, canvas.dataset.monsterId, 0.45, 'idle');
            });
            this.petAnimationManager.start();
            if (window.TutorialSystem?.getStep?.() === 'open_pets') {
                window.TutorialSystem.onEvent('pets_opened');
            }
            window.TutorialSystem?.refreshSpotlight?.();
        },

        renderPetStatusPage: function(pet, isRenaming = false) {
             this.petAnimationManager.stop();
             const menu = document.getElementById('parchment-menu');
             const petDataString = JSON.stringify(pet).replace(/"/g, '&quot;');
             const originalName = (window.MonsterDB && window.MonsterDB[pet.monster_id]) ? window.MonsterDB[pet.monster_id].name : pet.pet_name;

             const absoluteBP = this.calcPetAbsoluteBP(pet);
             const pack = this.getPetRefinementPack(pet);
             const baseBP = pack?.baseBP || absoluteBP;
             const bpBonus = pack?.bpBonus || {};
             const statDelta = pack?.statDelta || {};
             const currentBP = {
                 vit: Math.floor(absoluteBP.vit || 0),
                 str: Math.floor(absoluteBP.str || 0),
                 tgh: Math.floor(absoluteBP.tgh || 0),
                 agi: Math.floor(absoluteBP.agi || 0),
                 mag: Math.floor(absoluteBP.mag || 0)
             };
             const baseBPFloored = {
                 vit: Math.floor(baseBP.vit || 0),
                 str: Math.floor(baseBP.str || 0),
                 tgh: Math.floor(baseBP.tgh || 0),
                 agi: Math.floor(baseBP.agi || 0),
                 mag: Math.floor(baseBP.mag || 0)
             };
             const petEleHTML = this.buildElementGridHTML(this.getPetElementAttributes(pet));

             const combat = this.calculatePetCombatStats(pet);
             const critRate = this.computeBookCritRate({ critBonus: combat.pctBonus?.crit || 0 });
             const counterRate = this.computeBookCounterRate({ ctrBonus: combat.pctBonus?.ctr || 0 });
             const sizeInfo = this.getPetSizeLabel(pet);

             const displayHp = Math.min(Number(pet.hp) || 0, combat.maxHp);
             const displayMp = Math.min(Number(pet.mp) || 0, combat.maxMp);
             const hpPer = Math.min(100, (displayHp / combat.maxHp) * 100);
             const mpPer = Math.min(100, (displayMp / combat.maxMp) * 100);
             const expProg = this.calcExpProgress(pet.level, pet.exp, true);
             const expPer = expProg.percent;

             let bpContentHTML = "";
             const attrMap = { vit: "體力", str: "力量", tgh: "強度", agi: "速度", mag: "魔法" };
             for (let key in attrMap) {
                const bonus = Math.max(0, Math.round((currentBP[key] || 0) - (baseBPFloored[key] || 0)));
                bpContentHTML += `<div class="stat-row"><span>${attrMap[key]}</span><span class="stat-val">${Math.floor(currentBP[key] || 0)}${bonus ? this.petRefinementHint(bonus, ' 精修') : ''}</span></div>`;
             }
             const atkHint = statDelta.atk ? this.petRefinementHint(statDelta.atk, ' 精修') : '';
             const defHint = statDelta.def ? this.petRefinementHint(statDelta.def, ' 精修') : '';
             const agiHint = statDelta.agi ? this.petRefinementHint(statDelta.agi, ' 精修') : '';

             let nameSectionHTML = '';
             let actionButtonsHTML = '';
             let creatorInfoHTML = '';

             if (pet.creator_name) {
                creatorInfoHTML = `<div style="font-size: 10px; color: #78281f; text-align: center; margin-bottom: 6px; font-weight: bold;">🧬 創造者: ${pet.creator_name}</div>`;
             }

             if (isRenaming) {
                nameSectionHTML = `
                    <div class="menu-title">🐾 寵物改名</div>
                    <div class="pet-rename-container" style="margin-top: 10px;">
                        <input type="text" id="pet-rename-input" value="${pet.pet_name}" maxlength="7" placeholder="輸入新名字(最多7字)">
                        <button onclick='BookSystem.handleSaveName(${petDataString})'>儲存</button>
                        <button onclick='document.getElementById("pet-rename-input").value = "${originalName}"'>重置</button>
                    </div>
                `;
                 actionButtonsHTML = `
                    <div class="pet-status-actions">
                         <button class="btn-release" onclick='BookSystem.confirmReleasePet(${petDataString})'>放生寵物</button>
                    </div>
                 `;
            } else {
                nameSectionHTML = `<div class="menu-title">🐾 ${pet.pet_name} 狀態</div>`;
                actionButtonsHTML = `
                    <div class="pet-status-actions">
                         <button class="btn-command" onclick='BookSystem.renderPetCommandPage(${petDataString})'>指令</button>
                         <button class="btn-detail" onclick='BookSystem.renderPetDetailPage(${petDataString})'>詳細</button>
                         <button class="btn-rename" onclick='BookSystem.renderPetStatusPage(${petDataString}, true)'>更名</button>
                         <button class="btn-release" onclick='BookSystem.confirmReleasePet(${petDataString})'>放生寵物</button>
                    </div>
                `;
            }

             menu.innerHTML = `
                ${nameSectionHTML}
                <div style="margin-top: 5px;"></div>
                ${creatorInfoHTML}
                <div class="profile-box"> 
                    <div class="avatar-box" style="background: linear-gradient(to bottom, #eedca5, #dfc685); border-color:#8a6f48;">
                         <canvas width="50" height="50" class="pet-canvas" data-monster-id="${pet.monster_id}"></canvas>
                    </div>
                    <div class="info-box">
                        <div style="font-size:13px; font-weight:bold; color:#2b1a0a;">${pet.pet_name} <span style="color:#d35400; font-size:10px; font-weight:bold;">Lv.${pet.level}</span></div>
                        <div class="bar-container">
                            <div class="bar-text">${displayHp} / ${combat.maxHp}</div>
                            <div class="bar-fill hp-bg" style="width:${hpPer}%"></div>
                        </div>
                        <div class="bar-container">
                            <div class="bar-text">${displayMp} / ${combat.maxMp}</div>
                            <div class="bar-fill mp-bg" style="width:${mpPer}%"></div>
                        </div>
                    </div>
                </div>
                <div style="font-size:10px; font-weight:bold; display:flex; justify-content:space-between; margin-top:2px; color:#5c4731;">
                    <span>EXP</span><span>${expProg.current} / ${expProg.span}（還差 ${expProg.remaining}）</span>
                </div>
                <div class="exp-bar"><div class="exp-fill" style="width:${expPer}%"></div></div>
                <div class="stat-section">核心戰鬥數據</div>
                <div class="stat-row"><span>身高大小</span><span class="stat-val">${sizeInfo.label} (Lv.${sizeInfo.level})</span></div>
                <div class="stat-row"><span>尺寸倍率</span><span class="stat-val">x${sizeInfo.scale.toFixed(2)}</span></div>
                <div class="stat-row"><span>攻擊 ATK</span><span class="stat-val">${combat.atk}${atkHint}</span></div>
                <div class="stat-row"><span>防禦 DEF</span><span class="stat-val">${combat.def}${defHint}</span></div>
                <div class="stat-row"><span>敏捷 AGI</span><span class="stat-val">${combat.agi}${agiHint}</span></div>
                <div class="stat-row"><span style="font-size:9px;color:#6b5344">其餘命中/閃避/暴擊/反擊請看詳細頁</span><span></span></div>
                <div class="stat-section">基礎配點比例 (BP)</div>
                ${Number(pet.rebirth_bp) > 0 ? `<div style="font-size:10px;color:#6a1b9a;margin:-2px 0 6px;">轉生BP累計: ${Number(pet.rebirth_bp)}（已計入總 BP 池）</div>` : ''}
                ${bpContentHTML}
                ${petEleHTML}
                ${actionButtonsHTML}
                <div class="menu-item" style="margin-top:10px; background:linear-gradient(to bottom, #bdab8c, #8d6e63); color:white;" onclick="BookSystem.renderPetPage()">⬅️ 返回寵物列表</div>
            `;
            
            document.querySelectorAll('.pet-canvas').forEach(canvas => {
                this.petAnimationManager.add(canvas, canvas.dataset.monsterId, 0.55, 'run');
            });
            this.petAnimationManager.start();
        },

        renderCharacterDetailPage: function() {
            const p = this.currentPageData;
            if (!p) return this.showStatus('combat');
            const menu = document.getElementById('parchment-menu');
            const combat = this.calculateCombatStats(p.bp || {});
            const critRate = combat.critRate;
            const counterRate = combat.counterRate;
            const hpPer = Math.min(100, (p.hp / combat.maxHp) * 100);
            const mpPer = Math.min(100, (p.mp / combat.maxMp) * 100);
            const expProg = this.calcExpProgress(p.level, p.exp, false);
            const expPer = expProg.percent;
            const avatarStyle = this.getCharacterIconStyle(p.skin_id);
            menu.innerHTML =
                '<div class="menu-title">📊 人物詳細數據</div>' +
                '<div class="profile-box">' +
                    '<div class="avatar-box" style="' + avatarStyle + '"></div>' +
                    '<div class="info-box">' +
                        '<div style="font-size:13px; font-weight:bold; color:#2b1a0a;">' + p.char_name + ' <span style="color:#d35400; font-size:10px;">Lv.' + p.level + '</span></div>' +
                        '<div class="bar-container"><div class="bar-text">' + p.hp + ' / ' + combat.maxHp + '</div><div class="bar-fill hp-bg" style="width:' + hpPer + '%"></div></div>' +
                        '<div class="bar-container"><div class="bar-text">' + p.mp + ' / ' + combat.maxMp + '</div><div class="bar-fill mp-bg" style="width:' + mpPer + '%"></div></div>' +
                    '</div>' +
                '</div>' +
                '<div style="font-size:10px; font-weight:bold; display:flex; justify-content:space-between; color:#5c4731;"><span>EXP</span><span>' + expProg.current + ' / ' + expProg.span + '</span></div>' +
                '<div class="exp-bar"><div class="exp-fill" style="width:' + expPer + '%"></div></div>' +
                '<div class="detail-panel">' +
                    '<div class="stat-section">核心戰鬥屬性</div>' +
                    '<div class="stat-row"><span>攻擊 ATK</span><span class="stat-val">' + combat.atk + '</span></div>' +
                    '<div class="stat-row"><span>防禦 DEF</span><span class="stat-val">' + combat.def + '</span></div>' +
                    '<div class="stat-row"><span>敏捷 AGI</span><span class="stat-val">' + combat.agi + '</span></div>' +
                    '<div class="stat-row"><span>保底傷害</span><span class="stat-val">' + combat.minDmg + '</span></div>' +
                    '<div class="stat-row"><span>攻擊命中</span><span class="stat-val">' + combat.hitVsRef + '%</span></div>' +
                    '<div class="stat-row"><span>被物理命中</span><span class="stat-val">' + combat.beHitVsRef + '%</span></div>' +
                    '<div class="stat-row"><span>物理閃避</span><span class="stat-val">' + combat.dodgeVsRef + '%</span></div>' +
                    '<div class="stat-row"><span>暴擊率</span><span class="stat-val">' + critRate + '%</span></div>' +
                    '<div class="stat-row"><span>反擊率</span><span class="stat-val">' + counterRate + '%</span></div>' +
                    '<div class="detail-hint">基礎閃避/暴擊/反擊 = 5%；基礎命中 = 0%。命中與閃避保底各 5%。裝備會額外加成命中、暴擊、反擊、閃避。</div>' +
                '</div>' +
                '<div class="menu-item" style="margin-top:10px; background:linear-gradient(to bottom, #4d7ec4, #2e538a); color:white;" onclick="BookSystem.renderStatusPage(\'combat\')">⬅️ 返回戰鬥能力</div>';
        },

        renderPetDetailPage: function(pet) {
            if (!pet) return this.renderPetPage();
            this.petAnimationManager.stop();
            const menu = document.getElementById('parchment-menu');
            const combat = this.calculatePetCombatStats(pet);
            const pctBonus = combat.pctBonus || {};
            const statDelta = combat.statDelta || {};
            const critRate = this.computeBookCritRate({ critBonus: pctBonus.crit || 0 });
            const counterRate = this.computeBookCounterRate({ ctrBonus: pctBonus.ctr || 0 });
            const atkHint = statDelta.atk ? this.petRefinementHint(statDelta.atk, ' 精修') : '';
            const defHint = statDelta.def ? this.petRefinementHint(statDelta.def, ' 精修') : '';
            const agiHint = statDelta.agi ? this.petRefinementHint(statDelta.agi, ' 精修') : '';
            const hpHint = statDelta.hp ? this.petRefinementHint(statDelta.hp, ' 精修') : '';
            const mpHint = statDelta.mp ? this.petRefinementHint(statDelta.mp, ' 精修') : '';
            const hitHint = pctBonus.hit ? this.petRefinementHint(pctBonus.hit, '% 精修') : '';
            const evadeHint = pctBonus.evade ? this.petRefinementHint(pctBonus.evade, '% 精修') : '';
            const critHint = pctBonus.crit ? this.petRefinementHint(pctBonus.crit, '% 精修') : '';
            const ctrHint = pctBonus.ctr ? this.petRefinementHint(pctBonus.ctr, '% 精修') : '';
            const displayHp = Math.min(Number(pet.hp) || 0, combat.maxHp);
            const displayMp = Math.min(Number(pet.mp) || 0, combat.maxMp);
            const hpPer = Math.min(100, (displayHp / combat.maxHp) * 100);
            const mpPer = Math.min(100, (displayMp / combat.maxMp) * 100);
            const expProg = this.calcExpProgress(pet.level, pet.exp, true);
            const expPer = expProg.percent;
            const petDataString = JSON.stringify(pet).replace(/"/g, '&quot;');
            const petEleHTML = this.buildElementGridHTML(this.getPetElementAttributes(pet));
            const sizeInfo = this.getPetSizeLabel(pet);
            menu.innerHTML = `
                <div class="menu-title">🐾 寵物詳細數據</div>
                <div class="profile-box">
                    <div class="avatar-box" style="background: linear-gradient(to bottom, #eedca5, #dfc685); border-color:#8a6f48;">
                        <canvas width="50" height="50" class="pet-canvas" data-monster-id="${pet.monster_id}"></canvas>
                    </div>
                    <div class="info-box">
                        <div style="font-size:13px; font-weight:bold; color:#2b1a0a;">${pet.pet_name} <span style="color:#d35400; font-size:10px;">Lv.${pet.level}</span></div>
                        <div class="bar-container"><div class="bar-text">${displayHp} / ${combat.maxHp}${hpHint}</div><div class="bar-fill hp-bg" style="width:${hpPer}%"></div></div>
                        <div class="bar-container"><div class="bar-text">${displayMp} / ${combat.maxMp}${mpHint}</div><div class="bar-fill mp-bg" style="width:${mpPer}%"></div></div>
                    </div>
                </div>
                <div style="font-size:10px; font-weight:bold; display:flex; justify-content:space-between; color:#5c4731;"><span>EXP</span><span>${expProg.current} / ${expProg.span}</span></div>
                <div class="exp-bar"><div class="exp-fill" style="width:${expPer}%"></div></div>
                <div class="detail-panel">
                    <div class="stat-section">核心戰鬥屬性</div>
                    <div class="stat-row"><span>身高大小</span><span class="stat-val">${sizeInfo.label} (Lv.${sizeInfo.level})</span></div>
                    <div class="stat-row"><span>尺寸倍率</span><span class="stat-val">x${sizeInfo.scale.toFixed(2)}</span></div>
                    <div class="stat-row"><span>攻擊 ATK</span><span class="stat-val">${combat.atk}${atkHint}</span></div>
                    <div class="stat-row"><span>防禦 DEF</span><span class="stat-val">${combat.def}${defHint}</span></div>
                    <div class="stat-row"><span>敏捷 AGI</span><span class="stat-val">${combat.agi}${agiHint}</span></div>
                    <div class="stat-row"><span>保底傷害</span><span class="stat-val">${combat.minDmg}</span></div>
                    <div class="stat-row"><span>攻擊命中</span><span class="stat-val">${combat.hitVsRef}%${hitHint}</span></div>
                    <div class="stat-row"><span>被物理命中</span><span class="stat-val">${combat.beHitVsRef}%</span></div>
                    <div class="stat-row"><span>物理閃避</span><span class="stat-val">${combat.dodgeVsRef}%${evadeHint}</span></div>
                    <div class="stat-row"><span>暴擊率</span><span class="stat-val">${critRate}%${critHint}</span></div>
                    <div class="stat-row"><span>反擊率</span><span class="stat-val">${counterRate}%${ctrHint}</span></div>
                    <div class="detail-hint">寵物沿用戰鬥系統基礎值：暴擊/反擊 5%；指令格精修可疊加（含同種）。</div>
                </div>
                ${petEleHTML}
                <div class="menu-item" style="margin-top:10px; background:linear-gradient(to bottom, #4d7ec4, #2e538a); color:white;" onclick='BookSystem.renderPetStatusPage(${petDataString})'>⬅️ 返回寵物狀態</div>
            `;
            document.querySelectorAll('.pet-canvas').forEach(canvas => {
                this.petAnimationManager.add(canvas, canvas.dataset.monsterId, 0.55, 'run');
            });
            this.petAnimationManager.start();
        },

        renderPetCommandPage: function(pet) {
            if (!pet) return this.renderPetPage();
            this.petAnimationManager.stop();
            const menu = document.getElementById('parchment-menu');
            const cmds = Array.isArray(pet.ai_commands) ? pet.ai_commands.slice(0, 20) : [];
            while (cmds.length < 20) cmds.push('standby');
            const commandCards = cmds.map((cmd, idx) => {
                const meta = this.getCommandCardMeta(cmd);
                return '<div class="command-card ' + meta.cls + '">' +
                    '<div class="command-slot">#' + (idx + 1) + '</div>' +
                    '<div class="command-name">' + meta.name + '</div>' +
                    '<div class="command-sub">' + meta.sub + '</div>' +
                    (meta.forced ? '<div class="command-force-tag">強制</div>' : '') +
                '</div>';
            }).join('');
            const petDataString = JSON.stringify(pet).replace(/"/g, '&quot;');
            menu.innerHTML =
                '<div class="menu-title">🧠 寵物指令盤</div>' +
                '<div style="font-size:12px; font-weight:bold; color:#2b1a0a; text-align:center;">' + pet.pet_name + ' · 20格指令</div>' +
                '<div class="command-grid">' + commandCards + '</div>' +
                '<div class="command-legend">' +
                    '<span class="command-legend-item legend-atk">攻擊</span>' +
                    '<span class="command-legend-item legend-def">防禦</span>' +
                    '<span class="command-legend-item legend-standby">待機</span>' +
                    '<span class="command-legend-item legend-tech">鬥技</span>' +
                    '<span class="command-legend-item legend-magic">魔法</span>' +
                '</div>' +
                '<div class="detail-hint">本頁為只讀展示，顯示寵物目前 20 格 AI 指令。</div>' +
                '<div class="menu-item" style="margin-top:10px; background:linear-gradient(to bottom, #4d7ec4, #2e538a); color:white;" onclick=\'BookSystem.renderPetStatusPage(' + petDataString + ')\'>⬅️ 返回寵物狀態</div>';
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

        confirmReleasePet: async function(pet) {
            const confirmation = await confirmAsync(`您確定要放生 "${pet.pet_name}" (Lv.${pet.level}) 嗎？\n這個操作無法復原！`);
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

            if (toBeActive) {
                const pets = await this.fetchPets(charId);
                const target = pets.find(p => p.pet_id === petId);
                if (target && Number(target.hp) <= 0) {
                    alert('寵物 HP 歸零，無法出戰！請先到醫院治療。');
                    return;
                }
            }
        
            try {
                const res = await fetch(`${this.API_BASE}/update-pet-status`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ charId, petId, isActive: toBeActive })
                });
                const result = await res.json();
        
                if (result.success) {
                    console.log(`✅ [Book] 後端確認寵物 ${petId} 狀態已變更！`);
                    if (toBeActive) window.TutorialSystem?.onEvent?.('pet_deployed');
                    
                    const pets = await this.fetchPets(charId);
                    const currentPet = pets.find(p => p.is_active);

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
                    
                    if (typeof window.updateMyPlayerPet === 'function') {
                        window.updateMyPlayerPet(petInfo);
                        console.log("❤️ [Book] 已透過官方橋樑發送更新指令！", petInfo);
                    } else {
                        console.error("找不到官方更新函數 window.updateMyPlayerPet");
                    }

                    const rawData = JSON.parse(sessionStorage.getItem('player_battle_data')) || {};
                    if (petInfo) {
                        rawData.active_pet = petInfo;
                    } else {
                       delete rawData.active_pet;
                    }
                    sessionStorage.setItem('player_battle_data', JSON.stringify(rawData));
        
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

        renderSkillsPage: async function() {
            this.petAnimationManager.stop();
            if (this._skillDragAbort) {
                this._skillDragAbort.abort();
                this._skillDragAbort = null;
            }
            const menu = document.getElementById('parchment-menu');
            menu.innerHTML = '<div class="menu-title">📖 技能列表</div><div style="text-align:center;padding:24px;font-weight:bold;color:#5c4731;">載入中…</div>';
            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            const charId = localData ? (localData.char_id || localData.id) : null;
            if (!charId) {
                menu.innerHTML = '<div class="menu-title">📖 技能列表</div><div style="padding:20px;">請先登入</div><div class="menu-item" onclick="BookSystem.renderMainMenu()">⬅️ 返回</div>';
                return;
            }
            try {
                const res = await fetch(this.API_BASE + '/get-skills/' + charId);
                const data = await res.json();
                if (!data.success) throw new Error(data.message || '載入失敗');
                let battle = (data.skills || []).filter(s => s.category === 'battle');
                const life = (data.skills || []).filter(s => s.category === 'life');
                battle.sort((a, b) => {
                    const sa = a.hotbarSlot ?? 999;
                    const sb = b.hotbarSlot ?? 999;
                    return sa - sb || String(a.name).localeCompare(String(b.name));
                });
                const renderBattleRow = (sk, index) => {
                    const cs = sk.computedStats || {};
                    const mp = cs.mpCost != null ? cs.mpCost : (sk.meta?.baseMp ?? 0);
                    const prog = sk.expProgress || {};
                    const pct = Math.round(prog.percent || 0);
                    let extra = '';
                    if (cs.powerPct) extra = ' · 威力 ' + cs.powerPct + '%';
                    if (cs.maxTargets) extra = ' · 最多 ' + cs.maxTargets + ' 敵';
                    if (cs.hitCount) extra = ' · ' + cs.hitCount + '段（每段70%）';
                    if (cs.fixedDamage) extra = ' · 固定傷 ' + cs.fixedDamage;
                    if (cs.hitPenalty) extra += ' · 命中-' + cs.hitPenalty + '%';
                    if (cs.counterBonusPct != null) {
                        extra = ' · 反擊+' + cs.counterBonusPct + '% · 反擊威力' + cs.counterPowerPct + '% · ' + cs.stanceDuration + '回合';
                    }
                    if (cs.mpPerLevel) extra += ' · MP+' + cs.mpPerLevel + '/Lv';
                    if (cs.healHint) extra = ' · 回復 ' + cs.healHint;
                    else if (cs.healAmount) extra = ' · 回復 ' + cs.healAmount + ' HP';
                    const slotNum = sk.hotbarSlot != null ? sk.hotbarSlot : (index + 1);
                    return '<div class="skill-card skill-card-draggable" data-skill-key="' + sk.skillKey + '" onclick="BookSystem.showSkillDetail(\'' + sk.skillKey.replace(/'/g, "\\'") + '\')">' +
                        '<div class="skill-card-head">' +
                            '<div class="skill-card-left">' +
                                '<span class="skill-drag-handle" title="長按拖曳排序">☰</span>' +
                                '<span class="skill-slot-badge">' + slotNum + '</span>' +
                                '<span class="skill-name">' + sk.name + ' <span class="skill-lv">Lv.' + sk.level + '</span></span>' +
                            '</div>' +
                        '</div>' +
                        '<div class="skill-meta-line">MP ' + mp + extra + ' · EXP ' + (prog.current ?? 0) + '/' + (prog.span ?? 0) + '</div>' +
                        '<div class="exp-bar" style="width:calc(100% - 30px);margin-left:30px;"><div class="exp-fill" style="width:' + pct + '%"></div></div>' +
                    '</div>';
                };
                const renderLifeRow = (sk) => {
                    const cs = sk.computedStats || {};
                    const mp = cs.mpCost != null ? cs.mpCost : (sk.meta?.baseMp ?? 0);
                    const prog = sk.expProgress || {};
                    const pct = Math.round(prog.percent || 0);
                    let extra = '';
                    if (cs.atkBonus) extra += ' · 攻擊 +' + cs.atkBonus;
                    if (cs.mpBonus) extra += ' · MP上限 +' + cs.mpBonus;
                    if (cs.hpBonus) extra += ' · HP上限 +' + cs.hpBonus;
                    if (cs.defBonus) extra += ' · 防禦 +' + cs.defBonus;
                    if (cs.appraiseMaxLvl) extra = ' · 可鑑 Lv' + cs.appraiseMaxLvl;
                    if (cs.meditateMp) extra = ' · 冥想 +' + cs.meditateMp + ' MP · 冷卻5分';
                    if (cs.darkRitualHint) extra = ' · ' + cs.darkRitualHint;
                    if (cs.gatherHint) extra = ' · ' + cs.gatherHint;
                    if (cs.craftHint) extra = ' · ' + cs.craftHint;
                    if (cs.recoveryPct) extra = ' · 回復 ' + cs.recoveryPct + '%上限MP · 冷卻5分';
                    if (cs.hitPct) extra = ' · 命中 +' + cs.hitPct + '%';
                    if (cs.evadePct) extra = ' · 閃避 +' + cs.evadePct + '%';
                    if (cs.critPct) extra = ' · 暴擊 +' + cs.critPct + '%';
                    if (cs.ctrPct) extra = ' · 反擊 +' + cs.ctrPct + '%';
                    if (cs.karateBoostPct) extra = ' · 空手全傷害 +' + cs.karateBoostPct + '%';
                    if (cs.mercyHint) extra = ' · ' + cs.mercyHint;
                    if (cs.petExpMult) extra = ' · 寵物EXP x' + cs.petExpMult;
                    if (cs.maxDeployPets) extra = ' · 最多' + cs.maxDeployPets + '寵出戰（組隊失效）';
                    if (cs.summonTokenCost) extra = ' · 召喚耗 ' + cs.summonTokenCost + '印記 / ' + (cs.mpCost || 20) + 'MP';
                    if (cs.bpBonus && cs.bpStat) {
                        const statLabel = { vit: '體力', str: '力量', tgh: '強度', agi: '速度', mag: '魔法' }[cs.bpStat] || cs.bpStat;
                        extra = ' · ' + statLabel + ' +' + cs.bpBonus;
                    }
                    if (sk.cooldownRemainingMs > 0) {
                        const remainSec = Math.ceil(sk.cooldownRemainingMs / 1000);
                        const mins = Math.floor(remainSec / 60);
                        const secs = remainSec % 60;
                        extra += ' · 冷卻中 ' + mins + '分' + secs + '秒';
                    }
                    const refinementKinds = ['weapon_mastery', 'mp_mastery', 'hp_mastery', 'armor_mastery', 'hit_refinement', 'evade_refinement', 'crit_refinement', 'ctr_refinement', 'bp_refinement'];
                    const isPassiveMastery = sk.meta && refinementKinds.indexOf(sk.meta.skillKind) >= 0;
                    const useBtn = isPassiveMastery ? '' :
                        '<button class="add-btn" style="width:auto;padding:0 8px;height:22px;line-height:22px;font-size:12px;" onclick="event.stopPropagation();BookSystem.useLifeSkill(\'' + sk.skillKey + '\', event)">使用</button>';
                    const battleExpKinds = ['mp_mastery', 'hp_mastery', 'karate_mastery', 'hit_refinement', 'evade_refinement', 'crit_refinement', 'ctr_refinement', 'bp_refinement'];
                    const masteryPractice = sk.meta && sk.meta.skillKind === 'weapon_mastery'
                        ? ' · 裝備同類武器戰鬥練功'
                        : (sk.meta && sk.meta.skillKind === 'armor_mastery'
                            ? ' · 穿戴防具戰鬥練功'
                            : (sk.meta && battleExpKinds.indexOf(sk.meta.skillKind) >= 0 ? ' · 每場戰鬥練功' : ''));
                    const metaLine = isPassiveMastery
                        ? ('被動' + extra + masteryPractice + ' · EXP ' + (prog.current ?? 0) + '/' + (prog.span ?? 0))
                        : ('MP ' + mp + extra + ' · EXP ' + (prog.current ?? 0) + '/' + (prog.span ?? 0));
                    return '<div class="skill-card" onclick="BookSystem.showSkillDetail(\'' + sk.skillKey.replace(/'/g, "\\'") + '\')">' +
                        '<div class="skill-card-head">' +
                            '<div class="skill-card-left">' +
                                '<span class="skill-name">' + sk.name + ' <span class="skill-lv">Lv.' + sk.level + '</span></span>' +
                            '</div>' +
                            useBtn +
                        '</div>' +
                        '<div class="skill-meta-line" style="padding-left:0;">' + metaLine + '</div>' +
                        '<div class="exp-bar"><div class="exp-fill" style="width:' + pct + '%"></div></div>' +
                    '</div>';
                };
                let html = '<div class="menu-title">📖 技能列表</div>';
                html += '<div class="stat-section">戰鬥技能 (' + battle.length + '/' + (data.skillSlotMax || 10) + ')</div>';
                if (battle.length) {
                    html += '<div class="skill-hint">長按 ☰ 拖曳可調整戰鬥順序</div>';
                    html += '<div class="skill-scroll-area" id="battle-skill-sort-list">';
                    html += battle.map(renderBattleRow).join('');
                    html += '</div>';
                } else {
                    html += '<div style="font-size:13px;padding:4px 8px;">尚未學習，請到武器店或魔術店</div>';
                }
                html += '<div class="stat-section">生活技能</div>';
                if (life.length) {
                    html += '<div class="skill-scroll-area life-scroll">';
                    html += life.map(renderLifeRow).join('');
                    html += '</div>';
                } else {
                    html += '<div style="font-size:13px;padding:4px 8px;">無</div>';
                }
                html += '<div class="menu-item" style="margin-top:10px;" onclick="BookSystem.renderMainMenu()">⬅️ 返回</div>';
                menu.innerHTML = html;
                if (battle.length) this.bindSkillDragReorder(charId);
                this._skillsPageData = data.skills || [];
            } catch (err) {
                menu.innerHTML = '<div class="menu-title">📖 技能列表</div><div style="padding:16px;color:#a00;">' + err.message + '</div><div class="menu-item" onclick="BookSystem.renderMainMenu()">⬅️ 返回</div>';
            }
        },

        showSkillDetail: function(skillKey) {
            const sk = (this._skillsPageData || []).find(s => s.skillKey === skillKey);
            if (!sk) return;
            let desc = sk.description || sk.meta?.description || '（暫無說明）';
            const cs = sk.computedStats || {};
            if (cs.counterBonusPct != null) {
                desc = `反擊率 +${cs.counterBonusPct}% · 反擊威力 ${cs.counterPowerPct}% · 持續 ${cs.stanceDuration} 回合\n\n${desc}`;
            }
            if (cs.karateBoostPct != null) {
                desc = `空手全傷害 +${cs.karateBoostPct}%（含魔法）\n\n${desc}`;
            }
            if (sk.meta && sk.meta.skillKind === 'weapon_craft' && window.WeaponCraftConfig) {
                const recipeLines = window.WeaponCraftConfig.formatRecipeDetailLines(function (id) {
                    const d = window.ITEM_DATABASE && window.ITEM_DATABASE[String(id)];
                    return d && d.name;
                });
                desc = recipeLines + '\n\n' + desc;
            }
            if (sk.meta && sk.meta.skillKind === 'armor_craft' && window.ArmorCraftConfig) {
                const craftClass = sk.meta.craftClass || window.ArmorCraftConfig.getCraftClassForSkill(skillKey);
                const recipeLines = window.ArmorCraftConfig.formatRecipeDetailLines(craftClass, function (id) {
                    const d = window.ITEM_DATABASE && window.ITEM_DATABASE[String(id)];
                    return d && d.name;
                });
                desc = recipeLines + '\n\n' + desc;
            }
            if (sk.meta && sk.meta.skillKind === 'potion_craft' && window.PotionCraftConfig) {
                const craftClass = sk.meta.craftClass || window.PotionCraftConfig.getCraftClassForSkill(skillKey);
                const recipeLines = window.PotionCraftConfig.formatRecipeDetailLines(craftClass, function (id) {
                    const d = window.ITEM_DATABASE && window.ITEM_DATABASE[String(id)];
                    return d && d.name;
                });
                desc = recipeLines + '\n\n' + desc;
            }
            const existing = document.getElementById('skill-detail-overlay');
            if (existing) existing.remove();
            const overlay = document.createElement('div');
            overlay.id = 'skill-detail-overlay';
            overlay.className = 'skill-detail-overlay';
            overlay.innerHTML =
                '<div class="skill-detail-panel">' +
                    '<h3>' + (sk.name || skillKey) + ' Lv.' + (sk.level || 1) + '</h3>' +
                    '<p>' + desc.replace(/</g, '&lt;') + '</p>' +
                    '<div class="skill-detail-close" onclick="BookSystem.closeSkillDetail()">[ 關閉 ]</div>' +
                '</div>';
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) this.closeSkillDetail();
            });
            document.body.appendChild(overlay);
        },

        closeSkillDetail: function() {
            const el = document.getElementById('skill-detail-overlay');
            if (el) el.remove();
        },

        bindSkillDragReorder: function(charId) {
            const list = document.getElementById('battle-skill-sort-list');
            if (!list) return;
            if (this._skillDragAbort) this._skillDragAbort.abort();
            this._skillDragAbort = new AbortController();
            const sig = this._skillDragAbort.signal;

            const rows = () => [...list.querySelectorAll('.skill-card-draggable')];
            const state = { dragEl: null, timer: null, pointerY: 0, dragging: false };

            const clearDragState = () => {
                if (state.timer) clearTimeout(state.timer);
                state.timer = null;
                state.dragEl = null;
                state.dragging = false;
                rows().forEach(r => r.classList.remove('dragging', 'drag-over'));
            };

            const updateSlotBadges = () => {
                rows().forEach((r, i) => {
                    const badge = r.querySelector('.skill-slot-badge');
                    if (badge) badge.textContent = String(i + 1);
                });
            };

            const saveOrder = async () => {
                const skillKeys = rows().map(r => r.dataset.skillKey);
                try {
                    const res = await fetch(this.API_BASE + '/reorder-skills', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ charId, skillKeys }),
                    });
                    const data = await res.json();
                    if (!data.success) throw new Error(data.message || '排序失敗');
                    if (Array.isArray(data.skills)) window.playerSkills = data.skills;
                } catch (err) {
                    alert(err.message || '排序儲存失敗');
                    this.renderSkillsPage();
                }
            };

            const hitRowAtY = (clientY) => rows().find(r => {
                const rect = r.getBoundingClientRect();
                return clientY >= rect.top && clientY <= rect.bottom;
            });

            const onPointerMove = (clientY) => {
                state.pointerY = clientY;
                if (!state.dragging || !state.dragEl) return;
                rows().forEach(r => {
                    if (r === state.dragEl) return;
                    const rect = r.getBoundingClientRect();
                    r.classList.toggle('drag-over', clientY >= rect.top && clientY <= rect.bottom);
                });
            };

            const onPointerEnd = async () => {
                if (state.timer) {
                    clearTimeout(state.timer);
                    state.timer = null;
                }
                if (!state.dragging || !state.dragEl) {
                    clearDragState();
                    return;
                }
                const target = hitRowAtY(state.pointerY);
                if (target && target !== state.dragEl) {
                    const rect = target.getBoundingClientRect();
                    const before = state.pointerY < rect.top + rect.height / 2;
                    list.insertBefore(state.dragEl, before ? target : target.nextSibling);
                    updateSlotBadges();
                    await saveOrder();
                }
                clearDragState();
            };

            list.querySelectorAll('.skill-drag-handle').forEach(handle => {
                const row = handle.closest('.skill-card-draggable');
                if (!row) return;

                const startLongPress = (clientY) => {
                    state.pointerY = clientY;
                    state.timer = setTimeout(() => {
                        state.dragging = true;
                        state.dragEl = row;
                        row.classList.add('dragging');
                    }, 450);
                };

                handle.addEventListener('mousedown', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    startLongPress(e.clientY);
                }, { signal: sig });
                handle.addEventListener('touchstart', (e) => {
                    e.stopPropagation();
                    startLongPress(e.touches[0].clientY);
                }, { signal: sig, passive: true });
            });

            document.addEventListener('mousemove', (e) => onPointerMove(e.clientY), { signal: sig });
            document.addEventListener('mouseup', () => { onPointerEnd(); }, { signal: sig });
            document.addEventListener('touchmove', (e) => {
                if (state.dragging) e.preventDefault();
                if (e.touches.length) onPointerMove(e.touches[0].clientY);
            }, { signal: sig, passive: false });
            document.addEventListener('touchend', () => { onPointerEnd(); }, { signal: sig });
        },

        // 採集技能 LV → 可採樓層（與 maps/map004.js 節點一致）
        GATHER_FLOOR_BY_TIER: {
            life_logging: { 1: 1, 2: 11, 3: 21, 4: 31, 5: 41, 6: 51 },
            life_threading: { 1: 2, 2: 12, 3: 22, 4: 32, 5: 42, 6: 52 },
            life_mining: { 1: 3, 2: 13, 3: 23, 4: 33, 5: 43, 6: 53 },
            life_fur_hunting: { 1: 4, 2: 14, 3: 24, 4: 34, 5: 44, 6: 54 },
        },

        GATHER_MODE_LABEL: {
            life_logging: { emoji: '🪓', name: '伐木' },
            life_mining: { emoji: '⛏️', name: '挖礦' },
            life_threading: { emoji: '🧵', name: '採線' },
            life_fur_hunting: { emoji: '🦌', name: '獵皮' },
        },

        getGatherSkillLevel: function(skillKey) {
            const list = Array.isArray(window.playerSkills) ? window.playerSkills : [];
            const fromSkills = list.find((s) => s?.skillKey === skillKey);
            if (fromSkills) return Math.max(0, Number(fromSkills.level || 0));
            const page = Array.isArray(this._skillsPageData) ? this._skillsPageData : [];
            const fromPage = page.find((s) => s?.skillKey === skillKey);
            return Math.max(0, Number(fromPage?.level || 0));
        },

        getAllowedGatherFloors: function(skillKey, skillLv) {
            const tierMap = this.GATHER_FLOOR_BY_TIER[skillKey];
            if (!tierMap) return [];
            const maxTier = Math.min(6, Math.max(0, Number(skillLv) || 0));
            const floors = [];
            for (let t = 1; t <= maxTier; t++) {
                if (tierMap[t] != null) floors.push(tierMap[t]);
            }
            return floors;
        },

        beginGatherTargetMode: function(skillKey) {
            if (window.isBattling || window.isInTrade) return alert('目前無法使用');
            if (window.currentMapConfig?.mapId !== 'map004') return alert('僅能在隱藏迷宮使用');
            if (window.myCurrentParty) return alert('採集只能單人進行');
            if ((window.player?.mp ?? 0) < 5) return alert('MP 不足，需要 5');

            const skillLv = this.getGatherSkillLevel(skillKey);
            if (skillLv < 1) return alert('尚未學習此技能');

            const currentLevel = window.currentMapConfig?.currentLevel ?? 1;
            const allowed = this.getAllowedGatherFloors(skillKey, skillLv);
            if (!allowed.includes(currentLevel)) {
                const floorList = allowed.map((f) => f + '層').join('、');
                return alert('請前往地下城第' + floorList + '（依技能 LV' + skillLv + '）');
            }

            if (typeof window.setGatherTargetMode !== 'function') return alert('連線未就緒');
            window.setGatherTargetMode(true, skillKey);
            const overlay = document.getElementById('book-overlay');
            if (overlay) overlay.style.display = 'none';
        },

        useLifeSkill: async function(skillKey, ev) {
            if (ev && ev.stopPropagation) ev.stopPropagation();
            const localData = JSON.parse(localStorage.getItem('game_user_data'));
            const charId = localData ? (localData.char_id || localData.id) : null;
            if (!charId) return alert('請先登入');

            if (skillKey === 'life_beast_king') {
                if (window.isBattling || window.isInTrade) return alert('目前無法使用');
                await this.openBeastKingPanel(charId);
                return;
            }
            if (skillKey === 'life_pet_summon') {
                if (window.isBattling || window.isInTrade) return alert('目前無法使用');
                await this.openPetSummonPanel(charId, skillKey);
                return;
            }

            if (skillKey === 'life_logging' || skillKey === 'life_mining' ||
                skillKey === 'life_threading' || skillKey === 'life_fur_hunting') {
                this.beginGatherTargetMode(skillKey);
                return;
            }

            const craftSk = (this._skillsPageData || window.playerSkills || []).find(function (s) {
                return s.skillKey === skillKey;
            });
            if (craftSk?.meta?.skillKind === 'weapon_craft' ||
                craftSk?.meta?.skillKind === 'armor_craft' ||
                craftSk?.meta?.skillKind === 'potion_craft' ||
                skillKey === 'life_craft_sword' || skillKey === 'life_craft_axe' ||
                skillKey === 'life_craft_spear' || skillKey === 'life_craft_bow' ||
                skillKey === 'life_craft_body' || skillKey === 'life_craft_feet' ||
                skillKey === 'life_craft_head' || skillKey === 'life_craft_mage_head' ||
                skillKey === 'life_craft_hp_potion' || skillKey === 'life_craft_mp_potion') {
                if (window.isBattling || window.isInTrade) return alert('目前無法使用');
                if (typeof this.openCraftUI === 'function') {
                    this.openCraftUI(skillKey);
                } else if (window.CraftUI) {
                    window.CraftUI.open(skillKey);
                } else {
                    alert('鍛造介面未載入');
                }
                return;
            }

            if (skillKey === 'life_dark_ritual') {
                if (window.isBattling || window.isInTrade) return alert('目前無法使用');
                if (window.currentMapConfig?.mapId === 'map003') return alert('此地圖無法使用黑暗儀式');
                if (window.currentMapConfig?.mapId !== 'map004') return alert('僅能在隱藏迷宮使用');
                const party = window.myCurrentParty;
                if (party?.leader && party.leader !== window.myId) {
                    return alert('隊伍中非隊長無法使用黑暗儀式');
                }
                const tierInfo = window.currentMapConfig.resolveEncounterTier?.();
                if (!tierInfo) return alert('此層沒有遇敵資料');
                if ((window.player?.mp ?? 0) < 10) return alert('MP 不足，需要 10');
                if (typeof window.sendLifeDarkRitual === 'function') {
                    window.sendLifeDarkRitual(tierInfo);
                    const overlay = document.getElementById('book-overlay');
                    if (overlay) overlay.style.display = 'none';
                } else {
                    alert('連線未就緒');
                }
                return;
            }

            if (skillKey === 'life_meditate' || skillKey === 'life_mp_recovery') {
                if (window.isBattling || window.isInTrade) return alert('目前無法使用');
            }

            try {
                const res = await fetch(this.API_BASE + '/use-life-skill', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ charId, skillKey })
                });
                const data = await res.json();
                if (!data.success) return alert(data.message || '使用失敗');
                if (window.player) {
                    window.player.hp = data.hp;
                    window.player.mp = data.mp;
                }
                alert(data.message || '技能使用成功');
                this.renderSkillsPage();
            } catch (e) {
                alert('連線失敗');
            }
        },

        openBeastKingPanel: async function(charId) {
            const menu = document.getElementById('parchment-menu');
            if (!menu) return;
            this.petAnimationManager.stop();
            menu.innerHTML = '<div class="menu-title">🐾 馴獸師之王</div><div style="padding:16px;">載入中...</div>';
            try {
                const [formationRes, pets] = await Promise.all([
                    fetch(`${this.API_BASE}/pet-formation/${charId}`),
                    this.fetchPets(charId),
                ]);
                const formationData = await formationRes.json();
                if (!formationData.success) throw new Error(formationData.message || '讀取配置失敗');
                const unlocked = new Set((formationData.unlockedSlots || [3]).map(String));
                let formation = formationData.formation || {};
                const pickable = (pets || []).filter(p => Number(p.hp || 0) > 0);
                const petMap = new Map(pickable.map((p) => [String(p.pet_id), p]));
                // client prune：清走畫面睇唔到但 JSON 仲留住嘅無效 ID
                let clientPruned = false;
                Object.keys(formation).forEach((slot) => {
                    const pid = formation[slot];
                    if (pid == null || pid === '') return;
                    if (!petMap.has(String(pid))) {
                        formation[slot] = null;
                        clientPruned = true;
                    }
                });
                const activePet = (pets || []).find((p) => Number(p.is_active) === 1) || null;
                const activeId = activePet ? String(activePet.pet_id) : null;
                const needPersist = clientPruned
                    || (activeId && String(formation['3'] || '') !== activeId)
                    || (!activeId && formation['3']);
                if (activeId && String(formation['3'] || '') !== activeId) {
                    formation = Object.assign({}, formation, { '3': activePet.pet_id });
                } else if (!activeId && formation['3']) {
                    formation = Object.assign({}, formation, { '3': null });
                }
                if (needPersist) {
                    try {
                        const syncRes = await fetch(this.API_BASE + '/save-pet-formation', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ charId, formation }),
                        });
                        const syncData = await syncRes.json();
                        if (syncData.success) formation = syncData.formation || formation;
                    } catch (_) { /* keep local prune */ }
                }

                const battleSlotMap = { 1: 10, 2: 9, 3: 8, 4: 7, 5: 6 };
                const slots = [1, 2, 3, 4, 5];
                let html = '<div class="menu-title">🐾 馴獸師之王 Lv.' + (formationData.beastKingLv || 0) + '</div>';
                html += '<div style="font-size:12px;color:#6b5344;padding:0 12px 6px;text-align:center;">左→右對應戰場寵物位 10·9·8·7·6；槽3(8號)為出戰主寵。<strong>首隻額外寵請放槽4(7號)；槽2=9號(Lv2)。</strong>組隊戰鬥無效。</div>';
                html += '<div class="beast-king-doll">';
                const beastKingLv = Number(formationData.beastKingLv || 0);
                slots.forEach((slot) => {
                    const unlockedSlot = unlocked.has(String(slot));
                    const isMain = slot === 3;
                    const petId = formation[String(slot)];
                    const pet = petId ? petMap.get(String(petId)) : null;
                    let cls = 'beast-king-slot';
                    if (!unlockedSlot) cls += ' locked';
                    else if (isMain) cls += ' main';
                    else if (slot === 4 && beastKingLv >= 1) cls += ' recommended';
                    let inner = '';
                    let onclick = '';
                    if (unlockedSlot && !isMain) {
                        onclick = ' onclick="BookSystem.pickBeastKingSlot(' + charId + ',' + slot + ')"';
                    } else if (isMain && unlockedSlot) {
                        onclick = ' onclick="(window.toast||alert)(\'請到「我的寵物」切換出戰寵物\')"';
                    }
                    if (pet && unlockedSlot) {
                        inner = '<canvas class="pet-canvas" data-monster-id="' + (pet.monster_id || '') + '" width="40" height="40"></canvas>';
                    }
                    const battlePos = battleSlotMap[slot];
                    const tag = isMain ? ('主寵·' + battlePos) : ('槽' + slot + '·' + battlePos);
                    html += '<div class="' + cls + '"' + onclick + '>' + inner + '<span class="beast-king-slot-tag">' + tag + '</span></div>';
                });
                html += '</div>';
                html += '<div class="menu-item" onclick="BookSystem.renderSkillsPage()">⬅️ 返回技能列表</div>';
                this._beastKingCtx = { charId, formation, unlocked, pets: pickable, beastKingLv };
                menu.innerHTML = html;
                document.querySelectorAll('.beast-king-doll .pet-canvas').forEach((canvas) => {
                    if (canvas.dataset.monsterId) {
                        this.petAnimationManager.add(canvas, canvas.dataset.monsterId, 0.5, 'idle');
                    }
                });
                this.petAnimationManager.start();
            } catch (err) {
                menu.innerHTML = '<div class="menu-title">🐾 馴獸師之王</div><div style="padding:16px;color:#a00;">' + err.message + '</div><div class="menu-item" onclick="BookSystem.renderSkillsPage()">⬅️ 返回</div>';
            }
        },

        pickBeastKingSlot: async function(charId, slot) {
            if (Number(slot) === 3) return alert('主寵位請到「我的寵物」切換出戰寵物');
            const ctx = this._beastKingCtx;
            if (!ctx || !ctx.unlocked || !ctx.unlocked.has(String(slot))) return alert('此槽位尚未解鎖');
            if (Number(slot) === 2 && Number(ctx.beastKingLv || 0) >= 2) {
                if (!(await confirmAsync('槽2 對應戰場 9 號位。\n若需 7 號位請用槽4（主寵右邊綠框）。\n仍要配置槽2？'))) return;
            }
            const menu = document.getElementById('parchment-menu');
            if (!menu) return;
            const used = new Set(Object.entries(ctx.formation || {})
                .filter(([k, v]) => String(k) !== String(slot) && v != null)
                .map(([, v]) => String(v)));
            const rows = (ctx.pets || []).map((p) => {
                const pid = String(p.pet_id);
                if (used.has(pid)) return '';
                const name = (p.pet_name || p.name || '寵物').replace(/</g, '&lt;');
                return '<div class="menu-item" onclick="BookSystem.applyBeastKingSlot(' + charId + ',' + slot + ',' + p.pet_id + ')">🐾 ' + name + ' (Lv.' + (p.level || 1) + ')</div>';
            }).join('');
            menu.innerHTML = '<div class="menu-title">選擇槽' + slot + '寵物</div>'
                + '<div class="menu-item" onclick="BookSystem.applyBeastKingSlot(' + charId + ',' + slot + ',0)">（清空槽位）</div>'
                + (rows || '<div style="padding:12px;">沒有可用寵物</div>')
                + '<div class="menu-item" onclick="BookSystem.openBeastKingPanel(' + charId + ')">⬅️ 返回配置</div>';
        },

        applyBeastKingSlot: async function(charId, slot, petId) {
            const ctx = this._beastKingCtx;
            if (!ctx) return;
            const next = Object.assign({}, ctx.formation || {});
            next[String(slot)] = petId > 0 ? petId : null;
            try {
                const res = await fetch(this.API_BASE + '/save-pet-formation', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ charId, formation: next }),
                });
                const data = await res.json();
                if (!data.success) throw new Error(data.message || '儲存失敗');
                ctx.formation = data.formation || next;
                if (window.player) window.player.pet_formation = ctx.formation;
                await this.openBeastKingPanel(charId);
            } catch (err) {
                alert(err.message || '儲存失敗');
            }
        },

        openPetSummonPanel: async function(charId, skillKey) {
            const menu = document.getElementById('parchment-menu');
            if (!menu) return;
            this.petAnimationManager.stop();
            menu.innerHTML = '<div class="menu-title">🐉 寵物召喚</div><div style="text-align:center;padding:30px;font-weight:bold;color:#5c4731;">正在讀取印記數量...</div>';
            await this.loadPlayerInventoryFromServer();
            const sk = (this._skillsPageData || window.playerSkills || []).find((s) => s.skillKey === skillKey);
            const lv = Number(sk?.level || 1);
            const TOKEN_COST = 20;
            const pools = {
                1: ['monster_001', 'monster_003', 'monster_017', 'monster_020', 'monster_051', 'monster_002'],
                2: ['monster_016', 'monster_019', 'monster_021', 'monster_027', 'monster_028'],
                3: [
                    'monster_014', 'monster_018', 'monster_023', 'monster_024',
                    'monster_029', 'monster_030', 'monster_035', 'monster_037',
                ],
            };
            const mdb = window.MonsterDB || {};
            const itemDb = window.ITEM_DATABASE || {};
            const pets = await this.fetchPets(charId);
            const petFull = pets.length >= 5;
            const all = [];
            Object.keys(pools).forEach((k) => {
                const unlockLv = Number(k);
                (pools[k] || []).forEach((mk) => all.push({ monsterKey: mk, unlockLv }));
            });
            const cards = all.map((row) => {
                const locked = lv < row.unlockLv;
                const mk = row.monsterKey;
                const monsterNum = parseInt(String(mk).replace('monster_', ''), 10) || 0;
                const tokenItemId = 200 + monsterNum;
                const have = this.countInventoryItemQty(tokenItemId);
                const tokenName = (itemDb[String(tokenItemId)]?.name || '印記').replace(/</g, '&lt;');
                const displayName = (mdb[mk]?.name || '未知魔物').replace(/</g, '&lt;').replace(/'/g, '&#39;');
                const insufficient = !locked && (petFull || have < TOKEN_COST);
                let cls = 'pet-summon-card';
                if (locked) cls += ' locked';
                else if (insufficient) cls += ' insufficient';
                const safeName = displayName.replace(/"/g, '&quot;');
                let onclick = (!locked && !insufficient)
                    ? ` onclick="BookSystem.castPetSummon(${charId},'${skillKey}','${mk}','${safeName}',${have})"`
                    : '';
                const meta = locked
                    ? `<div class="pet-summon-lock-tag">Lv${row.unlockLv} 解鎖</div>`
                    : `<div class="pet-summon-meta${have < TOKEN_COST ? ' low' : ''}">${tokenName} ${have}/${TOKEN_COST}</div>`;
                return `<div class="${cls}"${onclick}>`
                    + `<div class="pet-summon-icon"><canvas class="pet-canvas" data-monster-id="${mk}" width="40" height="40"></canvas></div>`
                    + `<div class="pet-summon-name">${displayName}</div>`
                    + meta
                    + '</div>';
            }).join('');
            const petWarn = petFull
                ? '<div class="pet-summon-warn">寵物空間不足（' + pets.length + '/5），請先放生寵物</div>'
                : '';
            menu.innerHTML = '<div class="menu-title">🐉 寵物召喚 Lv.' + lv + '</div>'
                + '<div class="pet-summon-panel">'
                + '<div class="pet-summon-cost">每次消耗 <b>20 MP</b> 與 <b>20 個對應印記</b><br>技能 EXP 基礎 +20，每高 1 級差距 -5，最低 +5'
                + petWarn + '</div>'
                + '<div class="pet-summon-scroll"><div class="pet-summon-grid">' + (cards || '<div style="grid-column:1/-1;padding:10px;text-align:center;color:#6b5344;">此等級暫無可召喚清單</div>') + '</div></div>'
                + '</div>'
                + '<div class="menu-item" onclick="BookSystem.renderSkillsPage()">⬅️ 返回技能列表</div>';
            document.querySelectorAll('.pet-summon-grid .pet-canvas').forEach((canvas) => {
                if (canvas.dataset.monsterId) {
                    this.petAnimationManager.add(canvas, canvas.dataset.monsterId, 0.55, 'idle');
                }
            });
            this.petAnimationManager.start();
        },

        castPetSummon: async function(charId, skillKey, monsterKey, displayName, tokenHave) {
            const TOKEN_COST = 20;
            const pets = await this.fetchPets(charId);
            if (pets.length >= 5) return alert('寵物空間不足（最多 5 隻），請先放生寵物');
            if (Number(tokenHave) < TOKEN_COST) return alert(`印記不足，需要 ${TOKEN_COST} 個（目前 ${tokenHave || 0} 個）`);
            const mdb = window.MonsterDB || {};
            const petName = displayName || mdb[monsterKey]?.name || '此寵物';
            if (!(await confirmAsync(`確定要消耗 20 MP 與 20 個印記召喚「${petName}」嗎？`))) return;
            try {
                const res = await fetch(this.API_BASE + '/use-life-skill', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ charId, skillKey, summonMonsterKey: monsterKey }),
                });
                const data = await res.json();
                if (!data.success) return alert(data.message || '召喚失敗');
                if (window.player) {
                    window.player.hp = data.hp;
                    window.player.mp = data.mp;
                }
                const expGain = data.summon?.expGain;
                const summonedName = data.summon?.petName
                    || (data.message || '').split('\n')[0].replace(/^召喚成功：/, '').split('（')[0]
                    || petName;
                let msg = `召喚成功：${summonedName}`;
                if (expGain != null) msg += `\n技能 EXP +${expGain}`;
                if (data.leveledUp) msg += '\n技能升級了！';
                alert(msg);
                await this.loadPlayerInventoryFromServer();
                await this.renderSkillsPage();
            } catch (err) {
                alert('連線失敗');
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

        _getCharId: function() {
            const ud = JSON.parse(localStorage.getItem('game_user_data') || '{}');
            return ud.char_id || ud.id || null;
        },

        _defaultSettings: function() {
            return {
                bgm_volume: 5,
                sfx_volume: 5,
                party_invite: 'always',
                trade_invite: 'always',
                pvp_invite: 'ask',
                friend_invite: 'always',
                opening_camera: 'default',
                enemy_select_camera: 'on',
                battle_camera: 'default',
            };
        },

        _settingsSaveTimer: null,
        _settingsSavePromise: null,

        fetchPlayerSettings: async function() {
            const charId = this._getCharId();
            if (!charId) return this._defaultSettings();
            try {
                const res = await fetch(this.API_BASE + '/player-settings/' + charId);
                const data = await res.json();
                if (data.success && data.settings) {
                    window.PlayerSettings = data.settings;
                    if (typeof window.applyAudioVolumesFromSettings === 'function') {
                        window.applyAudioVolumesFromSettings(data.settings);
                    }
                    return data.settings;
                }
            } catch (e) {
                console.warn('[settings]', e);
            }
            return window.PlayerSettings || this._defaultSettings();
        },

        savePlayerSettings: async function(partial, opts = {}) {
            const charId = this._getCharId();
            if (!charId) {
                return { success: false, message: 'no charId' };
            }
            const cur = { ...(window.PlayerSettings || this._defaultSettings()), ...partial };
            window.PlayerSettings = cur;
            if (partial.bgm_volume != null && typeof window.setBgmVolume === 'function') {
                window.setBgmVolume(partial.bgm_volume);
            }
            if (partial.sfx_volume != null && typeof window.setSfxVolume === 'function') {
                window.setSfxVolume(partial.sfx_volume);
            }
            const doPost = async () => {
                try {
                    const payload = { charId, ...window.PlayerSettings };
                    const res = await fetch(this.API_BASE + '/player-settings', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload),
                    });
                    const data = await res.json().catch(() => null);
                    if (data?.success && data.settings) {
                        window.PlayerSettings = data.settings;
                    }
                    return data || { success: false };
                } catch (e) {
                    console.warn('[settings save]', e);
                    return { success: false, message: String(e && e.message || e) };
                }
            };
            clearTimeout(this._settingsSaveTimer);
            this._settingsSaveTimer = null;
            if (opts.immediate) {
                this._settingsSavePromise = doPost();
                return this._settingsSavePromise;
            }
            this._settingsSavePromise = new Promise((resolve) => {
                this._settingsSaveTimer = setTimeout(async () => {
                    this._settingsSaveTimer = null;
                    resolve(await doPost());
                }, 280);
            });
            return this._settingsSavePromise;
        },

        flushPlayerSettings: async function() {
            clearTimeout(this._settingsSaveTimer);
            this._settingsSaveTimer = null;
            // 返回時一律立即寫入 SQL（唔依賴 debounce 狀態）
            return this.savePlayerSettings({}, { immediate: true });
        },

        returnFromSettings: async function() {
            await this.flushPlayerSettings();
            this.renderMainMenu();
        },

        _settingsChoiceRow: function(label, key, options, current) {
            let html = '<div style="margin:8px 0 4px;font-size:12px;font-weight:bold;color:#5c4030;">' + label + '</div>';
            html += '<div style="display:flex;flex-wrap:wrap;gap:4px;">';
            options.forEach(function(opt) {
                const sel = current === opt.value;
                html += '<button type="button" onclick="BookSystem.onSettingChoice(\'' + key + '\',\'' + opt.value + '\')" ' +
                    'style="flex:1;min-width:72px;padding:5px 4px;font-size:11px;border-radius:6px;cursor:pointer;' +
                    (sel
                        ? 'background:#8a6f48;color:#fff;border:1px solid #5c4030;'
                        : 'background:#f5e6c4;color:#3d2514;border:1px solid #bdab8c;') +
                    '">' + opt.label + '</button>';
            });
            html += '</div>';
            return html;
        },

        onSettingChoice: function(key, value) {
            try { window.playUiClick?.() || window.playSfx?.('ui_click'); } catch (_) {}
            const patch = {};
            patch[key] = value;
            this.savePlayerSettings(patch);
            // 用本地 cache 重繪，避免 GET 蓋掉尚未寫入 DB 的變更
            this._renderSettingsFromLocal();
        },

        onSettingVolume: function(kind, value) {
            const n = parseInt(value, 10);
            const patch = {};
            if (kind === 'bgm') {
                patch.bgm_volume = n;
                if (typeof window.setBgmVolume === 'function') window.setBgmVolume(n);
            } else {
                patch.sfx_volume = n;
                if (typeof window.setSfxVolume === 'function') window.setSfxVolume(n);
                if (typeof window.playSfx === 'function') window.playSfx('ui_click');
            }
            const label = document.getElementById('settings-' + kind + '-val');
            if (label) label.textContent = String(n);
            this.savePlayerSettings(patch);
        },

        _renderSettingsFromLocal: function() {
            const s = { ...this._defaultSettings(), ...(window.PlayerSettings || {}) };
            this._paintSettingsPage(s);
        },

        _paintSettingsPage: function(s) {
            const menu = document.getElementById('parchment-menu');
            if (!menu) return;
            const inviteOpts = [
                { value: 'always', label: '總是答應' },
                { value: 'ask', label: '總是詢問' },
                { value: 'deny', label: '總是拒絕' },
            ];
            const camOpts = [
                { value: 'default', label: '默應' },
                { value: 'shot1', label: '分鏡1' },
                { value: 'shot2', label: '分鏡2' },
                { value: 'shot3', label: '分鏡3' },
            ];
            const onOffOpts = [
                { value: 'on', label: '開' },
                { value: 'off', label: '關' },
            ];
            let html = '<div class="menu-title">⚙️ 系統設定</div>';
            html += '<div style="max-height:420px;overflow-y:auto;padding:4px 2px 8px;">';
            html += '<div style="margin:6px 0;font-size:12px;font-weight:bold;color:#5c4030;">背景音樂 <span id="settings-bgm-val">' + s.bgm_volume + '</span>/10</div>';
            html += '<input type="range" min="0" max="10" step="1" value="' + s.bgm_volume + '" ' +
                'style="width:100%;accent-color:#8a6f48;" oninput="BookSystem.onSettingVolume(\'bgm\', this.value)">';
            html += '<div style="margin:10px 0 6px;font-size:12px;font-weight:bold;color:#5c4030;">遊戲聲效 <span id="settings-sfx-val">' + s.sfx_volume + '</span>/10</div>';
            html += '<input type="range" min="0" max="10" step="1" value="' + s.sfx_volume + '" ' +
                'style="width:100%;accent-color:#8a6f48;" oninput="BookSystem.onSettingVolume(\'sfx\', this.value)">';
            html += this._settingsChoiceRow('別人加入隊伍', 'party_invite', inviteOpts, s.party_invite);
            html += this._settingsChoiceRow('別人提出交易', 'trade_invite', inviteOpts, s.trade_invite);
            html += this._settingsChoiceRow('別人提出對戰', 'pvp_invite', inviteOpts, s.pvp_invite);
            html += this._settingsChoiceRow('別人加入好友', 'friend_invite', inviteOpts, s.friend_invite);
            html += this._settingsChoiceRow('開場動態鏡頭', 'opening_camera', camOpts, s.opening_camera);
            html += this._settingsChoiceRow('選敵分鏡', 'enemy_select_camera', onOffOpts, s.enemy_select_camera);
            html += this._settingsChoiceRow('戰鬥畫面鏡頭', 'battle_camera', camOpts, s.battle_camera);
            html += '</div>';
            html += '<div class="menu-item" style="margin-top:8px;" onclick="BookSystem.returnFromSettings()">⬅️ 返回</div>';
            menu.innerHTML = html;
        },

        renderSettingsPage: async function() {
            this.petAnimationManager.stop();
            const menu = document.getElementById('parchment-menu');
            menu.innerHTML = '<div class="menu-title">⚙️ 系統設定</div><div style="text-align:center;padding:16px;">載入中...</div>';
            const s = await this.fetchPlayerSettings();
            this._paintSettingsPage(s);
        },

        fetchFriends: async function() {
            const charId = this._getCharId();
            if (!charId) return { success: false, friends: [], count: 0, max: this.FRIEND_MAX };
            const res = await fetch(this.API_BASE + '/friends/' + charId);
            return res.json();
        },

        updateFriendUnreadBadge: function(total) {
            const n = Math.max(0, Number(total) || 0);
            this._friendUnreadTotal = n;
            const btn = document.getElementById('shortcut-book-btn');
            if (!btn) return;
            let badge = btn.querySelector('.friend-mail-badge');
            if (n <= 0) {
                if (badge) badge.remove();
                return;
            }
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'friend-mail-badge';
                btn.appendChild(badge);
            }
            badge.textContent = n > 99 ? '99+' : String(n);
        },

        refreshFriendUnreadTotal: async function(opts) {
            const notifyIfAny = !!(opts && opts.notifyIfAny);
            const charId = this._getCharId();
            if (!charId) {
                this.updateFriendUnreadBadge(0);
                return 0;
            }
            try {
                const data = await this.fetchFriends();
                if (!data.success) return this._friendUnreadTotal;
                const friends = data.friends || [];
                const total = friends.reduce((sum, f) => sum + (Number(f.unreadCount) || 0), 0);
                this.updateFriendUnreadBadge(total);
                if (notifyIfAny && total > 0) {
                    try {
                        const { addSystemChatMessage } = await import('./modules/chat.js');
                        addSystemChatMessage('你有 ' + total + ' 封未讀信件');
                    } catch (e) {
                        console.warn('[BookSystem] unread notify failed', e);
                    }
                }
                return total;
            } catch (err) {
                console.warn('[BookSystem] refreshFriendUnreadTotal failed', err);
                return this._friendUnreadTotal;
            }
        },

        renderFriendsPage: async function() {
            this.petAnimationManager.stop();
            this._activeChatFriendId = null;
            this._friendsView = 'list';
            const menu = document.getElementById('parchment-menu');
            menu.innerHTML = '<div class="menu-title">👥 我的好友</div><div style="text-align:center;padding:20px;">載入中...</div>';
            try {
                const data = await this.fetchFriends();
                if (!data.success) throw new Error(data.message || '載入失敗');
                this._friendsList = data.friends || [];
                const count = data.count ?? this._friendsList.length;
                const max = data.max ?? this.FRIEND_MAX;
                const unreadTotal = this._friendsList.reduce((sum, f) => sum + (Number(f.unreadCount) || 0), 0);
                this.updateFriendUnreadBadge(unreadTotal);
                let html = '<div class="menu-title">👥 我的好友 (' + count + '/' + max + ')</div>';
                if (this._friendsList.length === 0) {
                    html += '<div style="text-align:center;padding:16px;font-size:12px;color:#6b5344;">尚無好友<br>請在聊天室打 <b>action</b> 開啟指令功能加好友</div>';
                } else {
                    html += '<div class="friend-list-container">';
                    this._friendsList.forEach(f => {
                        const avStyle = this.getCharacterIconStyle(f.skin_id, 36);
                        const onlineCls = f.online ? 'on' : 'off';
                        const onlineTxt = f.online ? '在線' : '離線';
                        const unread = f.unreadCount > 0 ? '<span class="unread-badge">' + f.unreadCount + '</span>' : '';
                        html += '<div class="friend-card">' +
                            '<div class="friend-card-main" onclick="BookSystem.renderFriendChatPage(' + f.char_id + ')">' +
                                '<div class="friend-avatar" style="' + avStyle + '"></div>' +
                                '<div class="friend-info">' +
                                    '<div class="friend-name">' + (f.char_name || '未知') + unread + '</div>' +
                                    '<div class="friend-meta"><span class="online-dot ' + onlineCls + '"></span> ' + onlineTxt + ' · Lv.' + (f.level || 1) + '</div>' +
                                '</div>' +
                            '</div>' +
                            '<button class="friend-del-btn" onclick="event.stopPropagation();BookSystem.removeFriend(' + f.char_id + ')">刪除</button>' +
                        '</div>';
                    });
                    html += '</div>';
                }
                html += '<div class="menu-item" style="margin-top:8px;" onclick="BookSystem.renderMainMenu()">⬅️ 返回</div>';
                menu.innerHTML = html;
            } catch (err) {
                menu.innerHTML = '<div class="menu-title">👥 我的好友</div><div style="padding:16px;color:#a00;">' + err.message + '</div><div class="menu-item" onclick="BookSystem.renderMainMenu()">⬅️ 返回</div>';
            }
        },

        renderFriendChatPage: async function(friendCharId) {
            this.petAnimationManager.stop();
            this._activeChatFriendId = friendCharId;
            this._friendsView = 'chat';
            const charId = this._getCharId();
            const menu = document.getElementById('parchment-menu');
            const friend = (this._friendsList || []).find(f => f.char_id === friendCharId);
            const friendName = friend?.char_name || '好友';
            menu.innerHTML = '<div class="menu-title">💌 ' + friendName + '</div><div style="text-align:center;padding:20px;">載入信件...</div>';
            try {
                const res = await fetch(this.API_BASE + '/friends/messages?charId=' + charId + '&friendCharId=' + friendCharId);
                const data = await res.json();
                if (!data.success) throw new Error(data.message || '載入失敗');
                const avStyle = friend ? this.getCharacterIconStyle(friend.skin_id, 40) : '';
                const onlineCls = friend?.online ? 'on' : 'off';
                const onlineTxt = friend?.online ? '在線' : '離線';
                let html = '<div class="menu-title">💌 ' + friendName + '</div>';
                html += '<div class="friend-chat-header">' +
                    '<div class="friend-avatar" style="' + avStyle + '"></div>' +
                    '<div><div style="font-weight:bold;font-size:13px;">' + friendName + '</div>' +
                    '<div class="friend-meta"><span class="online-dot ' + onlineCls + '"></span> ' + onlineTxt + (friend ? ' · Lv.' + friend.level : '') + '</div></div>' +
                '</div>';
                html += '<div class="friend-chat-area" id="friend-chat-area">';
                const msgs = data.messages || [];
                if (msgs.length === 0) {
                    html += '<div style="text-align:center;color:#8a6f48;font-style:italic;">尚無信件，寫第一句吧～</div>';
                } else {
                    msgs.forEach(m => {
                        const isMe = m.from_char_id === charId;
                        html += '<div class="friend-msg ' + (isMe ? 'me' : 'them') + '">' +
                            '<div class="friend-msg-sender">' + (isMe ? '我' : friendName) + '</div>' +
                            '<div>' + String(m.body).replace(/</g, '&lt;') + '</div></div>';
                    });
                }
                html += '</div>';
                html += '<div class="friend-send-row">' +
                    '<input type="text" id="friend-msg-input" maxlength="100" placeholder="輸入信件內容..." onkeypress="if(event.key===\'Enter\')BookSystem.sendFriendMessage(' + friendCharId + ')">' +
                    '<button onclick="BookSystem.sendFriendMessage(' + friendCharId + ')">寄出</button>' +
                '</div>';
                html += '<div class="menu-item" style="margin-top:8px;" onclick="BookSystem.renderFriendsPage()">⬅️ 返回好友列表</div>';
                menu.innerHTML = html;
                const area = document.getElementById('friend-chat-area');
                if (area) area.scrollTop = area.scrollHeight;
                await this.refreshFriendUnreadTotal({ notifyIfAny: false });
            } catch (err) {
                menu.innerHTML = '<div class="menu-title">💌 ' + friendName + '</div><div style="padding:16px;color:#a00;">' + err.message + '</div><div class="menu-item" onclick="BookSystem.renderFriendsPage()">⬅️ 返回</div>';
            }
        },

        sendFriendMessage: async function(friendCharId) {
            const input = document.getElementById('friend-msg-input');
            const body = input ? input.value.trim() : '';
            if (!body) return;
            const fromCharId = this._getCharId();
            try {
                const res = await fetch(this.API_BASE + '/friends/send', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ fromCharId, toCharId: friendCharId, body }),
                });
                const data = await res.json();
                if (!data.success) {
                    alert(data.message || '寄信失敗');
                    return;
                }
                if (input) input.value = '';
                await this.renderFriendChatPage(friendCharId);
            } catch (err) {
                alert('寄信失敗：' + err.message);
            }
        },

        removeFriend: async function(friendCharId) {
            const friend = (this._friendsList || []).find(f => f.char_id === friendCharId);
            const friendName = friend?.char_name || '好友';
            if (!(await confirmAsync('確定刪除好友「' + friendName + '」？'))) return;
            const charId = this._getCharId();
            try {
                const res = await fetch(this.API_BASE + '/friends/remove', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ charId, friendCharId }),
                });
                const data = await res.json();
                if (!data.success) throw new Error(data.message || '刪除失敗');
                await this.renderFriendsPage();
            } catch (err) {
                alert('刪除失敗：' + err.message);
            }
        },

        onFriendMessageReceived: async function(data) {
            const overlay = document.getElementById('book-overlay');
            const bookOpen = !!(overlay && overlay.classList.contains('active'));
            if (bookOpen && this._friendsView === 'chat' && this._activeChatFriendId === data.fromCharId) {
                await this.renderFriendChatPage(data.fromCharId);
            } else if (bookOpen && this._friendsView === 'list') {
                await this.renderFriendsPage();
            } else {
                await this.refreshFriendUnreadTotal({ notifyIfAny: false });
            }
        },

        close: function() {
            this._friendsView = null;
            this._activeChatFriendId = null;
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
            if (window.TutorialSystem?.isActive?.()) {
                if (type === '人物狀態' && !window.TutorialSystem.allowGameAction('book_bp')) return;
                if (type === '登出回城' && !window.TutorialSystem.allowGameAction('book_logout')) return;
                const step = window.TutorialSystem.getStep();
                if (step === 'add_bp' && type !== '人物狀態') return;
                if (step === 'logout_town' && type !== '登出回城') return;
            }
            if (type === '人物狀態') this.showStatus('basic');
            else if (type === '裝備物品') this.renderInventoryPage();
            else if (type === '技能列表') this.renderSkillsPage();
            else if (type === '我的寵物') this.renderPetPage();
            else if (type === '摩拉商城') this.renderMoraShopPage();
            else if (type === '我的好友') this.renderFriendsPage();
            else if (type === '系統設定') this.renderSettingsPage();
            else if (type === '登出回城') {
                this.close();
                if (typeof window.returnToGameplay === 'function') {
                    window.returnToGameplay();
                } else if (typeof window.returnToLogin === 'function') {
                    window.returnToLogin();
                }
            } 
            else this.close();
        }
    };
}
initBookSystem();