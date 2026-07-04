const SKILL_NAMES = {
  ml_v2_power_slash: '大斬',
  ml_v2_combo: '連擊',
  ml_v2_magic_wind: '風魔法',
  ml_v2_magic_fire: '火魔法',
  ml_recover: '治療術',
  life_mp_recovery: '回魔',
  life_axe_mastery: '斧精通',
};

function skillLabel(key) {
  return SKILL_NAMES[key] || key;
}

function pickVariant(bot, variants) {
  const arch = bot.memory?.self?.archetype || bot.memory?.personality || 'cautious';
  if ((arch === 'bold' || arch === 'grinder') && variants.bold) return variants.bold;
  if ((arch === 'explorer' || arch === 'wanderer') && variants.curious) return variants.curious;
  if (arch === 'cautious' && variants.cautious) return variants.cautious;
  return variants.default || variants.cautious;
}

export const templates = {
  goal(bot) {
    const hours = Math.floor((bot.memory?.totalPlayMs || 0) / 3_600_000);
    const ambition = bot.memory?.self?.ambition;
    const target = bot.targetFloor || bot.memory?.targetFloor || 2;
    if (ambition) {
      return pickVariant(bot, {
        default: ambition.slice(0, 28),
        bold: `${ambition}！衝！`,
        cautious: `慢慢嚟：${ambition}`,
      });
    }
    return pickVariant(bot, {
      default: `玩咗${hours}鐘，目標挑戰L${target}`,
      bold: `我要衝L${target}！而家L${bot.level}`,
      cautious: `慢慢嚟，目標L${target}就得`,
    });
  },

  levelUp(bot) {
    return `升級L${bot.level}！${bot.memory?.self?.ambition || '繼續變強'}`;
  },

  questRetreat(bot) {
    return pickVariant(bot, {
      default: '討伐中返村補血，印記留袋',
      cautious: '血唔夠先返村，任務印記唔賣',
    });
  },

  idle(bot) {
    const note = bot.memory?.self?.lifeLog?.slice(-1)[0]?.note;
    return note?.slice(0, 28) || pickVariant(bot, {
      default: '休息下先',
      social: '有冇人組隊？',
      wanderer: '村莊風景唔錯',
    });
  },

  learnedSkill(bot, ctx) {
    const name = skillLabel(ctx?.skillKey);
    return pickVariant(bot, {
      default: `學識${name}，下次迷宮試下`,
      bold: `${name}到手，準備開打`,
      curious: `新技能${name}，好期待`,
    });
  },

  afterLoss(bot) {
    const floor = bot.map004Level || 1;
    const deep = bot.memory?.deepestFloor || 1;
    return pickVariant(bot, {
      default: `L${floor}輸咗，最深去過L${deep}`,
      cautious: `L${floor}好難，下次小心啲`,
      bold: `輸一場唔緊要，再嚟`,
    });
  },

  newRecord(bot) {
    const f = bot._newFloorRecord || bot.memory?.deepestFloor || 1;
    return `第一次入到L${f}！紀錄刷新`;
  },

  lowHp(bot) {
    const hp = bot.hp ?? 0;
    return hp <= 0 ? '血歸零，快啲去醫院' : '血量低，補完先';
  },

  noGoldHeal(bot) {
    return '金幣唔夠補血，要賺錢先';
  },

  enterDungeon(bot) {
    const target = bot.targetFloor || 2;
    return pickVariant(bot, {
      default: `入迷宮，目標L${target}`,
      bold: `衝L${target}！`,
      cautious: `入迷宮，小心行事`,
    });
  },

  retreat(bot) {
    return pickVariant(bot, {
      default: '血唔夠，返村補下',
      cautious: '狀態差，先返村',
    });
  },

  clearFloor(bot) {
    return `L${bot.map004Level}再贏幾場就夠`;
  },
};

export function renderTemplate(event, bot, ctx = {}) {
  const fn = templates[event];
  if (!fn) return null;
  return fn(bot, ctx);
}
