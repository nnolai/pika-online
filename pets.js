document.addEventListener('DOMContentLoaded', () => {
    const petListContainer = document.getElementById('pet-list-container');
    const loadingMessage = document.getElementById('loading-message');

    const userData = JSON.parse(localStorage.getItem('userData'));
    if (!userData || !userData.char_id) {
        loadingMessage.textContent = '錯誤：找不到玩家資料。請先登入。';
        loadingMessage.style.color = 'red';
        return;
    }

    const { char_id } = userData;

    function fetchAndRenderPets() {
        loadingMessage.style.display = 'block';
        loadingMessage.textContent = '正在載入寵物資料...';

        fetch(`/get-pets?char_id=${char_id}`)
            .then(response => {
                if (!response.ok) throw new Error('Network response was not ok ' + response.statusText);
                return response.json();
            })
            .then(data => {
                loadingMessage.style.display = 'none';
                if (data.success && data.pets.length > 0) {
                    renderPets(data.pets);
                } else if (data.success) {
                    petListContainer.innerHTML = '<p>你目前沒有任何寵物。在遊戲中輸入 /getpet [monster_id] 來獲得一隻！</p>';
                } else {
                    throw new Error(data.message || 'Failed to load pets.');
                }
            })
            .catch(error => {
                console.error('Error fetching pets:', error);
                loadingMessage.textContent = `載入失敗：${error.message}`;
                loadingMessage.style.color = 'red';
            });
    }

    function renderPets(pets) {
        petListContainer.innerHTML = '';
        pets.forEach(pet => {
            const petCard = document.createElement('div');
            petCard.className = 'pet-card';
            if (pet.is_active) {
                petCard.style.borderColor = 'gold';
                petCard.style.borderWidth = '2px';
            }

            const nickname = pet.nickname ? `<h3>${pet.nickname} (${pet.monster_id})</h3>` : `<h3>${pet.monster_id}</h3>`;
            const bp_stats = `<p><b>BP:</b> 體:${pet.bp_vit}|力:${pet.bp_str}|強:${pet.bp_tgh}|速:${pet.bp_agi}|魔:${pet.bp_mag}</p>`;
            
            const actionButton = pet.is_active
                ? '<button class="set-active-btn" data-pet-id="0">解除出戰</button>'
                : `<button class="set-active-btn" data-pet-id="${pet.pet_id}">設為出戰</button>`;

            petCard.innerHTML = `
                <div class="pet-info">
                    ${nickname}
                    <div class="pet-stats">
                        <p>ID: ${pet.pet_id} | 等級: ${pet.level} (EXP: ${pet.exp})</p>
                        ${bp_stats}
                    </div>
                    <div class="pet-deck">
                        <p><b>指令牌組:</b> ${pet.command_deck.length} 張</p>
                    </div>
                </div>
                <div class="pet-actions">
                    ${actionButton}
                </div>
            `;

            petListContainer.appendChild(petCard);
        });

        // Add event listeners to the new buttons
        document.querySelectorAll('.set-active-btn').forEach(button => {
            button.addEventListener('click', handleSetActivePet);
        });
    }

    function handleSetActivePet(event) {
        const petId = event.target.dataset.petId;
        
        // Disable all buttons to prevent double-clicking
        document.querySelectorAll('.set-active-btn').forEach(btn => btn.disabled = true);

        fetch('/set-active-pet', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                char_id: char_id, 
                pet_id: parseInt(petId, 10) // Send 0 to deactivate
            }),
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Refresh the pet list to show the change
                fetchAndRenderPets();
            } else {
                throw new Error(data.message || '操作失敗');
            }
        })
        .catch(error => {
            console.error('Error setting active pet:', error);
            alert(`操作失敗: ${error.message}`);
            // Re-enable buttons on failure
            document.querySelectorAll('.set-active-btn').forEach(btn => btn.disabled = false);
        });
    }

    // Initial load
    fetchAndRenderPets();
});
