import { config, botUsername } from './config.js';
import { generateCharName } from './name-generator.js';
import { defaultBpEle, pickBuildPreset, petMonsterForBot } from './build-presets.js';
import * as api from './api.js';
import { randomWalkableNear } from './collision.js';

export async function provisionBot(index, usedNames = new Set()) {
  const username = botUsername(index);
  const password = config.botPassword;
  const preset = pickBuildPreset(index);
  const charName = generateCharName(usedNames, index);
  const skin_id = index % 8;
  const { bp, ele } = defaultBpEle(preset);

  const reg = await api.register(username, password);
  if (!reg.ok) throw new Error(`register ${username}: ${reg.message}`);

  const check = await api.checkCharacter(username);
  if (!check.hasCharacter) {
    const created = await api.createCharacter(username, {
      name: charName,
      skin_id,
      bp,
      ele,
    });
    if (!created.ok) throw new Error(`create-character ${username}: ${created.data?.message}`);
  }

  const login = await api.login(username, password);
  if (!login.ok) throw new Error(`login ${username}: ${login.message}`);

  const charId = login.userData.char_id;
  const ability = await api.getAbility(charId);
  const spawn = randomWalkableNear(25, 25, 10);

  return {
    username,
    password,
    charId,
    charName: ability.ability?.char_name || charName,
    preset,
    preferredPetId: petMonsterForBot(index),
    skin_id: ability.ability?.skin_id ?? skin_id,
    gridX: spawn.gridX,
    gridY: spawn.gridY,
  };
}

export async function provisionAll(count, offset = config.botOffset) {
  const usedNames = new Set();
  const accounts = [];
  for (let i = 0; i < count; i++) {
    const index = offset + i;
    const acc = await provisionBot(index, usedNames);
    accounts.push(acc);
    console.log(`[provision] ${acc.username} → ${acc.charName} (${acc.preset})`);
  }
  return accounts;
}
