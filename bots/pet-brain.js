import * as api from './api.js';
import { petMonsterIdNumber } from './build-presets.js';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function visitChiefForPet(bot) {
  const preferred = bot.preferredPetId;
  const targetMonsterId = petMonsterIdNumber(preferred);
  const petsRes = await api.getPets(bot.charId);
  const pets = petsRes.pets || [];

  const matching = targetMonsterId
    ? pets.filter((p) => Number(p.monster_id) === targetMonsterId)
    : [];

  if (matching.length === 0) {
    for (const p of pets) {
      if (Number(p.level || 1) < 2 && Number(p.monster_id) !== targetMonsterId) {
        await api.releasePet(bot.charId, p.pet_id);
      }
    }
    if (bot.socket?.connected && preferred) {
      bot.socket.emit('chat', { text: `/getpet ${preferred}` });
      await sleep(1500);
    }
  }

  await ensurePetActive(bot);
}

export async function ensurePetActive(bot) {
  const petsRes = await api.getPets(bot.charId);
  const pets = petsRes.pets || [];
  if (pets.length === 0) return null;

  const targetMonsterId = petMonsterIdNumber(bot.preferredPetId);
  let deployable = pets.filter((p) => Number(p.hp) > 0);
  if (targetMonsterId) {
    const preferred = deployable.filter((p) => Number(p.monster_id) === targetMonsterId);
    if (preferred.length) deployable = preferred;
  }

  const pick = deployable.sort((a, b) => (b.level || 1) - (a.level || 1))[0] || pets[0];
  if (!pick) return null;

  const active = pets.find((p) => p.is_active);
  if (!active || active.pet_id !== pick.pet_id) {
    const hp = Number(pick.hp);
    if (hp <= 0) {
      await api.hospitalHeal(bot.charId, 'pet');
    } else {
      await api.setActivePet(bot.charId, pick.pet_id);
    }
  }
  const refreshed = await api.getPets(bot.charId);
  const activePet = refreshed.pets?.find((p) => p.is_active) || pick;
  bot.hasPet = !!activePet;
  bot.activePetId = activePet?.pet_id ?? null;
  return activePet;
}

export async function ensurePet(bot) {
  const petsRes = await api.getPets(bot.charId);
  if ((petsRes.pets || []).length === 0) {
    bot.needsChiefVisit = true;
    return null;
  }
  return ensurePetActive(bot);
}

export async function releaseWeakPets(bot, keepPetId) {
  const petsRes = await api.getPets(bot.charId);
  for (const p of petsRes.pets || []) {
    if (p.pet_id !== keepPetId && Number(p.level || 1) < 2) {
      await api.releasePet(bot.charId, p.pet_id);
    }
  }
}
