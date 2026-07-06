import { config } from './config.js';

async function request(path, options = {}, retries = 3, delay = 1000) {
  const url = `${config.serverUrl}${path}`;
  const fetchOpts = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  };
  if (config.tlsInsecure && url.startsWith('https:')) {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  }

  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, fetchOpts);
      const data = await res.json().catch(() => ({}));
      return { res, data };
    } catch (error) {
      if (i < retries - 1) {
        console.warn(`[API] Fetch failed for ${url}, retrying in ${delay / 1000}s... (attempt ${i + 1}/${retries})`, error.message);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        throw error; // Re-throw the error if all retries fail
      }
    }
  }
}

export async function register(username, password) {
  const { res, data } = await request('/register', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  if (res.ok || data.message?.includes('已存在')) return { ok: true, exists: !res.ok };
  return { ok: false, message: data.message };
}

export async function login(user, pass) {
  const { res, data } = await request('/login', {
    method: 'POST',
    body: JSON.stringify({ user, pass }),
  });
  if (!res.ok) return { ok: false, message: data.message };
  return { ok: true, userData: data.userData };
}

export async function checkCharacter(username) {
  const { data } = await request('/check-character', {
    method: 'POST',
    body: JSON.stringify({ username }),
  });
  return data;
}

export async function createCharacter(username, charData) {
  const { res, data } = await request('/create-character', {
    method: 'POST',
    body: JSON.stringify({ username, charData }),
  });
  return { ok: res.ok && data.success, data };
}

export async function getAbility(charId) {
  const { data } = await request(`/get-ability/${charId}`);
  return data;
}

export async function getPets(charId) {
  const { data } = await request(`/get-pets/${charId}`);
  return data;
}

export async function getSkills(charId) {
  const { data } = await request(`/get-skills/${charId}`);
  return data;
}

export async function getInventory(username) {
  const { data } = await request(`/get-inventory?username=${encodeURIComponent(username)}`);
  return data;
}

export async function hospitalHeal(charId, healType, opts = {}) {
  const { res, data } = await request('/hospital-heal', {
    method: 'POST',
    body: JSON.stringify({ charId, healType, ...opts }),
  });
  return { ok: res.ok && data.success, data };
}

export async function shopBuy(charId, username, itemId, price, quantity = 1) {
  const { res, data } = await request('/shop-buy', {
    method: 'POST',
    body: JSON.stringify({ charId, username, itemId, price, quantity }),
  });
  return { ok: res.ok && data.success, data };
}

export async function shopSell(username, instanceId, quantity) {
  const { res, data } = await request('/shop-sell', {
    method: 'POST',
    body: JSON.stringify({ username, instanceId, quantity }),
  });
  return { ok: res.ok && data.success, data };
}

export async function guardWaterStatus(charId, username) {
  const { data } = await request(
    `/guard-water-status?charId=${charId}&username=${encodeURIComponent(username)}`,
  );
  return data;
}

export async function guardWaterDeliver(charId, username, questKey) {
  const { res, data } = await request('/guard-water-deliver', {
    method: 'POST',
    body: JSON.stringify({ charId, username, questKey }),
  });
  return { ok: res.ok && data.success, data };
}

export async function adventurerRegister(charId, username) {
  const { res, data } = await request('/adventurer-register', {
    method: 'POST',
    body: JSON.stringify({ charId, username }),
  });
  return { ok: res.ok && data.success, data };
}

export async function adventureQuestStatus(charId, username) {
  const { data } = await request(
    `/adventure-quest-status?charId=${charId}&username=${encodeURIComponent(username)}`,
  );
  return data;
}

export async function adventureQuestTurnin(charId, username, questKey) {
  const { res, data } = await request('/adventure-quest-turnin', {
    method: 'POST',
    body: JSON.stringify({ charId, username, questKey }),
  });
  return { ok: res.ok && data.success, data };
}

export async function shopSkills(charId, shop) {
  const { data } = await request(`/shop-skills/${charId}?shop=${shop}`);
  return data;
}

export async function learnSkill(charId, skillKey, shopType) {
  const { res, data } = await request('/learn-skill', {
    method: 'POST',
    body: JSON.stringify({ charId, skillKey, shopType }),
  });
  return { ok: res.ok && data.success, data };
}

export async function addPoint(charId, attr) {
  const { res, data } = await request('/add-point', {
    method: 'POST',
    body: JSON.stringify({ charId, attr }),
  });
  return { ok: res.ok && data.success, data };
}

export async function setActivePet(char_id, pet_id) {
  const { res, data } = await request('/set-active-pet', {
    method: 'POST',
    body: JSON.stringify({ char_id, pet_id }),
  });
  return { ok: res.ok && data.success, data };
}

export async function releasePet(charId, petId) {
  const { res, data } = await request('/release-pet', {
    method: 'POST',
    body: JSON.stringify({ charId, petId }),
  });
  return { ok: res.ok && data.success, data };
}

export async function equipItem(charId, instanceId, slotId = 22) {
  const { res, data } = await request('/equip-item', {
    method: 'POST',
    body: JSON.stringify({ charId, instanceId, slotId }),
  });
  return { ok: res.ok && data.success, data };
}

export async function updateBattleResult(payload) {
  const { res, data } = await request('/update-battle-result', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return { ok: res.ok && data.success, data };
}

export async function usePetCommandItem(charId, username, instanceId, petId, slotIndex) {
  const { res, data } = await request('/use-pet-command-item', {
    method: 'POST',
    body: JSON.stringify({ username, charId, instanceId, petId, slotIndex }),
  });
  return { ok: res.ok && data.success, data };
}
