document.addEventListener('DOMContentLoaded', () => {
    const petListContainer = document.getElementById('pet-list-container');
    const loadingMessage = document.getElementById('loading-message');
    const petCountBadge = document.getElementById('pet-count-badge');
    const detailPlaceholder = document.getElementById('pet-detail-placeholder');
    const detailContent = document.getElementById('pet-detail-content');

    const BS = () => window.BookSystem;
    const API_BASE = () => (BS() && BS().API_BASE) || '';

    let charId = null;
    let allPets = [];
    let selectedPetId = null;
    let activeTab = 'status';

    function getCharId() {
        const gameData = JSON.parse(localStorage.getItem('game_user_data') || 'null');
        if (gameData && (gameData.char_id || gameData.id)) {
            return gameData.char_id || gameData.id;
        }
        const legacy = JSON.parse(localStorage.getItem('userData') || 'null');
        if (legacy && legacy.char_id) return legacy.char_id;
        return null;
    }

    function computePetBP(pet) {
        const totalBP = 40 + (pet.level - 1) * 5;
        const growthRates = pet.bp || { vit: 20, str: 20, tgh: 20, agi: 20, mag: 20 };
        return {
            vit: Math.floor(totalBP * ((growthRates.vit || 0) / 100)),
            str: Math.floor(totalBP * ((growthRates.str || 0) / 100)),
            tgh: Math.floor(totalBP * ((growthRates.tgh || 0) / 100)),
            agi: Math.floor(totalBP * ((growthRates.agi || 0) / 100)),
            mag: Math.floor(totalBP * ((growthRates.mag || 0) / 100)),
        };
    }

    function getPetCombat(pet) {
        const bp = computePetBP(pet);
        return BS().calculateCombatStats(bp);
    }

    function escHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function startPetAnimations(root, animType) {
        const mgr = BS().petAnimationManager;
        mgr.stop();
        root.querySelectorAll('.pet-canvas').forEach(canvas => {
            mgr.add(canvas, canvas.dataset.monsterId, parseFloat(canvas.dataset.scale || '0.55'), animType);
        });
        mgr.start();
    }

    charId = getCharId();
    if (!charId) {
        loadingMessage.textContent = '錯誤：找不到玩家資料，請先登入遊戲。';
        loadingMessage.style.color = '#c0392b';
        petCountBadge.textContent = '未登入';
        return;
    }

    fetchAndRenderPets();

    function fetchAndRenderPets() {
        loadingMessage.style.display = 'block';
        loadingMessage.textContent = '正在連接寵物伺服器…';

        fetch(`${API_BASE()}/get-pets/${charId}`)
            .then(res => {
                if (!res.ok) throw new Error('伺服器回應異常 ' + res.status);
                return res.json();
            })
            .then(data => {
                loadingMessage.style.display = 'none';
                if (!data.success) throw new Error(data.message || '載入失敗');

                allPets = data.pets || [];
                petCountBadge.textContent = `${allPets.length} / 5 隻`;

                if (allPets.length === 0) {
                    petListContainer.innerHTML = '<div class="pets-empty-list">尚未擁有任何寵物<br><span style="font-size:11px;font-weight:normal;">在遊戲中捕捉或獲得魔物吧！</span></div>';
                    return;
                }

                if (selectedPetId && !allPets.find(p => p.pet_id === selectedPetId)) {
                    selectedPetId = null;
                }
                if (!selectedPetId) {
                    const active = allPets.find(p => p.is_active);
                    selectedPetId = active ? active.pet_id : allPets[0].pet_id;
                }

                renderPetList();
                renderPetDetail();
            })
            .catch(err => {
                console.error('Error fetching pets:', err);
                loadingMessage.style.display = 'block';
                loadingMessage.textContent = `載入失敗：${err.message}`;
                loadingMessage.style.color = '#c0392b';
                petCountBadge.textContent = '錯誤';
            });
    }

    function renderPetList() {
        petListContainer.innerHTML = allPets.map(pet => {
            const isActive = !!pet.is_active;
            const isDead = Number(pet.hp) <= 0;
            const isSelected = pet.pet_id === selectedPetId;
            const deployLabel = isActive ? '出戰中' : (isDead ? '力竭' : '休息中');
            const tagClass = isActive ? 'status-active' : (isDead ? 'status-dead' : 'status-resting');

            return `
                <div class="pet-card ${isActive ? 'active' : ''} ${isSelected ? 'selected' : ''}"
                     data-pet-id="${pet.pet_id}">
                    <div class="pet-image">
                        <canvas width="40" height="40" class="pet-canvas" data-monster-id="${escHtml(pet.monster_id)}" data-scale="0.45"></canvas>
                    </div>
                    <div class="pet-info">
                        <div class="pet-name">${escHtml(pet.pet_name)} <span class="pet-level">Lv.${pet.level}</span></div>
                        <div class="pet-status-tag ${tagClass}">${deployLabel}</div>
                    </div>
                </div>
            `;
        }).join('');

        petListContainer.querySelectorAll('.pet-card').forEach(card => {
            card.addEventListener('click', () => {
                selectedPetId = parseInt(card.dataset.petId, 10);
                activeTab = 'status';
                renderPetList();
                renderPetDetail();
            });
        });

        startPetAnimations(petListContainer, 'idle');
    }

    function renderPetDetail() {
        const pet = allPets.find(p => p.pet_id === selectedPetId);
        if (!pet) {
            detailPlaceholder.style.display = 'flex';
            detailContent.style.display = 'none';
            BS().petAnimationManager.stop();
            return;
        }

        detailPlaceholder.style.display = 'none';
        detailContent.style.display = 'block';

        const combat = getPetCombat(pet);
        const critRate = BS().computeBookCritRate(pet);
        const counterRate = BS().computeBookCounterRate(pet);
        const currentBP = computePetBP(pet);
        const expProg = BS().calcExpProgress(pet.level, pet.exp, true);
        const hpPer = Math.min(100, (pet.hp / combat.maxHp) * 100);
        const mpPer = Math.min(100, (pet.mp / combat.maxMp) * 100);
        const isActive = !!pet.is_active;
        const isDead = Number(pet.hp) <= 0;

        const attrMap = { vit: '體力', str: '力量', tgh: '強度', agi: '速度', mag: '魔法' };
        const bpRows = Object.keys(attrMap).map(key =>
            `<div class="stat-row"><span>${attrMap[key]}</span><span class="stat-val">${currentBP[key] || 0}</span></div>`
        ).join('');

        const growthRates = pet.bp || {};
        const bpPercentRows = Object.keys(attrMap).map(key => {
            const pct = growthRates[key] ?? 0;
            return `<div class="stat-row"><span>${attrMap[key]} 成長</span><span class="stat-val">${pct}%</span></div>`;
        }).join('');

        const cmds = Array.isArray(pet.ai_commands) ? pet.ai_commands.slice(0, 20) : [];
        while (cmds.length < 20) cmds.push('standby');
        const commandCards = cmds.map((cmd, idx) => {
            const meta = BS().getCommandCardMeta(cmd);
            return `<div class="command-card ${meta.cls}">
                <div class="command-slot">#${idx + 1}</div>
                <div class="command-name">${escHtml(meta.name)}</div>
                <div class="command-sub">${escHtml(meta.sub)}</div>
                ${meta.forced ? '<div class="command-force-tag">強制</div>' : ''}
            </div>`;
        }).join('');

        const deployBtn = isActive
            ? '<button class="btn-rest" id="deploy-btn" data-active="0">休息</button>'
            : `<button class="btn-active" id="deploy-btn" data-active="1" ${isDead ? 'disabled' : ''}>${isDead ? '無法出戰' : '出戰'}</button>`;

        const creatorLine = pet.creator_name
            ? `<div class="pets-detail-sub">🧬 創造者：${escHtml(pet.creator_name)}</div>`
            : '';

        detailContent.innerHTML = `
            <div class="pets-detail-header">
                <div class="pets-detail-avatar">
                    <canvas width="80" height="80" class="pet-canvas" data-monster-id="${escHtml(pet.monster_id)}" data-scale="0.7"></canvas>
                </div>
                <div class="pets-detail-title-block">
                    <h2 class="pets-detail-name">${escHtml(pet.pet_name)} <span style="color:#d35400;font-size:14px;">Lv.${pet.level}</span></h2>
                    <div class="pets-detail-sub">#${pet.pet_id} · ${escHtml(pet.monster_id)}</div>
                    ${creatorLine}
                    <div class="pets-detail-actions-top">
                        ${deployBtn}
                    </div>
                </div>
            </div>

            <div class="tab-box">
                <button class="tab-btn ${activeTab === 'status' ? 'active' : ''}" data-tab="status">狀態</button>
                <button class="tab-btn ${activeTab === 'detail' ? 'active' : ''}" data-tab="detail">詳細</button>
                <button class="tab-btn ${activeTab === 'commands' ? 'active' : ''}" data-tab="commands">指令盤</button>
            </div>

            <div class="pets-tab-content ${activeTab === 'status' ? 'active' : ''}" data-panel="status">
                <div class="profile-box">
                    <div class="info-box" style="flex:1;">
                        <div class="bar-container">
                            <div class="bar-text">${pet.hp} / ${combat.maxHp}</div>
                            <div class="bar-fill hp-bg" style="width:${hpPer}%"></div>
                        </div>
                        <div class="bar-container" style="margin-top:6px;">
                            <div class="bar-text">${pet.mp} / ${combat.maxMp}</div>
                            <div class="bar-fill mp-bg" style="width:${mpPer}%"></div>
                        </div>
                    </div>
                </div>
                <div style="font-size:10px;font-weight:bold;display:flex;justify-content:space-between;margin:6px 0 2px;color:#5c4731;">
                    <span>EXP</span><span>${expProg.current} / ${expProg.span}（還差 ${expProg.remaining}）</span>
                </div>
                <div class="exp-bar"><div class="exp-fill" style="width:${expProg.percent}%"></div></div>

                <div class="pets-stats-grid">
                    <div class="pets-stat-card">
                        <div class="stat-section">核心戰鬥</div>
                        <div class="stat-row"><span>攻擊 ATK</span><span class="stat-val">${combat.atk}</span></div>
                        <div class="stat-row"><span>防禦 DEF</span><span class="stat-val">${combat.def}</span></div>
                        <div class="stat-row"><span>敏捷 AGI</span><span class="stat-val">${combat.agi}</span></div>
                    </div>
                    <div class="pets-stat-card">
                        <div class="stat-section">配點數值 (BP)</div>
                        ${bpRows}
                    </div>
                </div>
            </div>

            <div class="pets-tab-content ${activeTab === 'detail' ? 'active' : ''}" data-panel="detail">
                <div class="detail-panel">
                    <div class="stat-section">進階戰鬥屬性</div>
                    <div class="stat-row"><span>保底傷害</span><span class="stat-val">${combat.minDmg}</span></div>
                    <div class="stat-row"><span>攻擊命中</span><span class="stat-val">${combat.hitVsRef}%</span></div>
                    <div class="stat-row"><span>被物理命中</span><span class="stat-val">${combat.beHitVsRef}%</span></div>
                    <div class="stat-row"><span>物理閃避</span><span class="stat-val">${combat.dodgeVsRef}%</span></div>
                    <div class="stat-row"><span>暴擊率</span><span class="stat-val">${critRate}%</span></div>
                    <div class="stat-row"><span>反擊率</span><span class="stat-val">${counterRate}%</span></div>
                    <div class="detail-hint">寵物沿用戰鬥系統基礎值：暴擊/反擊 5%。</div>
                </div>
                <div class="detail-panel" style="margin-top:10px;">
                    <div class="stat-section">成長比例分配</div>
                    ${bpPercentRows}
                    <div class="detail-hint">總 BP 隨等級成長：40 + (Lv-1)×5</div>
                </div>
            </div>

            <div class="pets-tab-content ${activeTab === 'commands' ? 'active' : ''}" data-panel="commands">
                <div style="font-size:12px;font-weight:bold;color:#2b1a0a;text-align:center;margin-bottom:8px;">
                    ${escHtml(pet.pet_name)} · 20 格 AI 指令
                </div>
                <div class="pets-command-scroll">
                    <div class="command-grid">${commandCards}</div>
                </div>
                <div class="command-legend">
                    <span class="command-legend-item legend-atk">攻擊</span>
                    <span class="command-legend-item legend-def">防禦</span>
                    <span class="command-legend-item legend-standby">待機</span>
                    <span class="command-legend-item legend-tech">鬥技</span>
                    <span class="command-legend-item legend-magic">魔法</span>
                </div>
                <div class="detail-hint">指令盤為戰鬥 AI 用，遊戲內可使用道具調整。</div>
            </div>
        `;

        detailContent.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                activeTab = btn.dataset.tab;
                renderPetDetail();
            });
        });

        const deployBtn = document.getElementById('deploy-btn');
        if (deployBtn) {
            deployBtn.addEventListener('click', e => {
                e.stopPropagation();
                handleDeployPet(parseInt(deployBtn.dataset.active, 10) === 1);
            });
        }

        startPetAnimations(detailContent, 'run');
    }

    function handleDeployPet(shouldActivate) {
        const pet = allPets.find(p => p.pet_id === selectedPetId);
        if (!pet) return;

        const deployBtn = document.getElementById('deploy-btn');
        if (deployBtn) deployBtn.disabled = true;

        const body = shouldActivate
            ? { charId, petId: pet.pet_id, isActive: true }
            : { charId, petId: pet.pet_id, isActive: false };

        fetch(`${API_BASE()}/update-pet-status`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        })
            .then(res => res.json())
            .then(data => {
                if (!data.success) throw new Error(data.message || '操作失敗');
                fetchAndRenderPets();
            })
            .catch(err => {
                alert(`操作失敗：${err.message}`);
                if (deployBtn) deployBtn.disabled = false;
            });
    }
});
