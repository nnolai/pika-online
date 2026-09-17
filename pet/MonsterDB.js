// pika-online/pet/MonsterDB.js
// 唯一怪物資料來源（Node CommonJS；browser 經 MonsterDB.mjs 載入）
// Variant rows: node scripts/generate-monster-variants.js

const GOBLIN_COMBAT_TRAIT = {
  actionWeights: [
    { type: 'skill', skillKey: 'ml_v2_combo', level: 1, weight: 0.20 },
    { type: 'attack', weight: 0.30 },
    { type: 'defense', weight: 0.30 },
    { type: 'skip', weight: 0.20 },
  ],
};

const MonsterDB = {
  "monster_001": {
    "id": "001",
    "name": "國度哥布林",
    "race": "人型",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 25,
      "s": 30,
      "t": 20,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_002": {
    "id": "002",
    "name": "妖嬈曼陀羅",
    "race": "植物",
    "attributes": {
      "water": 8,
      "fire": 2
    },
    "bp": {
      "v": 25,
      "s": 10,
      "t": 20,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_003": {
    "id": "003",
    "name": "紅帽哥布林",
    "race": "人型",
    "attributes": {
      "fire": 8,
      "wind": 2
    },
    "bp": {
      "v": 22,
      "s": 35,
      "t": 18,
      "q": 22,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_004": {
    "id": "004",
    "name": "失落士兵",
    "race": "人型",
    "attributes": {
      "water": 6,
      "fire": 4
    },
    "bp": {
      "v": 30,
      "s": 25,
      "t": 30,
      "q": 15,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_005": {
    "id": "005",
    "name": "荒野盜賊",
    "race": "人型",
    "attributes": {
      "wind": 9,
      "earth": 1
    },
    "bp": {
      "v": 20,
      "s": 28,
      "t": 15,
      "q": 35,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_006": {
    "id": "006",
    "name": "守護騎士",
    "race": "人型",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 35,
      "s": 20,
      "t": 35,
      "q": 10,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_007": {
    "id": "007",
    "name": "影子武士",
    "race": "人型",
    "attributes": {
      "wind": 5,
      "water": 5
    },
    "bp": {
      "v": 18,
      "s": 32,
      "t": 12,
      "q": 38,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_008": {
    "id": "008",
    "name": "異教徒",
    "race": "人型",
    "attributes": {
      "fire": 3,
      "magic": 7
    },
    "bp": {
      "v": 15,
      "s": 10,
      "t": 15,
      "q": 20,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_009": {
    "id": "009",
    "name": "蠻族鬥士",
    "race": "人型",
    "attributes": {
      "earth": 5,
      "fire": 5
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 15,
      "q": 10,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_010": {
    "id": "010",
    "name": "吟遊詩人",
    "race": "人型",
    "attributes": {
      "water": 7,
      "wind": 3
    },
    "bp": {
      "v": 25,
      "s": 15,
      "t": 20,
      "q": 25,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_011": {
    "id": "011",
    "name": "神官護衛",
    "race": "人型",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 28,
      "s": 22,
      "t": 28,
      "q": 17,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_012": {
    "id": "012",
    "name": "枯木衛兵",
    "race": "植物",
    "attributes": {
      "earth": 9,
      "wind": 1
    },
    "bp": {
      "v": 45,
      "s": 25,
      "t": 30,
      "q": 5,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_013": {
    "id": "013",
    "name": "烈焰食人花",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 30,
      "s": 35,
      "t": 15,
      "q": 20,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_014": {
    "id": "014",
    "name": "劇毒磨菇",
    "race": "植物",
    "attributes": {
      "earth": 6,
      "water": 4
    },
    "bp": {
      "v": 35,
      "s": 10,
      "t": 25,
      "q": 10,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_015": {
    "id": "015",
    "name": "翠綠豌豆 shooter",
    "race": "植物",
    "attributes": {
      "wind": 3,
      "earth": 7
    },
    "bp": {
      "v": 20,
      "s": 30,
      "t": 15,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_016": {
    "id": "016",
    "name": "寒冰苔蘚",
    "race": "植物",
    "attributes": {
      "water": 9,
      "earth": 1
    },
    "bp": {
      "v": 38,
      "s": 12,
      "t": 35,
      "q": 8,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_017": {
    "id": "017",
    "name": "陽光向日葵",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 22,
      "s": 25,
      "t": 15,
      "q": 18,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_018": {
    "id": "018",
    "name": "迷幻大王花",
    "race": "植物",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 28,
      "s": 8,
      "t": 18,
      "q": 12,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_019": {
    "id": "019",
    "name": "荊棘藤蔓",
    "race": "植物",
    "attributes": {
      "earth": 9,
      "water": 1
    },
    "bp": {
      "v": 32,
      "s": 28,
      "t": 28,
      "q": 12,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_020": {
    "id": "020",
    "name": "浮空蒲公英",
    "race": "植物",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 15,
      "s": 20,
      "t": 10,
      "q": 45,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_021": {
    "id": "021",
    "name": "虎紋大黃蜂",
    "race": "昆蟲",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 15,
      "s": 35,
      "t": 10,
      "q": 45,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_022": {
    "id": "022",
    "name": "鎧甲獨角仙",
    "race": "昆蟲",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 35,
      "s": 30,
      "t": 40,
      "q": 5,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_023": {
    "id": "023",
    "name": "鐮刀螳螂",
    "race": "昆蟲",
    "attributes": {
      "wind": 6,
      "earth": 4
    },
    "bp": {
      "v": 20,
      "s": 42,
      "t": 15,
      "q": 33,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_024": {
    "id": "024",
    "name": "冰晶蟬",
    "race": "昆蟲",
    "attributes": {
      "water": 9,
      "wind": 1
    },
    "bp": {
      "v": 18,
      "s": 12,
      "t": 15,
      "q": 25,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_025": {
    "id": "025",
    "name": "噴火蟻",
    "race": "昆蟲",
    "attributes": {
      "fire": 9,
      "earth": 1
    },
    "bp": {
      "v": 25,
      "s": 38,
      "t": 20,
      "q": 22,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_026": {
    "id": "026",
    "name": "幻紫蝴蝶",
    "race": "昆蟲",
    "attributes": {
      "water": 4,
      "wind": 6
    },
    "bp": {
      "v": 15,
      "s": 5,
      "t": 10,
      "q": 30,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_027": {
    "id": "027",
    "name": "劇毒蠍子",
    "race": "昆蟲",
    "attributes": {
      "earth": 7,
      "fire": 3
    },
    "bp": {
      "v": 30,
      "s": 33,
      "t": 30,
      "q": 12,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_028": {
    "id": "028",
    "name": "跳躍蝗蟲",
    "race": "昆蟲",
    "attributes": {
      "wind": 9,
      "water": 1
    },
    "bp": {
      "v": 22,
      "s": 28,
      "t": 15,
      "q": 40,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_029": {
    "id": "029",
    "name": "潛水龍蝨",
    "race": "昆蟲",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 28,
      "s": 25,
      "t": 25,
      "q": 22,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_030": {
    "id": "030",
    "name": "金屬甲蟲",
    "race": "昆蟲",
    "attributes": {
      "earth": 5,
      "fire": 5
    },
    "bp": {
      "v": 32,
      "s": 32,
      "t": 35,
      "q": 11,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_031": {
    "id": "031",
    "name": "狂暴灰熊",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "fire": 2
    },
    "bp": {
      "v": 42,
      "s": 38,
      "t": 20,
      "q": 10,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_032": {
    "id": "032",
    "name": "疾風之狼",
    "race": "野獸",
    "attributes": {
      "wind": 9,
      "water": 1
    },
    "bp": {
      "v": 25,
      "s": 32,
      "t": 15,
      "q": 38,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_033": {
    "id": "033",
    "name": "雪地白狐",
    "race": "野獸",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 22,
      "s": 15,
      "t": 15,
      "q": 28,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_034": {
    "id": "034",
    "name": "劍齒虎",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 30,
      "s": 45,
      "t": 18,
      "q": 17,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_035": {
    "id": "035",
    "name": "鋼鐵野豬",
    "race": "野獸",
    "attributes": {
      "earth": 9,
      "water": 1
    },
    "bp": {
      "v": 48,
      "s": 30,
      "t": 35,
      "q": 7,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_036": {
    "id": "036",
    "name": "幻影豹",
    "race": "野獸",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 20,
      "s": 35,
      "t": 12,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_037": {
    "id": "037",
    "name": "熔岩犬",
    "race": "野獸",
    "attributes": {
      "fire": 9,
      "earth": 1
    },
    "bp": {
      "v": 32,
      "s": 35,
      "t": 25,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_038": {
    "id": "038",
    "name": "潮汐海豹",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 45,
      "s": 15,
      "t": 25,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_039": {
    "id": "039",
    "name": "雷鳴金剛",
    "race": "野獸",
    "attributes": {
      "wind": 5,
      "fire": 5
    },
    "bp": {
      "v": 35,
      "s": 40,
      "t": 20,
      "q": 15,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_040": {
    "id": "040",
    "name": "智慧之猿",
    "race": "野獸",
    "attributes": {
      "earth": 4,
      "water": 6
    },
    "bp": {
      "v": 28,
      "s": 20,
      "t": 20,
      "q": 22,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_041": {
    "id": "041",
    "name": "地穴幼龍",
    "race": "龍",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 40,
      "s": 35,
      "t": 35,
      "q": 15,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_042": {
    "id": "042",
    "name": "噴火飛龍",
    "race": "龍",
    "attributes": {
      "fire": 9,
      "wind": 1
    },
    "bp": {
      "v": 35,
      "s": 40,
      "t": 25,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_043": {
    "id": "043",
    "name": "深海巨龍",
    "race": "龍",
    "attributes": {
      "water": 9,
      "earth": 1
    },
    "bp": {
      "v": 45,
      "s": 30,
      "t": 30,
      "q": 15,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_044": {
    "id": "044",
    "name": "雲端神龍",
    "race": "龍",
    "attributes": {
      "wind": 9,
      "water": 1
    },
    "bp": {
      "v": 30,
      "s": 25,
      "t": 25,
      "q": 40,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_045": {
    "id": "045",
    "name": "鋼鐵機械龍",
    "race": "龍",
    "attributes": {
      "earth": 5,
      "fire": 5
    },
    "bp": {
      "v": 42,
      "s": 42,
      "t": 45,
      "q": 10,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_046": {
    "id": "046",
    "name": "翡翠幼龍",
    "race": "龍",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 38,
      "s": 32,
      "t": 32,
      "q": 20,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_047": {
    "id": "047",
    "name": "烈陽龍",
    "race": "龍",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 35,
      "s": 45,
      "t": 20,
      "q": 20,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_048": {
    "id": "048",
    "name": "冰霜之翼",
    "race": "龍",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 32,
      "s": 30,
      "t": 25,
      "q": 25,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_049": {
    "id": "049",
    "name": "暴風龍",
    "race": "龍",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 28,
      "s": 38,
      "t": 20,
      "q": 35,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_050": {
    "id": "050",
    "name": "混沌龍",
    "race": "龍",
    "attributes": {
      "earth": 2,
      "water": 2,
      "fire": 3,
      "wind": 3
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 40,
      "q": 10,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_051": {
    "id": "051",
    "name": "妖草曼陀羅",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "water": 2
    },
    "bp": {
      "v": 25,
      "s": 15,
      "t": 20,
      "q": 15,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_052": {
    "id": "052",
    "name": "幻影狼",
    "race": "野獸",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 20,
      "s": 35,
      "t": 12,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_053": {
    "id": "053",
    "name": "潮汐浪狗",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 20,
      "s": 40,
      "t": 25,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_054": {
    "id": "054",
    "name": "黃金飛龍",
    "race": "龍",
    "attributes": {
      "fire": 1,
      "wind": 9
    },
    "bp": {
      "v": 35,
      "s": 40,
      "t": 35,
      "q": 35,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_055": {
    "id": "055",
    "name": "機械飛龍",
    "race": "龍",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 40,
      "q": 40,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "monster_056": {
    "id": "051",
    "name": "新手妖草",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "water": 2
    },
    "bp": {
      "v": 25,
      "s": 15,
      "t": 20,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.000139,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.002778,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.001111,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.000278,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.000139,
        "qty": 1
      }
    ]
  },
  "itemboss_301": {
    "id": "012",
    "name": "枯枝原木樹妖",
    "race": "植物",
    "attributes": {
      "earth": 9,
      "wind": 1
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 6,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 301,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_311": {
    "id": "013",
    "name": "銅礦石食人花",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 7,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 311,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_321": {
    "id": "031",
    "name": "雜色獸皮掌熊",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "fire": 2
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 6,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 321,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_331": {
    "id": "010",
    "name": "粗麻線天風織者",
    "race": "人型",
    "attributes": {
      "water": 7,
      "wind": 3
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 10,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 331,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_302": {
    "id": "112",
    "name": "青藤松脂木妖",
    "race": "植物",
    "attributes": {
      "earth": 7,
      "wind": 3
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 6,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 302,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_312": {
    "id": "113",
    "name": "熔鐵礦脈花王",
    "race": "植物",
    "attributes": {
      "fire": 8,
      "earth": 2
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 7,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 312,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_322": {
    "id": "114",
    "name": "蒼影灰狼皮王",
    "race": "野獸",
    "attributes": {
      "earth": 6,
      "fire": 4
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 6,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 322,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_332": {
    "id": "115",
    "name": "潮音棉紗織者",
    "race": "人型",
    "attributes": {
      "water": 6,
      "wind": 4
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 10,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 332,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_303": {
    "id": "116",
    "name": "橡紋古木妖",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 6,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 303,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_313": {
    "id": "117",
    "name": "錫脈礦花王",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "earth": 3
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 7,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 313,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_323": {
    "id": "118",
    "name": "野豬硬皮王",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "fire": 3
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 6,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 323,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_333": {
    "id": "119",
    "name": "亞麻紡線織者",
    "race": "人型",
    "attributes": {
      "water": 5,
      "wind": 5
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 10,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 333,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_304": {
    "id": "120",
    "name": "楓香木妖",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 6,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 304,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_314": {
    "id": "121",
    "name": "銀脈礦花王",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "earth": 3
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 7,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 314,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_324": {
    "id": "122",
    "name": "棕熊厚皮王",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "fire": 3
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 6,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 324,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_334": {
    "id": "123",
    "name": "絹絲織者",
    "race": "人型",
    "attributes": {
      "water": 5,
      "wind": 5
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 10,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 334,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_305": {
    "id": "124",
    "name": "杉心木妖",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 6,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 305,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_315": {
    "id": "125",
    "name": "金脈礦花王",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "earth": 3
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 7,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 315,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_325": {
    "id": "126",
    "name": "雪狐柔皮王",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "fire": 3
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 6,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 325,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_335": {
    "id": "127",
    "name": "銀紋絲織者",
    "race": "人型",
    "attributes": {
      "water": 5,
      "wind": 5
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 10,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 335,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_306": {
    "id": "128",
    "name": "榆木厚板妖",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 6,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 306,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_316": {
    "id": "129",
    "name": "秘銀礦花王",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "earth": 3
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 7,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 316,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_326": {
    "id": "130",
    "name": "豹紋獸皮王",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "fire": 3
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 6,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 326,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "itemboss_336": {
    "id": "131",
    "name": "魔紋縫線織者",
    "race": "人型",
    "attributes": {
      "water": 5,
      "wind": 5
    },
    "bp": {
      "v": 999,
      "s": 999,
      "t": 999,
      "q": -999,
      "m": 999
    },
    "skillSlot": 10,
    "ai_commands": [
      "defense"
    ],
    "drops": [
      {
        "itemId": 336,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "boss_001": {
    "id": "011",
    "name": "第五層地下城守衛",
    "race": "人型",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 115,
      "s": 28,
      "t": 28,
      "q": 17,
      "m": 18
    },
    "bpMultiplier": 1.15,
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 8,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 905,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 910,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 915,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 920,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 925,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 930,
        "rate": 0.003333,
        "qty": 1
      }
    ]
  },
  "boss_002": {
    "id": "003",
    "name": "第十層地下城守衛",
    "race": "人型",
    "attributes": {
      "fire": 8,
      "wind": 2
    },
    "bp": {
      "v": 145,
      "s": 50,
      "t": 32,
      "q": 24,
      "m": 21
    },
    "bpMultiplier": 1.25,
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 9,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 905,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 910,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 915,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 920,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 925,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 930,
        "rate": 0.003333,
        "qty": 1
      }
    ]
  },
  "boss_003": {
    "id": "019",
    "name": "第十五層地下城守衛",
    "race": "人型",
    "attributes": {
      "earth": 5,
      "fire": 5
    },
    "bp": {
      "v": 175,
      "s": 60,
      "t": 40,
      "q": 28,
      "m": 23
    },
    "bpMultiplier": 1.35,
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 10,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 905,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 910,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 915,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 920,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 925,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 930,
        "rate": 0.003333,
        "qty": 1
      }
    ]
  },
  "boss_004": {
    "id": "016",
    "name": "第二十層地下城守衛",
    "race": "人型",
    "attributes": {
      "earth": 6,
      "wind": 4
    },
    "bp": {
      "v": 215,
      "s": 70,
      "t": 49,
      "q": 34,
      "m": 28
    },
    "bpMultiplier": 1.35,
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 2,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 11,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 905,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 910,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 915,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 920,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 925,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 930,
        "rate": 0.003333,
        "qty": 1
      }
    ]
  },
  "boss_005": {
    "id": "031",
    "name": "第二十五層地下城守衛",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "fire": 2
    },
    "bp": {
      "v": 260,
      "s": 88,
      "t": 60,
      "q": 42,
      "m": 36
    },
    "bpMultiplier": 1.5,
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 3,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 12,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 905,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 910,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 915,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 920,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 925,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 930,
        "rate": 0.003333,
        "qty": 1
      }
    ]
  },
  "boss_006": {
    "id": "025",
    "name": "第三十層地下城守衛",
    "race": "昆蟲",
    "attributes": {
      "fire": 9,
      "earth": 1
    },
    "bp": {
      "v": 320,
      "s": 105,
      "t": 74,
      "q": 52,
      "m": 42
    },
    "bpMultiplier": 1.5,
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 3,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 13,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 905,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 910,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 915,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 920,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 925,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 930,
        "rate": 0.003333,
        "qty": 1
      }
    ]
  },
  "boss_007": {
    "id": "008",
    "name": "第三十五層地下城守衛",
    "race": "人型",
    "attributes": {
      "fire": 3,
      "magic": 7
    },
    "bp": {
      "v": 15,
      "s": 12,
      "t": 15,
      "q": 20,
      "m": 48
    },
    "bpMultiplier": 2.15,
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 14,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 905,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 910,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 915,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 920,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 925,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 930,
        "rate": 0.003333,
        "qty": 1
      }
    ]
  },
  "boss_008": {
    "id": "009",
    "name": "第四十層地下城守衛",
    "race": "人型",
    "attributes": {
      "earth": 5,
      "fire": 5
    },
    "bp": {
      "v": 38,
      "s": 45,
      "t": 15,
      "q": 10,
      "m": 7
    },
    "bpMultiplier": 2.15,
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 15,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 905,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 910,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 915,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 920,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 925,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 930,
        "rate": 0.003333,
        "qty": 1
      }
    ]
  },
  "boss_009": {
    "id": "007",
    "name": "第四十五層地下城守衛",
    "race": "人型",
    "attributes": {
      "wind": 5,
      "water": 5
    },
    "bp": {
      "v": 18,
      "s": 35,
      "t": 12,
      "q": 35,
      "m": 12
    },
    "bpMultiplier": 2.15,
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 16,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 905,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 910,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 915,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 920,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 925,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 930,
        "rate": 0.003333,
        "qty": 1
      }
    ]
  },
  "boss_010": {
    "id": "006",
    "name": "第五十層地下城守衛",
    "race": "人型",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 33,
      "s": 24,
      "t": 33,
      "q": 10,
      "m": 12
    },
    "bpMultiplier": 2.15,
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 17,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 905,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 910,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 915,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 920,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 925,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 930,
        "rate": 0.003333,
        "qty": 1
      }
    ]
  },
  "boss_011": {
    "id": "010",
    "name": "第五十五層地下城守衛",
    "race": "人型",
    "attributes": {
      "water": 7,
      "wind": 3
    },
    "bp": {
      "v": 24,
      "s": 18,
      "t": 20,
      "q": 24,
      "m": 24
    },
    "bpMultiplier": 2.25,
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 18,
        "rate": 1,
        "qty": 1
      },
      {
        "itemId": 901,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 902,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 903,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 904,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 905,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 906,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 907,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 908,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 909,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 910,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 911,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 912,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 913,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 914,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 915,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 916,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 917,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 918,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 919,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 920,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 921,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 922,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 923,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 924,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 925,
        "rate": 0.003333,
        "qty": 1
      },
      {
        "itemId": 926,
        "rate": 0.033333,
        "qty": 1
      },
      {
        "itemId": 927,
        "rate": 0.025,
        "qty": 1
      },
      {
        "itemId": 928,
        "rate": 0.013333,
        "qty": 1
      },
      {
        "itemId": 929,
        "rate": 0.008333,
        "qty": 1
      },
      {
        "itemId": 930,
        "rate": 0.003333,
        "qty": 1
      }
    ]
  },
  "monster_001_01": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "國度哥布林V1地",
    "race": "人型",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 35,
      "s": 30,
      "t": 20,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_02": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "國度哥布林V1水",
    "race": "人型",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 25,
      "s": 30,
      "t": 30,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_03": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "國度哥布林V1火",
    "race": "人型",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 25,
      "s": 40,
      "t": 20,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_04": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "國度哥布林V1風",
    "race": "人型",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 25,
      "s": 30,
      "t": 20,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_05": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "國度哥布林V2地",
    "race": "人型",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 33,
      "s": 30,
      "t": 20,
      "q": 22,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_06": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "國度哥布林V2水",
    "race": "人型",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 27,
      "s": 30,
      "t": 28,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_07": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "國度哥布林V2火",
    "race": "人型",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 25,
      "s": 38,
      "t": 22,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_08": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "國度哥布林V2風",
    "race": "人型",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 25,
      "s": 32,
      "t": 20,
      "q": 28,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_09": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "國度哥布林V3緋紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 25,
      "s": 37,
      "t": 20,
      "q": 23,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_10": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "國度哥布林V3橙",
    "race": "人型",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 25,
      "s": 35,
      "t": 20,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_11": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "國度哥布林V3金",
    "race": "人型",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 33,
      "t": 20,
      "q": 27,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_12": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "國度哥布林V3黄綠",
    "race": "人型",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 30,
      "s": 30,
      "t": 20,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_13": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "國度哥布林V3翠",
    "race": "人型",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 32,
      "s": 30,
      "t": 23,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_14": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "國度哥布林V3青",
    "race": "人型",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 30,
      "s": 30,
      "t": 25,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_15": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "國度哥布林V3天藍",
    "race": "人型",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 33,
      "t": 27,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_16": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "國度哥布林V3紫",
    "race": "人型",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 25,
      "s": 35,
      "t": 25,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_17": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "國度哥布林V3粉紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 25,
      "s": 37,
      "t": 23,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_001_18": {
    "id": "001",
    "baseMonsterKey": "monster_001",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "國度哥布林V3暗影",
    "race": "人型",
    "attributes": {},
    "bp": {
      "v": 27,
      "s": 32,
      "t": 22,
      "q": 22,
      "m": 17
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 201,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_01": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "妖嬈曼陀羅V1地",
    "race": "植物",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 35,
      "s": 10,
      "t": 20,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_02": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "妖嬈曼陀羅V1水",
    "race": "植物",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 25,
      "s": 10,
      "t": 30,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_03": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "妖嬈曼陀羅V1火",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 25,
      "s": 20,
      "t": 20,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_04": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "妖嬈曼陀羅V1風",
    "race": "植物",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 25,
      "s": 10,
      "t": 20,
      "q": 25,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_05": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "妖嬈曼陀羅V2地",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 33,
      "s": 10,
      "t": 20,
      "q": 17,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_06": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "妖嬈曼陀羅V2水",
    "race": "植物",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 27,
      "s": 10,
      "t": 28,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_07": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "妖嬈曼陀羅V2火",
    "race": "植物",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 25,
      "s": 18,
      "t": 22,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_08": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "妖嬈曼陀羅V2風",
    "race": "植物",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 25,
      "s": 12,
      "t": 20,
      "q": 23,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_09": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "妖嬈曼陀羅V3緋紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 25,
      "s": 17,
      "t": 20,
      "q": 18,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_10": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "妖嬈曼陀羅V3橙",
    "race": "植物",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 25,
      "s": 15,
      "t": 20,
      "q": 20,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_11": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "妖嬈曼陀羅V3金",
    "race": "植物",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 13,
      "t": 20,
      "q": 22,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_12": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "妖嬈曼陀羅V3黄綠",
    "race": "植物",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 30,
      "s": 10,
      "t": 20,
      "q": 20,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_13": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "妖嬈曼陀羅V3翠",
    "race": "植物",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 32,
      "s": 10,
      "t": 23,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_14": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "妖嬈曼陀羅V3青",
    "race": "植物",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 30,
      "s": 10,
      "t": 25,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_15": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "妖嬈曼陀羅V3天藍",
    "race": "植物",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 13,
      "t": 27,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_16": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "妖嬈曼陀羅V3紫",
    "race": "植物",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 25,
      "s": 15,
      "t": 25,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_17": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "妖嬈曼陀羅V3粉紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 25,
      "s": 17,
      "t": 23,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_002_18": {
    "id": "002",
    "baseMonsterKey": "monster_002",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "妖嬈曼陀羅V3暗影",
    "race": "植物",
    "attributes": {},
    "bp": {
      "v": 27,
      "s": 12,
      "t": 22,
      "q": 17,
      "m": 47
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_water",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 202,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_01": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "紅帽哥布林V1地",
    "race": "人型",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 32,
      "s": 35,
      "t": 18,
      "q": 22,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_02": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "紅帽哥布林V1水",
    "race": "人型",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 22,
      "s": 35,
      "t": 28,
      "q": 22,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_03": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "紅帽哥布林V1火",
    "race": "人型",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 22,
      "s": 45,
      "t": 18,
      "q": 22,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_04": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "紅帽哥布林V1風",
    "race": "人型",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 22,
      "s": 35,
      "t": 18,
      "q": 32,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_05": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "紅帽哥布林V2地",
    "race": "人型",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 30,
      "s": 35,
      "t": 18,
      "q": 24,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_06": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "紅帽哥布林V2水",
    "race": "人型",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 24,
      "s": 35,
      "t": 26,
      "q": 22,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_07": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "紅帽哥布林V2火",
    "race": "人型",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 22,
      "s": 43,
      "t": 20,
      "q": 22,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_08": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "紅帽哥布林V2風",
    "race": "人型",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 22,
      "s": 37,
      "t": 18,
      "q": 30,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_09": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "紅帽哥布林V3緋紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 22,
      "s": 42,
      "t": 18,
      "q": 25,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_10": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "紅帽哥布林V3橙",
    "race": "人型",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 22,
      "s": 40,
      "t": 18,
      "q": 27,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_11": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "紅帽哥布林V3金",
    "race": "人型",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 22,
      "s": 38,
      "t": 18,
      "q": 29,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_12": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "紅帽哥布林V3黄綠",
    "race": "人型",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 27,
      "s": 35,
      "t": 18,
      "q": 27,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_13": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "紅帽哥布林V3翠",
    "race": "人型",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 29,
      "s": 35,
      "t": 21,
      "q": 22,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_14": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "紅帽哥布林V3青",
    "race": "人型",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 27,
      "s": 35,
      "t": 23,
      "q": 22,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_15": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "紅帽哥布林V3天藍",
    "race": "人型",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 22,
      "s": 38,
      "t": 25,
      "q": 22,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_16": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "紅帽哥布林V3紫",
    "race": "人型",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 22,
      "s": 40,
      "t": 23,
      "q": 22,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_17": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "紅帽哥布林V3粉紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 22,
      "s": 42,
      "t": 21,
      "q": 22,
      "m": 13
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_003_18": {
    "id": "003",
    "baseMonsterKey": "monster_003",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "紅帽哥布林V3暗影",
    "race": "人型",
    "attributes": {},
    "bp": {
      "v": 24,
      "s": 37,
      "t": 20,
      "q": 24,
      "m": 15
    },
    "skillSlot": 7,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "skill",
          "skillKey": "ml_v2_combo",
          "level": 1,
          "weight": 0.2
        },
        {
          "type": "attack",
          "weight": 0.3
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.2
        }
      ]
    },
    "drops": [
      {
        "itemId": 203,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_01": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "失落士兵V1地",
    "race": "人型",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 40,
      "s": 25,
      "t": 30,
      "q": 15,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_02": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "失落士兵V1水",
    "race": "人型",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 30,
      "s": 25,
      "t": 40,
      "q": 15,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_03": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "失落士兵V1火",
    "race": "人型",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 30,
      "s": 35,
      "t": 30,
      "q": 15,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_04": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "失落士兵V1風",
    "race": "人型",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 30,
      "s": 25,
      "t": 30,
      "q": 25,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_05": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "失落士兵V2地",
    "race": "人型",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 38,
      "s": 25,
      "t": 30,
      "q": 17,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_06": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "失落士兵V2水",
    "race": "人型",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 32,
      "s": 25,
      "t": 38,
      "q": 15,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_07": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "失落士兵V2火",
    "race": "人型",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 30,
      "s": 33,
      "t": 32,
      "q": 15,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_08": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "失落士兵V2風",
    "race": "人型",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 30,
      "s": 27,
      "t": 30,
      "q": 23,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_09": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "失落士兵V3緋紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 30,
      "s": 32,
      "t": 30,
      "q": 18,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_10": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "失落士兵V3橙",
    "race": "人型",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 30,
      "s": 30,
      "t": 30,
      "q": 20,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_11": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "失落士兵V3金",
    "race": "人型",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 30,
      "s": 28,
      "t": 30,
      "q": 22,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_12": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "失落士兵V3黄綠",
    "race": "人型",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 35,
      "s": 25,
      "t": 30,
      "q": 20,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_13": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "失落士兵V3翠",
    "race": "人型",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 37,
      "s": 25,
      "t": 33,
      "q": 15,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_14": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "失落士兵V3青",
    "race": "人型",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 35,
      "s": 25,
      "t": 35,
      "q": 15,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_15": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "失落士兵V3天藍",
    "race": "人型",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 30,
      "s": 28,
      "t": 37,
      "q": 15,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_16": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "失落士兵V3紫",
    "race": "人型",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 30,
      "s": 30,
      "t": 35,
      "q": 15,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_17": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "失落士兵V3粉紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 30,
      "s": 32,
      "t": 33,
      "q": 15,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_004_18": {
    "id": "004",
    "baseMonsterKey": "monster_004",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "失落士兵V3暗影",
    "race": "人型",
    "attributes": {},
    "bp": {
      "v": 32,
      "s": 27,
      "t": 32,
      "q": 17,
      "m": 12
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 204,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_01": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "荒野盜賊V1地",
    "race": "人型",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 30,
      "s": 28,
      "t": 15,
      "q": 35,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_02": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "荒野盜賊V1水",
    "race": "人型",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 20,
      "s": 28,
      "t": 25,
      "q": 35,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_03": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "荒野盜賊V1火",
    "race": "人型",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 20,
      "s": 38,
      "t": 15,
      "q": 35,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_04": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "荒野盜賊V1風",
    "race": "人型",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 20,
      "s": 28,
      "t": 15,
      "q": 45,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_05": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "荒野盜賊V2地",
    "race": "人型",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 28,
      "s": 28,
      "t": 15,
      "q": 37,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_06": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "荒野盜賊V2水",
    "race": "人型",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 22,
      "s": 28,
      "t": 23,
      "q": 35,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_07": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "荒野盜賊V2火",
    "race": "人型",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 20,
      "s": 36,
      "t": 17,
      "q": 35,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_08": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "荒野盜賊V2風",
    "race": "人型",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 20,
      "s": 30,
      "t": 15,
      "q": 43,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_09": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "荒野盜賊V3緋紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 20,
      "s": 35,
      "t": 15,
      "q": 38,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_10": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "荒野盜賊V3橙",
    "race": "人型",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 20,
      "s": 33,
      "t": 15,
      "q": 40,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_11": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "荒野盜賊V3金",
    "race": "人型",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 20,
      "s": 31,
      "t": 15,
      "q": 42,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_12": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "荒野盜賊V3黄綠",
    "race": "人型",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 25,
      "s": 28,
      "t": 15,
      "q": 40,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_13": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "荒野盜賊V3翠",
    "race": "人型",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 27,
      "s": 28,
      "t": 18,
      "q": 35,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_14": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "荒野盜賊V3青",
    "race": "人型",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 25,
      "s": 28,
      "t": 20,
      "q": 35,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_15": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "荒野盜賊V3天藍",
    "race": "人型",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 20,
      "s": 31,
      "t": 22,
      "q": 35,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_16": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "荒野盜賊V3紫",
    "race": "人型",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 20,
      "s": 33,
      "t": 20,
      "q": 35,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_17": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "荒野盜賊V3粉紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 20,
      "s": 35,
      "t": 18,
      "q": 35,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_005_18": {
    "id": "005",
    "baseMonsterKey": "monster_005",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "荒野盜賊V3暗影",
    "race": "人型",
    "attributes": {},
    "bp": {
      "v": 22,
      "s": 30,
      "t": 17,
      "q": 37,
      "m": 14
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 205,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_01": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "守護騎士V1地",
    "race": "人型",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 45,
      "s": 20,
      "t": 35,
      "q": 10,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_02": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "守護騎士V1水",
    "race": "人型",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 35,
      "s": 20,
      "t": 45,
      "q": 10,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_03": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "守護騎士V1火",
    "race": "人型",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 35,
      "s": 30,
      "t": 35,
      "q": 10,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_04": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "守護騎士V1風",
    "race": "人型",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 35,
      "s": 20,
      "t": 35,
      "q": 20,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_05": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "守護騎士V2地",
    "race": "人型",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 43,
      "s": 20,
      "t": 35,
      "q": 12,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_06": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "守護騎士V2水",
    "race": "人型",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 37,
      "s": 20,
      "t": 43,
      "q": 10,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_07": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "守護騎士V2火",
    "race": "人型",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 35,
      "s": 28,
      "t": 37,
      "q": 10,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_08": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "守護騎士V2風",
    "race": "人型",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 35,
      "s": 22,
      "t": 35,
      "q": 18,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_09": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "守護騎士V3緋紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 35,
      "s": 27,
      "t": 35,
      "q": 13,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_10": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "守護騎士V3橙",
    "race": "人型",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 35,
      "s": 25,
      "t": 35,
      "q": 15,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_11": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "守護騎士V3金",
    "race": "人型",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 23,
      "t": 35,
      "q": 17,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_12": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "守護騎士V3黄綠",
    "race": "人型",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 40,
      "s": 20,
      "t": 35,
      "q": 15,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_13": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "守護騎士V3翠",
    "race": "人型",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 42,
      "s": 20,
      "t": 38,
      "q": 10,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_14": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "守護騎士V3青",
    "race": "人型",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 40,
      "s": 20,
      "t": 40,
      "q": 10,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_15": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "守護騎士V3天藍",
    "race": "人型",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 23,
      "t": 42,
      "q": 10,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_16": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "守護騎士V3紫",
    "race": "人型",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 35,
      "s": 25,
      "t": 40,
      "q": 10,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_17": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "守護騎士V3粉紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 35,
      "s": 27,
      "t": 38,
      "q": 10,
      "m": 10
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_006_18": {
    "id": "006",
    "baseMonsterKey": "monster_006",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "守護騎士V3暗影",
    "race": "人型",
    "attributes": {},
    "bp": {
      "v": 37,
      "s": 22,
      "t": 37,
      "q": 12,
      "m": 12
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 206,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_01": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "影子武士V1地",
    "race": "人型",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 28,
      "s": 32,
      "t": 12,
      "q": 38,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_02": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "影子武士V1水",
    "race": "人型",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 18,
      "s": 32,
      "t": 22,
      "q": 38,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_03": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "影子武士V1火",
    "race": "人型",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 18,
      "s": 42,
      "t": 12,
      "q": 38,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_04": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "影子武士V1風",
    "race": "人型",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 18,
      "s": 32,
      "t": 12,
      "q": 48,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_05": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "影子武士V2地",
    "race": "人型",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 26,
      "s": 32,
      "t": 12,
      "q": 40,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_06": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "影子武士V2水",
    "race": "人型",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 20,
      "s": 32,
      "t": 20,
      "q": 38,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_07": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "影子武士V2火",
    "race": "人型",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 18,
      "s": 40,
      "t": 14,
      "q": 38,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_08": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "影子武士V2風",
    "race": "人型",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 18,
      "s": 34,
      "t": 12,
      "q": 46,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_09": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "影子武士V3緋紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 18,
      "s": 39,
      "t": 12,
      "q": 41,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_10": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "影子武士V3橙",
    "race": "人型",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 18,
      "s": 37,
      "t": 12,
      "q": 43,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_11": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "影子武士V3金",
    "race": "人型",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 18,
      "s": 35,
      "t": 12,
      "q": 45,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_12": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "影子武士V3黄綠",
    "race": "人型",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 23,
      "s": 32,
      "t": 12,
      "q": 43,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_13": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "影子武士V3翠",
    "race": "人型",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 25,
      "s": 32,
      "t": 15,
      "q": 38,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_14": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "影子武士V3青",
    "race": "人型",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 23,
      "s": 32,
      "t": 17,
      "q": 38,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_15": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "影子武士V3天藍",
    "race": "人型",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 18,
      "s": 35,
      "t": 19,
      "q": 38,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_16": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "影子武士V3紫",
    "race": "人型",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 18,
      "s": 37,
      "t": 17,
      "q": 38,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_17": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "影子武士V3粉紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 18,
      "s": 39,
      "t": 15,
      "q": 38,
      "m": 10
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_007_18": {
    "id": "007",
    "baseMonsterKey": "monster_007",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "影子武士V3暗影",
    "race": "人型",
    "attributes": {},
    "bp": {
      "v": 20,
      "s": 34,
      "t": 14,
      "q": 40,
      "m": 12
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 207,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_01": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "異教徒V1地",
    "race": "人型",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 25,
      "s": 10,
      "t": 15,
      "q": 20,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_02": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "異教徒V1水",
    "race": "人型",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 15,
      "s": 10,
      "t": 25,
      "q": 20,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_03": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "異教徒V1火",
    "race": "人型",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 15,
      "s": 20,
      "t": 15,
      "q": 20,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_04": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "異教徒V1風",
    "race": "人型",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 15,
      "s": 10,
      "t": 15,
      "q": 30,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_05": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "異教徒V2地",
    "race": "人型",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 23,
      "s": 10,
      "t": 15,
      "q": 22,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_06": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "異教徒V2水",
    "race": "人型",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 17,
      "s": 10,
      "t": 23,
      "q": 20,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_07": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "異教徒V2火",
    "race": "人型",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 15,
      "s": 18,
      "t": 17,
      "q": 20,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_08": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "異教徒V2風",
    "race": "人型",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 15,
      "s": 12,
      "t": 15,
      "q": 28,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_09": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "異教徒V3緋紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 15,
      "s": 17,
      "t": 15,
      "q": 23,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_10": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "異教徒V3橙",
    "race": "人型",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 15,
      "s": 15,
      "t": 15,
      "q": 25,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_11": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "異教徒V3金",
    "race": "人型",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 15,
      "s": 13,
      "t": 15,
      "q": 27,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_12": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "異教徒V3黄綠",
    "race": "人型",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 20,
      "s": 10,
      "t": 15,
      "q": 25,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_13": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "異教徒V3翠",
    "race": "人型",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 22,
      "s": 10,
      "t": 18,
      "q": 20,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_14": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "異教徒V3青",
    "race": "人型",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 20,
      "s": 10,
      "t": 20,
      "q": 20,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_15": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "異教徒V3天藍",
    "race": "人型",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 15,
      "s": 13,
      "t": 22,
      "q": 20,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_16": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "異教徒V3紫",
    "race": "人型",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 15,
      "s": 15,
      "t": 20,
      "q": 20,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_17": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "異教徒V3粉紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 15,
      "s": 17,
      "t": 18,
      "q": 20,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_008_18": {
    "id": "008",
    "baseMonsterKey": "monster_008",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "異教徒V3暗影",
    "race": "人型",
    "attributes": {},
    "bp": {
      "v": 17,
      "s": 12,
      "t": 17,
      "q": 22,
      "m": 52
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 208,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_01": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "蠻族鬥士V1地",
    "race": "人型",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 50,
      "s": 40,
      "t": 15,
      "q": 10,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_02": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "蠻族鬥士V1水",
    "race": "人型",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 25,
      "q": 10,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_03": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "蠻族鬥士V1火",
    "race": "人型",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 40,
      "s": 50,
      "t": 15,
      "q": 10,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_04": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "蠻族鬥士V1風",
    "race": "人型",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 15,
      "q": 20,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_05": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "蠻族鬥士V2地",
    "race": "人型",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 48,
      "s": 40,
      "t": 15,
      "q": 12,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_06": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "蠻族鬥士V2水",
    "race": "人型",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 42,
      "s": 40,
      "t": 23,
      "q": 10,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_07": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "蠻族鬥士V2火",
    "race": "人型",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 40,
      "s": 48,
      "t": 17,
      "q": 10,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_08": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "蠻族鬥士V2風",
    "race": "人型",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 40,
      "s": 42,
      "t": 15,
      "q": 18,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_09": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "蠻族鬥士V3緋紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 40,
      "s": 47,
      "t": 15,
      "q": 13,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_10": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "蠻族鬥士V3橙",
    "race": "人型",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 40,
      "s": 45,
      "t": 15,
      "q": 15,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_11": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "蠻族鬥士V3金",
    "race": "人型",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 40,
      "s": 43,
      "t": 15,
      "q": 17,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_12": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "蠻族鬥士V3黄綠",
    "race": "人型",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 45,
      "s": 40,
      "t": 15,
      "q": 15,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_13": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "蠻族鬥士V3翠",
    "race": "人型",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 47,
      "s": 40,
      "t": 18,
      "q": 10,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_14": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "蠻族鬥士V3青",
    "race": "人型",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 45,
      "s": 40,
      "t": 20,
      "q": 10,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_15": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "蠻族鬥士V3天藍",
    "race": "人型",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 40,
      "s": 43,
      "t": 22,
      "q": 10,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_16": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "蠻族鬥士V3紫",
    "race": "人型",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 40,
      "s": 45,
      "t": 20,
      "q": 10,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_17": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "蠻族鬥士V3粉紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 40,
      "s": 47,
      "t": 18,
      "q": 10,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_009_18": {
    "id": "009",
    "baseMonsterKey": "monster_009",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "蠻族鬥士V3暗影",
    "race": "人型",
    "attributes": {},
    "bp": {
      "v": 42,
      "s": 42,
      "t": 17,
      "q": 12,
      "m": 7
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 209,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_01": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "吟遊詩人V1地",
    "race": "人型",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 35,
      "s": 15,
      "t": 20,
      "q": 25,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_02": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "吟遊詩人V1水",
    "race": "人型",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 25,
      "s": 15,
      "t": 30,
      "q": 25,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_03": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "吟遊詩人V1火",
    "race": "人型",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 25,
      "s": 25,
      "t": 20,
      "q": 25,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_04": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "吟遊詩人V1風",
    "race": "人型",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 25,
      "s": 15,
      "t": 20,
      "q": 35,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_05": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "吟遊詩人V2地",
    "race": "人型",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 33,
      "s": 15,
      "t": 20,
      "q": 27,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_06": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "吟遊詩人V2水",
    "race": "人型",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 27,
      "s": 15,
      "t": 28,
      "q": 25,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_07": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "吟遊詩人V2火",
    "race": "人型",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 25,
      "s": 23,
      "t": 22,
      "q": 25,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_08": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "吟遊詩人V2風",
    "race": "人型",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 25,
      "s": 17,
      "t": 20,
      "q": 33,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_09": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "吟遊詩人V3緋紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 25,
      "s": 22,
      "t": 20,
      "q": 28,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_10": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "吟遊詩人V3橙",
    "race": "人型",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 25,
      "s": 20,
      "t": 20,
      "q": 30,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_11": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "吟遊詩人V3金",
    "race": "人型",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 18,
      "t": 20,
      "q": 32,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_12": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "吟遊詩人V3黄綠",
    "race": "人型",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 30,
      "s": 15,
      "t": 20,
      "q": 30,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_13": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "吟遊詩人V3翠",
    "race": "人型",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 32,
      "s": 15,
      "t": 23,
      "q": 25,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_14": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "吟遊詩人V3青",
    "race": "人型",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 30,
      "s": 15,
      "t": 25,
      "q": 25,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_15": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "吟遊詩人V3天藍",
    "race": "人型",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 18,
      "t": 27,
      "q": 25,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_16": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "吟遊詩人V3紫",
    "race": "人型",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 25,
      "s": 20,
      "t": 25,
      "q": 25,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_17": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "吟遊詩人V3粉紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 25,
      "s": 22,
      "t": 23,
      "q": 25,
      "m": 25
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_010_18": {
    "id": "010",
    "baseMonsterKey": "monster_010",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "吟遊詩人V3暗影",
    "race": "人型",
    "attributes": {},
    "bp": {
      "v": 27,
      "s": 17,
      "t": 22,
      "q": 27,
      "m": 27
    },
    "skillSlot": 10,
    "drops": [
      {
        "itemId": 210,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_01": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "神官護衛V1地",
    "race": "人型",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 38,
      "s": 22,
      "t": 28,
      "q": 17,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_02": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "神官護衛V1水",
    "race": "人型",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 28,
      "s": 22,
      "t": 38,
      "q": 17,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_03": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "神官護衛V1火",
    "race": "人型",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 28,
      "s": 32,
      "t": 28,
      "q": 17,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_04": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "神官護衛V1風",
    "race": "人型",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 28,
      "s": 22,
      "t": 28,
      "q": 27,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_05": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "神官護衛V2地",
    "race": "人型",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 36,
      "s": 22,
      "t": 28,
      "q": 19,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_06": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "神官護衛V2水",
    "race": "人型",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 30,
      "s": 22,
      "t": 36,
      "q": 17,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_07": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "神官護衛V2火",
    "race": "人型",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 28,
      "s": 30,
      "t": 30,
      "q": 17,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_08": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "神官護衛V2風",
    "race": "人型",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 28,
      "s": 24,
      "t": 28,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_09": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "神官護衛V3緋紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 28,
      "s": 29,
      "t": 28,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_10": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "神官護衛V3橙",
    "race": "人型",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 28,
      "s": 27,
      "t": 28,
      "q": 22,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_11": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "神官護衛V3金",
    "race": "人型",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 28,
      "s": 25,
      "t": 28,
      "q": 24,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_12": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "神官護衛V3黄綠",
    "race": "人型",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 33,
      "s": 22,
      "t": 28,
      "q": 22,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_13": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "神官護衛V3翠",
    "race": "人型",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 35,
      "s": 22,
      "t": 31,
      "q": 17,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_14": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "神官護衛V3青",
    "race": "人型",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 33,
      "s": 22,
      "t": 33,
      "q": 17,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_15": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "神官護衛V3天藍",
    "race": "人型",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 28,
      "s": 25,
      "t": 35,
      "q": 17,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_16": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "神官護衛V3紫",
    "race": "人型",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 28,
      "s": 27,
      "t": 33,
      "q": 17,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_17": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "神官護衛V3粉紅",
    "race": "人型",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 28,
      "s": 29,
      "t": 31,
      "q": 17,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_011_18": {
    "id": "011",
    "baseMonsterKey": "monster_011",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "神官護衛V3暗影",
    "race": "人型",
    "attributes": {},
    "bp": {
      "v": 30,
      "s": 24,
      "t": 30,
      "q": 19,
      "m": 17
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 211,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_01": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "枯木衛兵V1地",
    "race": "植物",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 55,
      "s": 25,
      "t": 30,
      "q": 5,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_02": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "枯木衛兵V1水",
    "race": "植物",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 45,
      "s": 25,
      "t": 40,
      "q": 5,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_03": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "枯木衛兵V1火",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 45,
      "s": 35,
      "t": 30,
      "q": 5,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_04": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "枯木衛兵V1風",
    "race": "植物",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 45,
      "s": 25,
      "t": 30,
      "q": 15,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_05": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "枯木衛兵V2地",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 53,
      "s": 25,
      "t": 30,
      "q": 7,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_06": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "枯木衛兵V2水",
    "race": "植物",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 47,
      "s": 25,
      "t": 38,
      "q": 5,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_07": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "枯木衛兵V2火",
    "race": "植物",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 45,
      "s": 33,
      "t": 32,
      "q": 5,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_08": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "枯木衛兵V2風",
    "race": "植物",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 45,
      "s": 27,
      "t": 30,
      "q": 13,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_09": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "枯木衛兵V3緋紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 45,
      "s": 32,
      "t": 30,
      "q": 8,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_10": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "枯木衛兵V3橙",
    "race": "植物",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 45,
      "s": 30,
      "t": 30,
      "q": 10,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_11": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "枯木衛兵V3金",
    "race": "植物",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 45,
      "s": 28,
      "t": 30,
      "q": 12,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_12": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "枯木衛兵V3黄綠",
    "race": "植物",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 50,
      "s": 25,
      "t": 30,
      "q": 10,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_13": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "枯木衛兵V3翠",
    "race": "植物",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 52,
      "s": 25,
      "t": 33,
      "q": 5,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_14": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "枯木衛兵V3青",
    "race": "植物",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 50,
      "s": 25,
      "t": 35,
      "q": 5,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_15": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "枯木衛兵V3天藍",
    "race": "植物",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 45,
      "s": 28,
      "t": 37,
      "q": 5,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_16": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "枯木衛兵V3紫",
    "race": "植物",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 45,
      "s": 30,
      "t": 35,
      "q": 5,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_17": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "枯木衛兵V3粉紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 45,
      "s": 32,
      "t": 33,
      "q": 5,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_012_18": {
    "id": "012",
    "baseMonsterKey": "monster_012",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "枯木衛兵V3暗影",
    "race": "植物",
    "attributes": {},
    "bp": {
      "v": 47,
      "s": 27,
      "t": 32,
      "q": 7,
      "m": 7
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 212,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_01": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "烈焰食人花V1地",
    "race": "植物",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 40,
      "s": 35,
      "t": 15,
      "q": 20,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_02": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "烈焰食人花V1水",
    "race": "植物",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 30,
      "s": 35,
      "t": 25,
      "q": 20,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_03": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "烈焰食人花V1火",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 30,
      "s": 45,
      "t": 15,
      "q": 20,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_04": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "烈焰食人花V1風",
    "race": "植物",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 30,
      "s": 35,
      "t": 15,
      "q": 30,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_05": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "烈焰食人花V2地",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 38,
      "s": 35,
      "t": 15,
      "q": 22,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_06": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "烈焰食人花V2水",
    "race": "植物",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 32,
      "s": 35,
      "t": 23,
      "q": 20,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_07": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "烈焰食人花V2火",
    "race": "植物",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 30,
      "s": 43,
      "t": 17,
      "q": 20,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_08": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "烈焰食人花V2風",
    "race": "植物",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 30,
      "s": 37,
      "t": 15,
      "q": 28,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_09": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "烈焰食人花V3緋紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 30,
      "s": 42,
      "t": 15,
      "q": 23,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_10": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "烈焰食人花V3橙",
    "race": "植物",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 30,
      "s": 40,
      "t": 15,
      "q": 25,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_11": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "烈焰食人花V3金",
    "race": "植物",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 30,
      "s": 38,
      "t": 15,
      "q": 27,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_12": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "烈焰食人花V3黄綠",
    "race": "植物",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 35,
      "s": 35,
      "t": 15,
      "q": 25,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_13": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "烈焰食人花V3翠",
    "race": "植物",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 37,
      "s": 35,
      "t": 18,
      "q": 20,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_14": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "烈焰食人花V3青",
    "race": "植物",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 35,
      "s": 35,
      "t": 20,
      "q": 20,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_15": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "烈焰食人花V3天藍",
    "race": "植物",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 30,
      "s": 38,
      "t": 22,
      "q": 20,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_16": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "烈焰食人花V3紫",
    "race": "植物",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 30,
      "s": 40,
      "t": 20,
      "q": 20,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_17": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "烈焰食人花V3粉紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 30,
      "s": 42,
      "t": 18,
      "q": 20,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_013_18": {
    "id": "013",
    "baseMonsterKey": "monster_013",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "烈焰食人花V3暗影",
    "race": "植物",
    "attributes": {},
    "bp": {
      "v": 32,
      "s": 37,
      "t": 17,
      "q": 22,
      "m": 12
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 213,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_01": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "劇毒磨菇V1地",
    "race": "植物",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 45,
      "s": 10,
      "t": 25,
      "q": 10,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_02": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "劇毒磨菇V1水",
    "race": "植物",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 35,
      "s": 10,
      "t": 35,
      "q": 10,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_03": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "劇毒磨菇V1火",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 35,
      "s": 20,
      "t": 25,
      "q": 10,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_04": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "劇毒磨菇V1風",
    "race": "植物",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 35,
      "s": 10,
      "t": 25,
      "q": 20,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_05": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "劇毒磨菇V2地",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 43,
      "s": 10,
      "t": 25,
      "q": 12,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_06": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "劇毒磨菇V2水",
    "race": "植物",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 37,
      "s": 10,
      "t": 33,
      "q": 10,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_07": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "劇毒磨菇V2火",
    "race": "植物",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 35,
      "s": 18,
      "t": 27,
      "q": 10,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_08": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "劇毒磨菇V2風",
    "race": "植物",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 35,
      "s": 12,
      "t": 25,
      "q": 18,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_09": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "劇毒磨菇V3緋紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 35,
      "s": 17,
      "t": 25,
      "q": 13,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_10": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "劇毒磨菇V3橙",
    "race": "植物",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 35,
      "s": 15,
      "t": 25,
      "q": 15,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_11": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "劇毒磨菇V3金",
    "race": "植物",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 13,
      "t": 25,
      "q": 17,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_12": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "劇毒磨菇V3黄綠",
    "race": "植物",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 40,
      "s": 10,
      "t": 25,
      "q": 15,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_13": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "劇毒磨菇V3翠",
    "race": "植物",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 42,
      "s": 10,
      "t": 28,
      "q": 10,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_14": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "劇毒磨菇V3青",
    "race": "植物",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 40,
      "s": 10,
      "t": 30,
      "q": 10,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_15": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "劇毒磨菇V3天藍",
    "race": "植物",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 13,
      "t": 32,
      "q": 10,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_16": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "劇毒磨菇V3紫",
    "race": "植物",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 35,
      "s": 15,
      "t": 30,
      "q": 10,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_17": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "劇毒磨菇V3粉紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 35,
      "s": 17,
      "t": 28,
      "q": 10,
      "m": 30
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_014_18": {
    "id": "014",
    "baseMonsterKey": "monster_014",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "劇毒磨菇V3暗影",
    "race": "植物",
    "attributes": {},
    "bp": {
      "v": 37,
      "s": 12,
      "t": 27,
      "q": 12,
      "m": 32
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 214,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_01": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "翠綠豌豆 shooterV1地",
    "race": "植物",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 30,
      "s": 30,
      "t": 15,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_02": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "翠綠豌豆 shooterV1水",
    "race": "植物",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 20,
      "s": 30,
      "t": 25,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_03": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "翠綠豌豆 shooterV1火",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 20,
      "s": 40,
      "t": 15,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_04": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "翠綠豌豆 shooterV1風",
    "race": "植物",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 20,
      "s": 30,
      "t": 15,
      "q": 40,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_05": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "翠綠豌豆 shooterV2地",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 28,
      "s": 30,
      "t": 15,
      "q": 32,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_06": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "翠綠豌豆 shooterV2水",
    "race": "植物",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 22,
      "s": 30,
      "t": 23,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_07": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "翠綠豌豆 shooterV2火",
    "race": "植物",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 20,
      "s": 38,
      "t": 17,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_08": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "翠綠豌豆 shooterV2風",
    "race": "植物",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 20,
      "s": 32,
      "t": 15,
      "q": 38,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_09": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "翠綠豌豆 shooterV3緋紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 20,
      "s": 37,
      "t": 15,
      "q": 33,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_10": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "翠綠豌豆 shooterV3橙",
    "race": "植物",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 20,
      "s": 35,
      "t": 15,
      "q": 35,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_11": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "翠綠豌豆 shooterV3金",
    "race": "植物",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 20,
      "s": 33,
      "t": 15,
      "q": 37,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_12": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "翠綠豌豆 shooterV3黄綠",
    "race": "植物",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 25,
      "s": 30,
      "t": 15,
      "q": 35,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_13": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "翠綠豌豆 shooterV3翠",
    "race": "植物",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 27,
      "s": 30,
      "t": 18,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_14": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "翠綠豌豆 shooterV3青",
    "race": "植物",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 25,
      "s": 30,
      "t": 20,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_15": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "翠綠豌豆 shooterV3天藍",
    "race": "植物",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 20,
      "s": 33,
      "t": 22,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_16": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "翠綠豌豆 shooterV3紫",
    "race": "植物",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 20,
      "s": 35,
      "t": 20,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_17": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "翠綠豌豆 shooterV3粉紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 20,
      "s": 37,
      "t": 18,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_015_18": {
    "id": "015",
    "baseMonsterKey": "monster_015",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "翠綠豌豆 shooterV3暗影",
    "race": "植物",
    "attributes": {},
    "bp": {
      "v": 22,
      "s": 32,
      "t": 17,
      "q": 32,
      "m": 17
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 215,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_01": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "寒冰苔蘚V1地",
    "race": "植物",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 48,
      "s": 12,
      "t": 35,
      "q": 8,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_02": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "寒冰苔蘚V1水",
    "race": "植物",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 38,
      "s": 12,
      "t": 45,
      "q": 8,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_03": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "寒冰苔蘚V1火",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 38,
      "s": 22,
      "t": 35,
      "q": 8,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_04": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "寒冰苔蘚V1風",
    "race": "植物",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 38,
      "s": 12,
      "t": 35,
      "q": 18,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_05": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "寒冰苔蘚V2地",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 46,
      "s": 12,
      "t": 35,
      "q": 10,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_06": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "寒冰苔蘚V2水",
    "race": "植物",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 40,
      "s": 12,
      "t": 43,
      "q": 8,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_07": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "寒冰苔蘚V2火",
    "race": "植物",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 38,
      "s": 20,
      "t": 37,
      "q": 8,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_08": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "寒冰苔蘚V2風",
    "race": "植物",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 38,
      "s": 14,
      "t": 35,
      "q": 16,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_09": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "寒冰苔蘚V3緋紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 38,
      "s": 19,
      "t": 35,
      "q": 11,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_10": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "寒冰苔蘚V3橙",
    "race": "植物",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 38,
      "s": 17,
      "t": 35,
      "q": 13,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_11": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "寒冰苔蘚V3金",
    "race": "植物",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 38,
      "s": 15,
      "t": 35,
      "q": 15,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_12": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "寒冰苔蘚V3黄綠",
    "race": "植物",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 43,
      "s": 12,
      "t": 35,
      "q": 13,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_13": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "寒冰苔蘚V3翠",
    "race": "植物",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 45,
      "s": 12,
      "t": 38,
      "q": 8,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_14": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "寒冰苔蘚V3青",
    "race": "植物",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 43,
      "s": 12,
      "t": 40,
      "q": 8,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_15": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "寒冰苔蘚V3天藍",
    "race": "植物",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 38,
      "s": 15,
      "t": 42,
      "q": 8,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_16": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "寒冰苔蘚V3紫",
    "race": "植物",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 38,
      "s": 17,
      "t": 40,
      "q": 8,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_17": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "寒冰苔蘚V3粉紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 38,
      "s": 19,
      "t": 38,
      "q": 8,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_016_18": {
    "id": "016",
    "baseMonsterKey": "monster_016",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "寒冰苔蘚V3暗影",
    "race": "植物",
    "attributes": {},
    "bp": {
      "v": 40,
      "s": 14,
      "t": 37,
      "q": 10,
      "m": 19
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 216,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_01": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "陽光向日葵V1地",
    "race": "植物",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 32,
      "s": 25,
      "t": 15,
      "q": 18,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_02": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "陽光向日葵V1水",
    "race": "植物",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 22,
      "s": 25,
      "t": 25,
      "q": 18,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_03": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "陽光向日葵V1火",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 22,
      "s": 35,
      "t": 15,
      "q": 18,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_04": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "陽光向日葵V1風",
    "race": "植物",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 22,
      "s": 25,
      "t": 15,
      "q": 28,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_05": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "陽光向日葵V2地",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 30,
      "s": 25,
      "t": 15,
      "q": 20,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_06": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "陽光向日葵V2水",
    "race": "植物",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 24,
      "s": 25,
      "t": 23,
      "q": 18,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_07": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "陽光向日葵V2火",
    "race": "植物",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 22,
      "s": 33,
      "t": 17,
      "q": 18,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_08": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "陽光向日葵V2風",
    "race": "植物",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 22,
      "s": 27,
      "t": 15,
      "q": 26,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_09": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "陽光向日葵V3緋紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 22,
      "s": 32,
      "t": 15,
      "q": 21,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_10": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "陽光向日葵V3橙",
    "race": "植物",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 22,
      "s": 30,
      "t": 15,
      "q": 23,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_11": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "陽光向日葵V3金",
    "race": "植物",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 22,
      "s": 28,
      "t": 15,
      "q": 25,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_12": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "陽光向日葵V3黄綠",
    "race": "植物",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 27,
      "s": 25,
      "t": 15,
      "q": 23,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_13": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "陽光向日葵V3翠",
    "race": "植物",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 29,
      "s": 25,
      "t": 18,
      "q": 18,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_14": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "陽光向日葵V3青",
    "race": "植物",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 27,
      "s": 25,
      "t": 20,
      "q": 18,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_15": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "陽光向日葵V3天藍",
    "race": "植物",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 22,
      "s": 28,
      "t": 22,
      "q": 18,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_16": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "陽光向日葵V3紫",
    "race": "植物",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 22,
      "s": 30,
      "t": 20,
      "q": 18,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_17": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "陽光向日葵V3粉紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 22,
      "s": 32,
      "t": 18,
      "q": 18,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_017_18": {
    "id": "017",
    "baseMonsterKey": "monster_017",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "陽光向日葵V3暗影",
    "race": "植物",
    "attributes": {},
    "bp": {
      "v": 24,
      "s": 27,
      "t": 17,
      "q": 20,
      "m": 42
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_fire",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 217,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_01": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "迷幻大王花V1地",
    "race": "植物",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 38,
      "s": 8,
      "t": 18,
      "q": 12,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_02": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "迷幻大王花V1水",
    "race": "植物",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 28,
      "s": 8,
      "t": 28,
      "q": 12,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_03": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "迷幻大王花V1火",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 28,
      "s": 18,
      "t": 18,
      "q": 12,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_04": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "迷幻大王花V1風",
    "race": "植物",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 28,
      "s": 8,
      "t": 18,
      "q": 22,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_05": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "迷幻大王花V2地",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 36,
      "s": 8,
      "t": 18,
      "q": 14,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_06": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "迷幻大王花V2水",
    "race": "植物",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 30,
      "s": 8,
      "t": 26,
      "q": 12,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_07": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "迷幻大王花V2火",
    "race": "植物",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 28,
      "s": 16,
      "t": 20,
      "q": 12,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_08": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "迷幻大王花V2風",
    "race": "植物",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 28,
      "s": 10,
      "t": 18,
      "q": 20,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_09": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "迷幻大王花V3緋紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 28,
      "s": 15,
      "t": 18,
      "q": 15,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_10": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "迷幻大王花V3橙",
    "race": "植物",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 28,
      "s": 13,
      "t": 18,
      "q": 17,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_11": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "迷幻大王花V3金",
    "race": "植物",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 28,
      "s": 11,
      "t": 18,
      "q": 19,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_12": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "迷幻大王花V3黄綠",
    "race": "植物",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 33,
      "s": 8,
      "t": 18,
      "q": 17,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_13": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "迷幻大王花V3翠",
    "race": "植物",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 35,
      "s": 8,
      "t": 21,
      "q": 12,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_14": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "迷幻大王花V3青",
    "race": "植物",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 33,
      "s": 8,
      "t": 23,
      "q": 12,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_15": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "迷幻大王花V3天藍",
    "race": "植物",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 28,
      "s": 11,
      "t": 25,
      "q": 12,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_16": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "迷幻大王花V3紫",
    "race": "植物",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 28,
      "s": 13,
      "t": 23,
      "q": 12,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_17": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "迷幻大王花V3粉紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 28,
      "s": 15,
      "t": 21,
      "q": 12,
      "m": 44
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_018_18": {
    "id": "018",
    "baseMonsterKey": "monster_018",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "迷幻大王花V3暗影",
    "race": "植物",
    "attributes": {},
    "bp": {
      "v": 30,
      "s": 10,
      "t": 20,
      "q": 14,
      "m": 46
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 218,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_01": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "荊棘藤蔓V1地",
    "race": "植物",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 42,
      "s": 28,
      "t": 28,
      "q": 12,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_02": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "荊棘藤蔓V1水",
    "race": "植物",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 32,
      "s": 28,
      "t": 38,
      "q": 12,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_03": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "荊棘藤蔓V1火",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 32,
      "s": 38,
      "t": 28,
      "q": 12,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_04": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "荊棘藤蔓V1風",
    "race": "植物",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 32,
      "s": 28,
      "t": 28,
      "q": 22,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_05": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "荊棘藤蔓V2地",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 40,
      "s": 28,
      "t": 28,
      "q": 14,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_06": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "荊棘藤蔓V2水",
    "race": "植物",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 34,
      "s": 28,
      "t": 36,
      "q": 12,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_07": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "荊棘藤蔓V2火",
    "race": "植物",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 32,
      "s": 36,
      "t": 30,
      "q": 12,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_08": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "荊棘藤蔓V2風",
    "race": "植物",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 32,
      "s": 30,
      "t": 28,
      "q": 20,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_09": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "荊棘藤蔓V3緋紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 32,
      "s": 35,
      "t": 28,
      "q": 15,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_10": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "荊棘藤蔓V3橙",
    "race": "植物",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 32,
      "s": 33,
      "t": 28,
      "q": 17,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_11": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "荊棘藤蔓V3金",
    "race": "植物",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 32,
      "s": 31,
      "t": 28,
      "q": 19,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_12": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "荊棘藤蔓V3黄綠",
    "race": "植物",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 37,
      "s": 28,
      "t": 28,
      "q": 17,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_13": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "荊棘藤蔓V3翠",
    "race": "植物",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 39,
      "s": 28,
      "t": 31,
      "q": 12,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_14": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "荊棘藤蔓V3青",
    "race": "植物",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 37,
      "s": 28,
      "t": 33,
      "q": 12,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_15": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "荊棘藤蔓V3天藍",
    "race": "植物",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 32,
      "s": 31,
      "t": 35,
      "q": 12,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_16": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "荊棘藤蔓V3紫",
    "race": "植物",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 32,
      "s": 33,
      "t": 33,
      "q": 12,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_17": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "荊棘藤蔓V3粉紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 32,
      "s": 35,
      "t": 31,
      "q": 12,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_019_18": {
    "id": "019",
    "baseMonsterKey": "monster_019",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "荊棘藤蔓V3暗影",
    "race": "植物",
    "attributes": {},
    "bp": {
      "v": 34,
      "s": 30,
      "t": 30,
      "q": 14,
      "m": 12
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 219,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_01": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "浮空蒲公英V1地",
    "race": "植物",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 25,
      "s": 20,
      "t": 10,
      "q": 45,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_02": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "浮空蒲公英V1水",
    "race": "植物",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 15,
      "s": 20,
      "t": 20,
      "q": 45,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_03": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "浮空蒲公英V1火",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 15,
      "s": 30,
      "t": 10,
      "q": 45,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_04": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "浮空蒲公英V1風",
    "race": "植物",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 15,
      "s": 20,
      "t": 10,
      "q": 55,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_05": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "浮空蒲公英V2地",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 23,
      "s": 20,
      "t": 10,
      "q": 47,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_06": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "浮空蒲公英V2水",
    "race": "植物",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 17,
      "s": 20,
      "t": 18,
      "q": 45,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_07": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "浮空蒲公英V2火",
    "race": "植物",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 15,
      "s": 28,
      "t": 12,
      "q": 45,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_08": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "浮空蒲公英V2風",
    "race": "植物",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 15,
      "s": 22,
      "t": 10,
      "q": 53,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_09": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "浮空蒲公英V3緋紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 15,
      "s": 27,
      "t": 10,
      "q": 48,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_10": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "浮空蒲公英V3橙",
    "race": "植物",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 15,
      "s": 25,
      "t": 10,
      "q": 50,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_11": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "浮空蒲公英V3金",
    "race": "植物",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 15,
      "s": 23,
      "t": 10,
      "q": 52,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_12": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "浮空蒲公英V3黄綠",
    "race": "植物",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 20,
      "s": 20,
      "t": 10,
      "q": 50,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_13": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "浮空蒲公英V3翠",
    "race": "植物",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 22,
      "s": 20,
      "t": 13,
      "q": 45,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_14": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "浮空蒲公英V3青",
    "race": "植物",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 20,
      "s": 20,
      "t": 15,
      "q": 45,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_15": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "浮空蒲公英V3天藍",
    "race": "植物",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 15,
      "s": 23,
      "t": 17,
      "q": 45,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_16": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "浮空蒲公英V3紫",
    "race": "植物",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 15,
      "s": 25,
      "t": 15,
      "q": 45,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_17": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "浮空蒲公英V3粉紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 15,
      "s": 27,
      "t": 13,
      "q": 45,
      "m": 30
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_020_18": {
    "id": "020",
    "baseMonsterKey": "monster_020",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "浮空蒲公英V3暗影",
    "race": "植物",
    "attributes": {},
    "bp": {
      "v": 17,
      "s": 22,
      "t": 12,
      "q": 47,
      "m": 32
    },
    "skillSlot": 10,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_wind",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 220,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_01": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "虎紋大黃蜂V1地",
    "race": "昆蟲",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 25,
      "s": 35,
      "t": 10,
      "q": 45,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_02": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "虎紋大黃蜂V1水",
    "race": "昆蟲",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 15,
      "s": 35,
      "t": 20,
      "q": 45,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_03": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "虎紋大黃蜂V1火",
    "race": "昆蟲",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 15,
      "s": 45,
      "t": 10,
      "q": 45,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_04": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "虎紋大黃蜂V1風",
    "race": "昆蟲",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 15,
      "s": 35,
      "t": 10,
      "q": 55,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_05": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "虎紋大黃蜂V2地",
    "race": "昆蟲",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 23,
      "s": 35,
      "t": 10,
      "q": 47,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_06": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "虎紋大黃蜂V2水",
    "race": "昆蟲",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 17,
      "s": 35,
      "t": 18,
      "q": 45,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_07": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "虎紋大黃蜂V2火",
    "race": "昆蟲",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 15,
      "s": 43,
      "t": 12,
      "q": 45,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_08": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "虎紋大黃蜂V2風",
    "race": "昆蟲",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 15,
      "s": 37,
      "t": 10,
      "q": 53,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_09": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "虎紋大黃蜂V3緋紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 15,
      "s": 42,
      "t": 10,
      "q": 48,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_10": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "虎紋大黃蜂V3橙",
    "race": "昆蟲",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 15,
      "s": 40,
      "t": 10,
      "q": 50,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_11": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "虎紋大黃蜂V3金",
    "race": "昆蟲",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 15,
      "s": 38,
      "t": 10,
      "q": 52,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_12": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "虎紋大黃蜂V3黄綠",
    "race": "昆蟲",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 20,
      "s": 35,
      "t": 10,
      "q": 50,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_13": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "虎紋大黃蜂V3翠",
    "race": "昆蟲",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 22,
      "s": 35,
      "t": 13,
      "q": 45,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_14": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "虎紋大黃蜂V3青",
    "race": "昆蟲",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 20,
      "s": 35,
      "t": 15,
      "q": 45,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_15": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "虎紋大黃蜂V3天藍",
    "race": "昆蟲",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 15,
      "s": 38,
      "t": 17,
      "q": 45,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_16": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "虎紋大黃蜂V3紫",
    "race": "昆蟲",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 15,
      "s": 40,
      "t": 15,
      "q": 45,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_17": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "虎紋大黃蜂V3粉紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 15,
      "s": 42,
      "t": 13,
      "q": 45,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_021_18": {
    "id": "021",
    "baseMonsterKey": "monster_021",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "虎紋大黃蜂V3暗影",
    "race": "昆蟲",
    "attributes": {},
    "bp": {
      "v": 17,
      "s": 37,
      "t": 12,
      "q": 47,
      "m": 7
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 221,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_01": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "鎧甲獨角仙V1地",
    "race": "昆蟲",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 45,
      "s": 30,
      "t": 40,
      "q": 5,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_02": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "鎧甲獨角仙V1水",
    "race": "昆蟲",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 35,
      "s": 30,
      "t": 50,
      "q": 5,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_03": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "鎧甲獨角仙V1火",
    "race": "昆蟲",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 35,
      "s": 40,
      "t": 40,
      "q": 5,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_04": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "鎧甲獨角仙V1風",
    "race": "昆蟲",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 35,
      "s": 30,
      "t": 40,
      "q": 15,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_05": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "鎧甲獨角仙V2地",
    "race": "昆蟲",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 43,
      "s": 30,
      "t": 40,
      "q": 7,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_06": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "鎧甲獨角仙V2水",
    "race": "昆蟲",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 37,
      "s": 30,
      "t": 48,
      "q": 5,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_07": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "鎧甲獨角仙V2火",
    "race": "昆蟲",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 35,
      "s": 38,
      "t": 42,
      "q": 5,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_08": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "鎧甲獨角仙V2風",
    "race": "昆蟲",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 35,
      "s": 32,
      "t": 40,
      "q": 13,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_09": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "鎧甲獨角仙V3緋紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 35,
      "s": 37,
      "t": 40,
      "q": 8,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_10": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "鎧甲獨角仙V3橙",
    "race": "昆蟲",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 35,
      "s": 35,
      "t": 40,
      "q": 10,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_11": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "鎧甲獨角仙V3金",
    "race": "昆蟲",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 33,
      "t": 40,
      "q": 12,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_12": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "鎧甲獨角仙V3黄綠",
    "race": "昆蟲",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 40,
      "s": 30,
      "t": 40,
      "q": 10,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_13": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "鎧甲獨角仙V3翠",
    "race": "昆蟲",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 42,
      "s": 30,
      "t": 43,
      "q": 5,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_14": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "鎧甲獨角仙V3青",
    "race": "昆蟲",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 40,
      "s": 30,
      "t": 45,
      "q": 5,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_15": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "鎧甲獨角仙V3天藍",
    "race": "昆蟲",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 33,
      "t": 47,
      "q": 5,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_16": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "鎧甲獨角仙V3紫",
    "race": "昆蟲",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 35,
      "s": 35,
      "t": 45,
      "q": 5,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_17": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "鎧甲獨角仙V3粉紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 35,
      "s": 37,
      "t": 43,
      "q": 5,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_022_18": {
    "id": "022",
    "baseMonsterKey": "monster_022",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "鎧甲獨角仙V3暗影",
    "race": "昆蟲",
    "attributes": {},
    "bp": {
      "v": 37,
      "s": 32,
      "t": 42,
      "q": 7,
      "m": 2
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 222,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_01": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "鐮刀螳螂V1地",
    "race": "昆蟲",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 30,
      "s": 42,
      "t": 15,
      "q": 33,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_02": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "鐮刀螳螂V1水",
    "race": "昆蟲",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 20,
      "s": 42,
      "t": 25,
      "q": 33,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_03": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "鐮刀螳螂V1火",
    "race": "昆蟲",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 20,
      "s": 52,
      "t": 15,
      "q": 33,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_04": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "鐮刀螳螂V1風",
    "race": "昆蟲",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 20,
      "s": 42,
      "t": 15,
      "q": 43,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_05": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "鐮刀螳螂V2地",
    "race": "昆蟲",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 28,
      "s": 42,
      "t": 15,
      "q": 35,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_06": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "鐮刀螳螂V2水",
    "race": "昆蟲",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 22,
      "s": 42,
      "t": 23,
      "q": 33,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_07": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "鐮刀螳螂V2火",
    "race": "昆蟲",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 20,
      "s": 50,
      "t": 17,
      "q": 33,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_08": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "鐮刀螳螂V2風",
    "race": "昆蟲",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 20,
      "s": 44,
      "t": 15,
      "q": 41,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_09": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "鐮刀螳螂V3緋紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 20,
      "s": 49,
      "t": 15,
      "q": 36,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_10": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "鐮刀螳螂V3橙",
    "race": "昆蟲",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 20,
      "s": 47,
      "t": 15,
      "q": 38,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_11": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "鐮刀螳螂V3金",
    "race": "昆蟲",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 20,
      "s": 45,
      "t": 15,
      "q": 40,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_12": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "鐮刀螳螂V3黄綠",
    "race": "昆蟲",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 25,
      "s": 42,
      "t": 15,
      "q": 38,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_13": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "鐮刀螳螂V3翠",
    "race": "昆蟲",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 27,
      "s": 42,
      "t": 18,
      "q": 33,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_14": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "鐮刀螳螂V3青",
    "race": "昆蟲",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 25,
      "s": 42,
      "t": 20,
      "q": 33,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_15": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "鐮刀螳螂V3天藍",
    "race": "昆蟲",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 20,
      "s": 45,
      "t": 22,
      "q": 33,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_16": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "鐮刀螳螂V3紫",
    "race": "昆蟲",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 20,
      "s": 47,
      "t": 20,
      "q": 33,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_17": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "鐮刀螳螂V3粉紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 20,
      "s": 49,
      "t": 18,
      "q": 33,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_023_18": {
    "id": "023",
    "baseMonsterKey": "monster_023",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "鐮刀螳螂V3暗影",
    "race": "昆蟲",
    "attributes": {},
    "bp": {
      "v": 22,
      "s": 44,
      "t": 17,
      "q": 35,
      "m": 2
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 223,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_01": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "冰晶蟬V1地",
    "race": "昆蟲",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 28,
      "s": 12,
      "t": 15,
      "q": 25,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_02": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "冰晶蟬V1水",
    "race": "昆蟲",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 18,
      "s": 12,
      "t": 25,
      "q": 25,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_03": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "冰晶蟬V1火",
    "race": "昆蟲",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 18,
      "s": 22,
      "t": 15,
      "q": 25,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_04": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "冰晶蟬V1風",
    "race": "昆蟲",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 18,
      "s": 12,
      "t": 15,
      "q": 35,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_05": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "冰晶蟬V2地",
    "race": "昆蟲",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 26,
      "s": 12,
      "t": 15,
      "q": 27,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_06": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "冰晶蟬V2水",
    "race": "昆蟲",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 20,
      "s": 12,
      "t": 23,
      "q": 25,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_07": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "冰晶蟬V2火",
    "race": "昆蟲",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 18,
      "s": 20,
      "t": 17,
      "q": 25,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_08": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "冰晶蟬V2風",
    "race": "昆蟲",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 18,
      "s": 14,
      "t": 15,
      "q": 33,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_09": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "冰晶蟬V3緋紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 18,
      "s": 19,
      "t": 15,
      "q": 28,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_10": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "冰晶蟬V3橙",
    "race": "昆蟲",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 18,
      "s": 17,
      "t": 15,
      "q": 30,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_11": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "冰晶蟬V3金",
    "race": "昆蟲",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 18,
      "s": 15,
      "t": 15,
      "q": 32,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_12": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "冰晶蟬V3黄綠",
    "race": "昆蟲",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 23,
      "s": 12,
      "t": 15,
      "q": 30,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_13": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "冰晶蟬V3翠",
    "race": "昆蟲",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 25,
      "s": 12,
      "t": 18,
      "q": 25,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_14": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "冰晶蟬V3青",
    "race": "昆蟲",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 23,
      "s": 12,
      "t": 20,
      "q": 25,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_15": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "冰晶蟬V3天藍",
    "race": "昆蟲",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 18,
      "s": 15,
      "t": 22,
      "q": 25,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_16": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "冰晶蟬V3紫",
    "race": "昆蟲",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 18,
      "s": 17,
      "t": 20,
      "q": 25,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_17": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "冰晶蟬V3粉紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 18,
      "s": 19,
      "t": 18,
      "q": 25,
      "m": 40
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_024_18": {
    "id": "024",
    "baseMonsterKey": "monster_024",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "冰晶蟬V3暗影",
    "race": "昆蟲",
    "attributes": {},
    "bp": {
      "v": 20,
      "s": 14,
      "t": 17,
      "q": 27,
      "m": 42
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 224,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_01": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "噴火蟻V1地",
    "race": "昆蟲",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 35,
      "s": 38,
      "t": 20,
      "q": 22,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_02": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "噴火蟻V1水",
    "race": "昆蟲",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 25,
      "s": 38,
      "t": 30,
      "q": 22,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_03": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "噴火蟻V1火",
    "race": "昆蟲",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 25,
      "s": 48,
      "t": 20,
      "q": 22,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_04": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "噴火蟻V1風",
    "race": "昆蟲",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 25,
      "s": 38,
      "t": 20,
      "q": 32,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_05": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "噴火蟻V2地",
    "race": "昆蟲",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 33,
      "s": 38,
      "t": 20,
      "q": 24,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_06": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "噴火蟻V2水",
    "race": "昆蟲",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 27,
      "s": 38,
      "t": 28,
      "q": 22,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_07": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "噴火蟻V2火",
    "race": "昆蟲",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 25,
      "s": 46,
      "t": 22,
      "q": 22,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_08": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "噴火蟻V2風",
    "race": "昆蟲",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 25,
      "s": 40,
      "t": 20,
      "q": 30,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_09": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "噴火蟻V3緋紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 25,
      "s": 45,
      "t": 20,
      "q": 25,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_10": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "噴火蟻V3橙",
    "race": "昆蟲",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 25,
      "s": 43,
      "t": 20,
      "q": 27,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_11": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "噴火蟻V3金",
    "race": "昆蟲",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 41,
      "t": 20,
      "q": 29,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_12": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "噴火蟻V3黄綠",
    "race": "昆蟲",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 30,
      "s": 38,
      "t": 20,
      "q": 27,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_13": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "噴火蟻V3翠",
    "race": "昆蟲",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 32,
      "s": 38,
      "t": 23,
      "q": 22,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_14": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "噴火蟻V3青",
    "race": "昆蟲",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 30,
      "s": 38,
      "t": 25,
      "q": 22,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_15": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "噴火蟻V3天藍",
    "race": "昆蟲",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 41,
      "t": 27,
      "q": 22,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_16": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "噴火蟻V3紫",
    "race": "昆蟲",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 25,
      "s": 43,
      "t": 25,
      "q": 22,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_17": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "噴火蟻V3粉紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 25,
      "s": 45,
      "t": 23,
      "q": 22,
      "m": 5
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_025_18": {
    "id": "025",
    "baseMonsterKey": "monster_025",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "噴火蟻V3暗影",
    "race": "昆蟲",
    "attributes": {},
    "bp": {
      "v": 27,
      "s": 40,
      "t": 22,
      "q": 24,
      "m": 7
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 225,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_01": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "幻紫蝴蝶V1地",
    "race": "昆蟲",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 25,
      "s": 5,
      "t": 10,
      "q": 30,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_02": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "幻紫蝴蝶V1水",
    "race": "昆蟲",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 15,
      "s": 5,
      "t": 20,
      "q": 30,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_03": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "幻紫蝴蝶V1火",
    "race": "昆蟲",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 15,
      "s": 15,
      "t": 10,
      "q": 30,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_04": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "幻紫蝴蝶V1風",
    "race": "昆蟲",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 15,
      "s": 5,
      "t": 10,
      "q": 40,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_05": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "幻紫蝴蝶V2地",
    "race": "昆蟲",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 23,
      "s": 5,
      "t": 10,
      "q": 32,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_06": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "幻紫蝴蝶V2水",
    "race": "昆蟲",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 17,
      "s": 5,
      "t": 18,
      "q": 30,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_07": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "幻紫蝴蝶V2火",
    "race": "昆蟲",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 15,
      "s": 13,
      "t": 12,
      "q": 30,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_08": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "幻紫蝴蝶V2風",
    "race": "昆蟲",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 15,
      "s": 7,
      "t": 10,
      "q": 38,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_09": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "幻紫蝴蝶V3緋紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 15,
      "s": 12,
      "t": 10,
      "q": 33,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_10": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "幻紫蝴蝶V3橙",
    "race": "昆蟲",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 15,
      "s": 10,
      "t": 10,
      "q": 35,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_11": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "幻紫蝴蝶V3金",
    "race": "昆蟲",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 15,
      "s": 8,
      "t": 10,
      "q": 37,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_12": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "幻紫蝴蝶V3黄綠",
    "race": "昆蟲",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 20,
      "s": 5,
      "t": 10,
      "q": 35,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_13": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "幻紫蝴蝶V3翠",
    "race": "昆蟲",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 22,
      "s": 5,
      "t": 13,
      "q": 30,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_14": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "幻紫蝴蝶V3青",
    "race": "昆蟲",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 20,
      "s": 5,
      "t": 15,
      "q": 30,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_15": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "幻紫蝴蝶V3天藍",
    "race": "昆蟲",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 15,
      "s": 8,
      "t": 17,
      "q": 30,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_16": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "幻紫蝴蝶V3紫",
    "race": "昆蟲",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 15,
      "s": 10,
      "t": 15,
      "q": 30,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_17": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "幻紫蝴蝶V3粉紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 15,
      "s": 12,
      "t": 13,
      "q": 30,
      "m": 50
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_026_18": {
    "id": "026",
    "baseMonsterKey": "monster_026",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "幻紫蝴蝶V3暗影",
    "race": "昆蟲",
    "attributes": {},
    "bp": {
      "v": 17,
      "s": 7,
      "t": 12,
      "q": 32,
      "m": 52
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 226,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_01": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "劇毒蠍子V1地",
    "race": "昆蟲",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 40,
      "s": 33,
      "t": 30,
      "q": 12,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_02": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "劇毒蠍子V1水",
    "race": "昆蟲",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 30,
      "s": 33,
      "t": 40,
      "q": 12,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_03": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "劇毒蠍子V1火",
    "race": "昆蟲",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 30,
      "s": 43,
      "t": 30,
      "q": 12,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_04": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "劇毒蠍子V1風",
    "race": "昆蟲",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 30,
      "s": 33,
      "t": 30,
      "q": 22,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_05": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "劇毒蠍子V2地",
    "race": "昆蟲",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 38,
      "s": 33,
      "t": 30,
      "q": 14,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_06": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "劇毒蠍子V2水",
    "race": "昆蟲",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 32,
      "s": 33,
      "t": 38,
      "q": 12,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_07": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "劇毒蠍子V2火",
    "race": "昆蟲",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 30,
      "s": 41,
      "t": 32,
      "q": 12,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_08": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "劇毒蠍子V2風",
    "race": "昆蟲",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 30,
      "s": 35,
      "t": 30,
      "q": 20,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_09": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "劇毒蠍子V3緋紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 30,
      "s": 40,
      "t": 30,
      "q": 15,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_10": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "劇毒蠍子V3橙",
    "race": "昆蟲",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 30,
      "s": 38,
      "t": 30,
      "q": 17,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_11": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "劇毒蠍子V3金",
    "race": "昆蟲",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 30,
      "s": 36,
      "t": 30,
      "q": 19,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_12": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "劇毒蠍子V3黄綠",
    "race": "昆蟲",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 35,
      "s": 33,
      "t": 30,
      "q": 17,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_13": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "劇毒蠍子V3翠",
    "race": "昆蟲",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 37,
      "s": 33,
      "t": 33,
      "q": 12,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_14": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "劇毒蠍子V3青",
    "race": "昆蟲",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 35,
      "s": 33,
      "t": 35,
      "q": 12,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_15": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "劇毒蠍子V3天藍",
    "race": "昆蟲",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 30,
      "s": 36,
      "t": 37,
      "q": 12,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_16": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "劇毒蠍子V3紫",
    "race": "昆蟲",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 30,
      "s": 38,
      "t": 35,
      "q": 12,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_17": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "劇毒蠍子V3粉紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 30,
      "s": 40,
      "t": 33,
      "q": 12,
      "m": 5
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_027_18": {
    "id": "027",
    "baseMonsterKey": "monster_027",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "劇毒蠍子V3暗影",
    "race": "昆蟲",
    "attributes": {},
    "bp": {
      "v": 32,
      "s": 35,
      "t": 32,
      "q": 14,
      "m": 7
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 227,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_01": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "跳躍蝗蟲V1地",
    "race": "昆蟲",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 32,
      "s": 28,
      "t": 15,
      "q": 40,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_02": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "跳躍蝗蟲V1水",
    "race": "昆蟲",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 22,
      "s": 28,
      "t": 25,
      "q": 40,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_03": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "跳躍蝗蟲V1火",
    "race": "昆蟲",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 22,
      "s": 38,
      "t": 15,
      "q": 40,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_04": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "跳躍蝗蟲V1風",
    "race": "昆蟲",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 22,
      "s": 28,
      "t": 15,
      "q": 50,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_05": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "跳躍蝗蟲V2地",
    "race": "昆蟲",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 30,
      "s": 28,
      "t": 15,
      "q": 42,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_06": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "跳躍蝗蟲V2水",
    "race": "昆蟲",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 24,
      "s": 28,
      "t": 23,
      "q": 40,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_07": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "跳躍蝗蟲V2火",
    "race": "昆蟲",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 22,
      "s": 36,
      "t": 17,
      "q": 40,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_08": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "跳躍蝗蟲V2風",
    "race": "昆蟲",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 22,
      "s": 30,
      "t": 15,
      "q": 48,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_09": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "跳躍蝗蟲V3緋紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 22,
      "s": 35,
      "t": 15,
      "q": 43,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_10": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "跳躍蝗蟲V3橙",
    "race": "昆蟲",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 22,
      "s": 33,
      "t": 15,
      "q": 45,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_11": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "跳躍蝗蟲V3金",
    "race": "昆蟲",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 22,
      "s": 31,
      "t": 15,
      "q": 47,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_12": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "跳躍蝗蟲V3黄綠",
    "race": "昆蟲",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 27,
      "s": 28,
      "t": 15,
      "q": 45,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_13": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "跳躍蝗蟲V3翠",
    "race": "昆蟲",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 29,
      "s": 28,
      "t": 18,
      "q": 40,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_14": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "跳躍蝗蟲V3青",
    "race": "昆蟲",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 27,
      "s": 28,
      "t": 20,
      "q": 40,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_15": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "跳躍蝗蟲V3天藍",
    "race": "昆蟲",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 22,
      "s": 31,
      "t": 22,
      "q": 40,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_16": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "跳躍蝗蟲V3紫",
    "race": "昆蟲",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 22,
      "s": 33,
      "t": 20,
      "q": 40,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_17": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "跳躍蝗蟲V3粉紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 22,
      "s": 35,
      "t": 18,
      "q": 40,
      "m": 5
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_028_18": {
    "id": "028",
    "baseMonsterKey": "monster_028",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "跳躍蝗蟲V3暗影",
    "race": "昆蟲",
    "attributes": {},
    "bp": {
      "v": 24,
      "s": 30,
      "t": 17,
      "q": 42,
      "m": 7
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 228,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_01": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "潛水龍蝨V1地",
    "race": "昆蟲",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 38,
      "s": 25,
      "t": 25,
      "q": 22,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_02": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "潛水龍蝨V1水",
    "race": "昆蟲",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 28,
      "s": 25,
      "t": 35,
      "q": 22,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_03": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "潛水龍蝨V1火",
    "race": "昆蟲",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 28,
      "s": 35,
      "t": 25,
      "q": 22,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_04": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "潛水龍蝨V1風",
    "race": "昆蟲",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 28,
      "s": 25,
      "t": 25,
      "q": 32,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_05": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "潛水龍蝨V2地",
    "race": "昆蟲",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 36,
      "s": 25,
      "t": 25,
      "q": 24,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_06": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "潛水龍蝨V2水",
    "race": "昆蟲",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 30,
      "s": 25,
      "t": 33,
      "q": 22,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_07": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "潛水龍蝨V2火",
    "race": "昆蟲",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 28,
      "s": 33,
      "t": 27,
      "q": 22,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_08": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "潛水龍蝨V2風",
    "race": "昆蟲",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 28,
      "s": 27,
      "t": 25,
      "q": 30,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_09": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "潛水龍蝨V3緋紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 28,
      "s": 32,
      "t": 25,
      "q": 25,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_10": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "潛水龍蝨V3橙",
    "race": "昆蟲",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 28,
      "s": 30,
      "t": 25,
      "q": 27,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_11": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "潛水龍蝨V3金",
    "race": "昆蟲",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 28,
      "s": 28,
      "t": 25,
      "q": 29,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_12": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "潛水龍蝨V3黄綠",
    "race": "昆蟲",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 33,
      "s": 25,
      "t": 25,
      "q": 27,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_13": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "潛水龍蝨V3翠",
    "race": "昆蟲",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 35,
      "s": 25,
      "t": 28,
      "q": 22,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_14": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "潛水龍蝨V3青",
    "race": "昆蟲",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 33,
      "s": 25,
      "t": 30,
      "q": 22,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_15": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "潛水龍蝨V3天藍",
    "race": "昆蟲",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 28,
      "s": 28,
      "t": 32,
      "q": 22,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_16": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "潛水龍蝨V3紫",
    "race": "昆蟲",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 28,
      "s": 30,
      "t": 30,
      "q": 22,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_17": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "潛水龍蝨V3粉紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 28,
      "s": 32,
      "t": 28,
      "q": 22,
      "m": 10
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_029_18": {
    "id": "029",
    "baseMonsterKey": "monster_029",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "潛水龍蝨V3暗影",
    "race": "昆蟲",
    "attributes": {},
    "bp": {
      "v": 30,
      "s": 27,
      "t": 27,
      "q": 24,
      "m": 12
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 229,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_01": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "金屬甲蟲V1地",
    "race": "昆蟲",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 42,
      "s": 32,
      "t": 35,
      "q": 11,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_02": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "金屬甲蟲V1水",
    "race": "昆蟲",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 32,
      "s": 32,
      "t": 45,
      "q": 11,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_03": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "金屬甲蟲V1火",
    "race": "昆蟲",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 32,
      "s": 42,
      "t": 35,
      "q": 11,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_04": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "金屬甲蟲V1風",
    "race": "昆蟲",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 32,
      "s": 32,
      "t": 35,
      "q": 21,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_05": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "金屬甲蟲V2地",
    "race": "昆蟲",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 40,
      "s": 32,
      "t": 35,
      "q": 13,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_06": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "金屬甲蟲V2水",
    "race": "昆蟲",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 34,
      "s": 32,
      "t": 43,
      "q": 11,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_07": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "金屬甲蟲V2火",
    "race": "昆蟲",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 32,
      "s": 40,
      "t": 37,
      "q": 11,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_08": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "金屬甲蟲V2風",
    "race": "昆蟲",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 32,
      "s": 34,
      "t": 35,
      "q": 19,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_09": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "金屬甲蟲V3緋紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 32,
      "s": 39,
      "t": 35,
      "q": 14,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_10": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "金屬甲蟲V3橙",
    "race": "昆蟲",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 32,
      "s": 37,
      "t": 35,
      "q": 16,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_11": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "金屬甲蟲V3金",
    "race": "昆蟲",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 32,
      "s": 35,
      "t": 35,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_12": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "金屬甲蟲V3黄綠",
    "race": "昆蟲",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 37,
      "s": 32,
      "t": 35,
      "q": 16,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_13": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "金屬甲蟲V3翠",
    "race": "昆蟲",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 39,
      "s": 32,
      "t": 38,
      "q": 11,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_14": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "金屬甲蟲V3青",
    "race": "昆蟲",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 37,
      "s": 32,
      "t": 40,
      "q": 11,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_15": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "金屬甲蟲V3天藍",
    "race": "昆蟲",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 32,
      "s": 35,
      "t": 42,
      "q": 11,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_16": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "金屬甲蟲V3紫",
    "race": "昆蟲",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 32,
      "s": 37,
      "t": 40,
      "q": 11,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_17": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "金屬甲蟲V3粉紅",
    "race": "昆蟲",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 32,
      "s": 39,
      "t": 38,
      "q": 11,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_030_18": {
    "id": "030",
    "baseMonsterKey": "monster_030",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "金屬甲蟲V3暗影",
    "race": "昆蟲",
    "attributes": {},
    "bp": {
      "v": 34,
      "s": 34,
      "t": 37,
      "q": 13,
      "m": 2
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 230,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_01": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "狂暴灰熊V1地",
    "race": "野獸",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 52,
      "s": 38,
      "t": 20,
      "q": 10,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_02": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "狂暴灰熊V1水",
    "race": "野獸",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 42,
      "s": 38,
      "t": 30,
      "q": 10,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_03": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "狂暴灰熊V1火",
    "race": "野獸",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 42,
      "s": 48,
      "t": 20,
      "q": 10,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_04": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "狂暴灰熊V1風",
    "race": "野獸",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 42,
      "s": 38,
      "t": 20,
      "q": 20,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_05": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "狂暴灰熊V2地",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 50,
      "s": 38,
      "t": 20,
      "q": 12,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_06": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "狂暴灰熊V2水",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 44,
      "s": 38,
      "t": 28,
      "q": 10,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_07": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "狂暴灰熊V2火",
    "race": "野獸",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 42,
      "s": 46,
      "t": 22,
      "q": 10,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_08": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "狂暴灰熊V2風",
    "race": "野獸",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 42,
      "s": 40,
      "t": 20,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_09": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "狂暴灰熊V3緋紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 42,
      "s": 45,
      "t": 20,
      "q": 13,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_10": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "狂暴灰熊V3橙",
    "race": "野獸",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 42,
      "s": 43,
      "t": 20,
      "q": 15,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_11": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "狂暴灰熊V3金",
    "race": "野獸",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 42,
      "s": 41,
      "t": 20,
      "q": 17,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_12": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "狂暴灰熊V3黄綠",
    "race": "野獸",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 47,
      "s": 38,
      "t": 20,
      "q": 15,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_13": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "狂暴灰熊V3翠",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 49,
      "s": 38,
      "t": 23,
      "q": 10,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_14": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "狂暴灰熊V3青",
    "race": "野獸",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 47,
      "s": 38,
      "t": 25,
      "q": 10,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_15": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "狂暴灰熊V3天藍",
    "race": "野獸",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 42,
      "s": 41,
      "t": 27,
      "q": 10,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_16": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "狂暴灰熊V3紫",
    "race": "野獸",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 42,
      "s": 43,
      "t": 25,
      "q": 10,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_17": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "狂暴灰熊V3粉紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 42,
      "s": 45,
      "t": 23,
      "q": 10,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_031_18": {
    "id": "031",
    "baseMonsterKey": "monster_031",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "狂暴灰熊V3暗影",
    "race": "野獸",
    "attributes": {},
    "bp": {
      "v": 44,
      "s": 40,
      "t": 22,
      "q": 12,
      "m": 2
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 231,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_01": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "疾風之狼V1地",
    "race": "野獸",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 35,
      "s": 32,
      "t": 15,
      "q": 38,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_02": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "疾風之狼V1水",
    "race": "野獸",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 25,
      "s": 32,
      "t": 25,
      "q": 38,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_03": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "疾風之狼V1火",
    "race": "野獸",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 25,
      "s": 42,
      "t": 15,
      "q": 38,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_04": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "疾風之狼V1風",
    "race": "野獸",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 25,
      "s": 32,
      "t": 15,
      "q": 48,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_05": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "疾風之狼V2地",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 33,
      "s": 32,
      "t": 15,
      "q": 40,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_06": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "疾風之狼V2水",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 27,
      "s": 32,
      "t": 23,
      "q": 38,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_07": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "疾風之狼V2火",
    "race": "野獸",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 25,
      "s": 40,
      "t": 17,
      "q": 38,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_08": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "疾風之狼V2風",
    "race": "野獸",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 25,
      "s": 34,
      "t": 15,
      "q": 46,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_09": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "疾風之狼V3緋紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 25,
      "s": 39,
      "t": 15,
      "q": 41,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_10": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "疾風之狼V3橙",
    "race": "野獸",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 25,
      "s": 37,
      "t": 15,
      "q": 43,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_11": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "疾風之狼V3金",
    "race": "野獸",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 35,
      "t": 15,
      "q": 45,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_12": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "疾風之狼V3黄綠",
    "race": "野獸",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 30,
      "s": 32,
      "t": 15,
      "q": 43,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_13": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "疾風之狼V3翠",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 32,
      "s": 32,
      "t": 18,
      "q": 38,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_14": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "疾風之狼V3青",
    "race": "野獸",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 30,
      "s": 32,
      "t": 20,
      "q": 38,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_15": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "疾風之狼V3天藍",
    "race": "野獸",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 35,
      "t": 22,
      "q": 38,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_16": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "疾風之狼V3紫",
    "race": "野獸",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 25,
      "s": 37,
      "t": 20,
      "q": 38,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_17": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "疾風之狼V3粉紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 25,
      "s": 39,
      "t": 18,
      "q": 38,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_032_18": {
    "id": "032",
    "baseMonsterKey": "monster_032",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "疾風之狼V3暗影",
    "race": "野獸",
    "attributes": {},
    "bp": {
      "v": 27,
      "s": 34,
      "t": 17,
      "q": 40,
      "m": 2
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 232,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_01": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "雪地白狐V1地",
    "race": "野獸",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 32,
      "s": 15,
      "t": 15,
      "q": 28,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_02": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "雪地白狐V1水",
    "race": "野獸",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 22,
      "s": 15,
      "t": 25,
      "q": 28,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_03": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "雪地白狐V1火",
    "race": "野獸",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 22,
      "s": 25,
      "t": 15,
      "q": 28,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_04": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "雪地白狐V1風",
    "race": "野獸",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 22,
      "s": 15,
      "t": 15,
      "q": 38,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_05": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "雪地白狐V2地",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 30,
      "s": 15,
      "t": 15,
      "q": 30,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_06": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "雪地白狐V2水",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 24,
      "s": 15,
      "t": 23,
      "q": 28,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_07": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "雪地白狐V2火",
    "race": "野獸",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 22,
      "s": 23,
      "t": 17,
      "q": 28,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_08": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "雪地白狐V2風",
    "race": "野獸",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 22,
      "s": 17,
      "t": 15,
      "q": 36,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_09": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "雪地白狐V3緋紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 22,
      "s": 22,
      "t": 15,
      "q": 31,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_10": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "雪地白狐V3橙",
    "race": "野獸",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 22,
      "s": 20,
      "t": 15,
      "q": 33,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_11": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "雪地白狐V3金",
    "race": "野獸",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 22,
      "s": 18,
      "t": 15,
      "q": 35,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_12": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "雪地白狐V3黄綠",
    "race": "野獸",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 27,
      "s": 15,
      "t": 15,
      "q": 33,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_13": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "雪地白狐V3翠",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 29,
      "s": 15,
      "t": 18,
      "q": 28,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_14": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "雪地白狐V3青",
    "race": "野獸",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 27,
      "s": 15,
      "t": 20,
      "q": 28,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_15": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "雪地白狐V3天藍",
    "race": "野獸",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 22,
      "s": 18,
      "t": 22,
      "q": 28,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_16": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "雪地白狐V3紫",
    "race": "野獸",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 22,
      "s": 20,
      "t": 20,
      "q": 28,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_17": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "雪地白狐V3粉紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 22,
      "s": 22,
      "t": 18,
      "q": 28,
      "m": 30
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_033_18": {
    "id": "033",
    "baseMonsterKey": "monster_033",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "雪地白狐V3暗影",
    "race": "野獸",
    "attributes": {},
    "bp": {
      "v": 24,
      "s": 17,
      "t": 17,
      "q": 30,
      "m": 32
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 233,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_01": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "劍齒虎V1地",
    "race": "野獸",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 40,
      "s": 45,
      "t": 18,
      "q": 17,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_02": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "劍齒虎V1水",
    "race": "野獸",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 30,
      "s": 45,
      "t": 28,
      "q": 17,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_03": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "劍齒虎V1火",
    "race": "野獸",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 30,
      "s": 55,
      "t": 18,
      "q": 17,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_04": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "劍齒虎V1風",
    "race": "野獸",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 30,
      "s": 45,
      "t": 18,
      "q": 27,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_05": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "劍齒虎V2地",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 38,
      "s": 45,
      "t": 18,
      "q": 19,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_06": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "劍齒虎V2水",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 32,
      "s": 45,
      "t": 26,
      "q": 17,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_07": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "劍齒虎V2火",
    "race": "野獸",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 30,
      "s": 53,
      "t": 20,
      "q": 17,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_08": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "劍齒虎V2風",
    "race": "野獸",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 30,
      "s": 47,
      "t": 18,
      "q": 25,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_09": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "劍齒虎V3緋紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 30,
      "s": 52,
      "t": 18,
      "q": 20,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_10": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "劍齒虎V3橙",
    "race": "野獸",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 30,
      "s": 50,
      "t": 18,
      "q": 22,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_11": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "劍齒虎V3金",
    "race": "野獸",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 30,
      "s": 48,
      "t": 18,
      "q": 24,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_12": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "劍齒虎V3黄綠",
    "race": "野獸",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 35,
      "s": 45,
      "t": 18,
      "q": 22,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_13": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "劍齒虎V3翠",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 37,
      "s": 45,
      "t": 21,
      "q": 17,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_14": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "劍齒虎V3青",
    "race": "野獸",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 35,
      "s": 45,
      "t": 23,
      "q": 17,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_15": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "劍齒虎V3天藍",
    "race": "野獸",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 30,
      "s": 48,
      "t": 25,
      "q": 17,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_16": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "劍齒虎V3紫",
    "race": "野獸",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 30,
      "s": 50,
      "t": 23,
      "q": 17,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_17": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "劍齒虎V3粉紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 30,
      "s": 52,
      "t": 21,
      "q": 17,
      "m": 0
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_034_18": {
    "id": "034",
    "baseMonsterKey": "monster_034",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "劍齒虎V3暗影",
    "race": "野獸",
    "attributes": {},
    "bp": {
      "v": 32,
      "s": 47,
      "t": 20,
      "q": 19,
      "m": 2
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 234,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_01": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "鋼鐵野豬V1地",
    "race": "野獸",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 58,
      "s": 30,
      "t": 35,
      "q": 7,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_02": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "鋼鐵野豬V1水",
    "race": "野獸",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 48,
      "s": 30,
      "t": 45,
      "q": 7,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_03": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "鋼鐵野豬V1火",
    "race": "野獸",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 48,
      "s": 40,
      "t": 35,
      "q": 7,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_04": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "鋼鐵野豬V1風",
    "race": "野獸",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 48,
      "s": 30,
      "t": 35,
      "q": 17,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_05": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "鋼鐵野豬V2地",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 56,
      "s": 30,
      "t": 35,
      "q": 9,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_06": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "鋼鐵野豬V2水",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 50,
      "s": 30,
      "t": 43,
      "q": 7,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_07": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "鋼鐵野豬V2火",
    "race": "野獸",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 48,
      "s": 38,
      "t": 37,
      "q": 7,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_08": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "鋼鐵野豬V2風",
    "race": "野獸",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 48,
      "s": 32,
      "t": 35,
      "q": 15,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_09": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "鋼鐵野豬V3緋紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 48,
      "s": 37,
      "t": 35,
      "q": 10,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_10": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "鋼鐵野豬V3橙",
    "race": "野獸",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 48,
      "s": 35,
      "t": 35,
      "q": 12,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_11": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "鋼鐵野豬V3金",
    "race": "野獸",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 48,
      "s": 33,
      "t": 35,
      "q": 14,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_12": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "鋼鐵野豬V3黄綠",
    "race": "野獸",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 53,
      "s": 30,
      "t": 35,
      "q": 12,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_13": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "鋼鐵野豬V3翠",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 55,
      "s": 30,
      "t": 38,
      "q": 7,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_14": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "鋼鐵野豬V3青",
    "race": "野獸",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 53,
      "s": 30,
      "t": 40,
      "q": 7,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_15": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "鋼鐵野豬V3天藍",
    "race": "野獸",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 48,
      "s": 33,
      "t": 42,
      "q": 7,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_16": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "鋼鐵野豬V3紫",
    "race": "野獸",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 48,
      "s": 35,
      "t": 40,
      "q": 7,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_17": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "鋼鐵野豬V3粉紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 48,
      "s": 37,
      "t": 38,
      "q": 7,
      "m": 0
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_035_18": {
    "id": "035",
    "baseMonsterKey": "monster_035",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "鋼鐵野豬V3暗影",
    "race": "野獸",
    "attributes": {},
    "bp": {
      "v": 50,
      "s": 32,
      "t": 37,
      "q": 9,
      "m": 2
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 235,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_01": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "幻影豹V1地",
    "race": "野獸",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 30,
      "s": 35,
      "t": 12,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_02": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "幻影豹V1水",
    "race": "野獸",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 20,
      "s": 35,
      "t": 22,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_03": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "幻影豹V1火",
    "race": "野獸",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 20,
      "s": 45,
      "t": 12,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_04": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "幻影豹V1風",
    "race": "野獸",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 20,
      "s": 35,
      "t": 12,
      "q": 53,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_05": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "幻影豹V2地",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 28,
      "s": 35,
      "t": 12,
      "q": 45,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_06": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "幻影豹V2水",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 22,
      "s": 35,
      "t": 20,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_07": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "幻影豹V2火",
    "race": "野獸",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 20,
      "s": 43,
      "t": 14,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_08": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "幻影豹V2風",
    "race": "野獸",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 20,
      "s": 37,
      "t": 12,
      "q": 51,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_09": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "幻影豹V3緋紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 20,
      "s": 42,
      "t": 12,
      "q": 46,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_10": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "幻影豹V3橙",
    "race": "野獸",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 20,
      "s": 40,
      "t": 12,
      "q": 48,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_11": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "幻影豹V3金",
    "race": "野獸",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 20,
      "s": 38,
      "t": 12,
      "q": 50,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_12": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "幻影豹V3黄綠",
    "race": "野獸",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 25,
      "s": 35,
      "t": 12,
      "q": 48,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_13": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "幻影豹V3翠",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 27,
      "s": 35,
      "t": 15,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_14": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "幻影豹V3青",
    "race": "野獸",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 25,
      "s": 35,
      "t": 17,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_15": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "幻影豹V3天藍",
    "race": "野獸",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 20,
      "s": 38,
      "t": 19,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_16": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "幻影豹V3紫",
    "race": "野獸",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 20,
      "s": 40,
      "t": 17,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_17": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "幻影豹V3粉紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 20,
      "s": 42,
      "t": 15,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_036_18": {
    "id": "036",
    "baseMonsterKey": "monster_036",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "幻影豹V3暗影",
    "race": "野獸",
    "attributes": {},
    "bp": {
      "v": 22,
      "s": 37,
      "t": 14,
      "q": 45,
      "m": 2
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 236,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_01": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "熔岩犬V1地",
    "race": "野獸",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 42,
      "s": 35,
      "t": 25,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_02": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "熔岩犬V1水",
    "race": "野獸",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 32,
      "s": 35,
      "t": 35,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_03": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "熔岩犬V1火",
    "race": "野獸",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 32,
      "s": 45,
      "t": 25,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_04": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "熔岩犬V1風",
    "race": "野獸",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 32,
      "s": 35,
      "t": 25,
      "q": 28,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_05": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "熔岩犬V2地",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 40,
      "s": 35,
      "t": 25,
      "q": 20,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_06": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "熔岩犬V2水",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 34,
      "s": 35,
      "t": 33,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_07": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "熔岩犬V2火",
    "race": "野獸",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 32,
      "s": 43,
      "t": 27,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_08": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "熔岩犬V2風",
    "race": "野獸",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 32,
      "s": 37,
      "t": 25,
      "q": 26,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_09": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "熔岩犬V3緋紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 32,
      "s": 42,
      "t": 25,
      "q": 21,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_10": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "熔岩犬V3橙",
    "race": "野獸",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 32,
      "s": 40,
      "t": 25,
      "q": 23,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_11": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "熔岩犬V3金",
    "race": "野獸",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 32,
      "s": 38,
      "t": 25,
      "q": 25,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_12": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "熔岩犬V3黄綠",
    "race": "野獸",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 37,
      "s": 35,
      "t": 25,
      "q": 23,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_13": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "熔岩犬V3翠",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 39,
      "s": 35,
      "t": 28,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_14": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "熔岩犬V3青",
    "race": "野獸",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 37,
      "s": 35,
      "t": 30,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_15": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "熔岩犬V3天藍",
    "race": "野獸",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 32,
      "s": 38,
      "t": 32,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_16": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "熔岩犬V3紫",
    "race": "野獸",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 32,
      "s": 40,
      "t": 30,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_17": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "熔岩犬V3粉紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 32,
      "s": 42,
      "t": 28,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_037_18": {
    "id": "037",
    "baseMonsterKey": "monster_037",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "熔岩犬V3暗影",
    "race": "野獸",
    "attributes": {},
    "bp": {
      "v": 34,
      "s": 37,
      "t": 27,
      "q": 20,
      "m": 2
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 237,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_01": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "潮汐海豹V1地",
    "race": "野獸",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 55,
      "s": 15,
      "t": 25,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_02": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "潮汐海豹V1水",
    "race": "野獸",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 45,
      "s": 15,
      "t": 35,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_03": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "潮汐海豹V1火",
    "race": "野獸",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 45,
      "s": 25,
      "t": 25,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_04": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "潮汐海豹V1風",
    "race": "野獸",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 45,
      "s": 15,
      "t": 25,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_05": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "潮汐海豹V2地",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 53,
      "s": 15,
      "t": 25,
      "q": 12,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_06": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "潮汐海豹V2水",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 47,
      "s": 15,
      "t": 33,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_07": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "潮汐海豹V2火",
    "race": "野獸",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 45,
      "s": 23,
      "t": 27,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_08": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "潮汐海豹V2風",
    "race": "野獸",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 45,
      "s": 17,
      "t": 25,
      "q": 18,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_09": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "潮汐海豹V3緋紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 45,
      "s": 22,
      "t": 25,
      "q": 13,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_10": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "潮汐海豹V3橙",
    "race": "野獸",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 45,
      "s": 20,
      "t": 25,
      "q": 15,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_11": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "潮汐海豹V3金",
    "race": "野獸",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 45,
      "s": 18,
      "t": 25,
      "q": 17,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_12": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "潮汐海豹V3黄綠",
    "race": "野獸",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 50,
      "s": 15,
      "t": 25,
      "q": 15,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_13": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "潮汐海豹V3翠",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 52,
      "s": 15,
      "t": 28,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_14": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "潮汐海豹V3青",
    "race": "野獸",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 50,
      "s": 15,
      "t": 30,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_15": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "潮汐海豹V3天藍",
    "race": "野獸",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 45,
      "s": 18,
      "t": 32,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_16": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "潮汐海豹V3紫",
    "race": "野獸",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 45,
      "s": 20,
      "t": 30,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_17": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "潮汐海豹V3粉紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 45,
      "s": 22,
      "t": 28,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_038_18": {
    "id": "038",
    "baseMonsterKey": "monster_038",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "潮汐海豹V3暗影",
    "race": "野獸",
    "attributes": {},
    "bp": {
      "v": 47,
      "s": 17,
      "t": 27,
      "q": 12,
      "m": 17
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 238,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_01": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "雷鳴金剛V1地",
    "race": "野獸",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 45,
      "s": 40,
      "t": 20,
      "q": 15,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_02": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "雷鳴金剛V1水",
    "race": "野獸",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 35,
      "s": 40,
      "t": 30,
      "q": 15,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_03": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "雷鳴金剛V1火",
    "race": "野獸",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 35,
      "s": 50,
      "t": 20,
      "q": 15,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_04": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "雷鳴金剛V1風",
    "race": "野獸",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 35,
      "s": 40,
      "t": 20,
      "q": 25,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_05": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "雷鳴金剛V2地",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 43,
      "s": 40,
      "t": 20,
      "q": 17,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_06": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "雷鳴金剛V2水",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 37,
      "s": 40,
      "t": 28,
      "q": 15,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_07": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "雷鳴金剛V2火",
    "race": "野獸",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 35,
      "s": 48,
      "t": 22,
      "q": 15,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_08": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "雷鳴金剛V2風",
    "race": "野獸",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 35,
      "s": 42,
      "t": 20,
      "q": 23,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_09": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "雷鳴金剛V3緋紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 35,
      "s": 47,
      "t": 20,
      "q": 18,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_10": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "雷鳴金剛V3橙",
    "race": "野獸",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 35,
      "s": 45,
      "t": 20,
      "q": 20,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_11": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "雷鳴金剛V3金",
    "race": "野獸",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 43,
      "t": 20,
      "q": 22,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_12": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "雷鳴金剛V3黄綠",
    "race": "野獸",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 20,
      "q": 20,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_13": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "雷鳴金剛V3翠",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 42,
      "s": 40,
      "t": 23,
      "q": 15,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_14": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "雷鳴金剛V3青",
    "race": "野獸",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 25,
      "q": 15,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_15": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "雷鳴金剛V3天藍",
    "race": "野獸",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 43,
      "t": 27,
      "q": 15,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_16": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "雷鳴金剛V3紫",
    "race": "野獸",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 35,
      "s": 45,
      "t": 25,
      "q": 15,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_17": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "雷鳴金剛V3粉紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 35,
      "s": 47,
      "t": 23,
      "q": 15,
      "m": 0
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_039_18": {
    "id": "039",
    "baseMonsterKey": "monster_039",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "雷鳴金剛V3暗影",
    "race": "野獸",
    "attributes": {},
    "bp": {
      "v": 37,
      "s": 42,
      "t": 22,
      "q": 17,
      "m": 2
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 239,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_01": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "智慧之猿V1地",
    "race": "野獸",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 38,
      "s": 20,
      "t": 20,
      "q": 22,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_02": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "智慧之猿V1水",
    "race": "野獸",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 28,
      "s": 20,
      "t": 30,
      "q": 22,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_03": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "智慧之猿V1火",
    "race": "野獸",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 28,
      "s": 30,
      "t": 20,
      "q": 22,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_04": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "智慧之猿V1風",
    "race": "野獸",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 28,
      "s": 20,
      "t": 20,
      "q": 32,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_05": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "智慧之猿V2地",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 36,
      "s": 20,
      "t": 20,
      "q": 24,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_06": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "智慧之猿V2水",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 30,
      "s": 20,
      "t": 28,
      "q": 22,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_07": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "智慧之猿V2火",
    "race": "野獸",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 28,
      "s": 28,
      "t": 22,
      "q": 22,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_08": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "智慧之猿V2風",
    "race": "野獸",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 28,
      "s": 22,
      "t": 20,
      "q": 30,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_09": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "智慧之猿V3緋紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 28,
      "s": 27,
      "t": 20,
      "q": 25,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_10": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "智慧之猿V3橙",
    "race": "野獸",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 28,
      "s": 25,
      "t": 20,
      "q": 27,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_11": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "智慧之猿V3金",
    "race": "野獸",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 28,
      "s": 23,
      "t": 20,
      "q": 29,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_12": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "智慧之猿V3黄綠",
    "race": "野獸",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 33,
      "s": 20,
      "t": 20,
      "q": 27,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_13": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "智慧之猿V3翠",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 35,
      "s": 20,
      "t": 23,
      "q": 22,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_14": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "智慧之猿V3青",
    "race": "野獸",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 33,
      "s": 20,
      "t": 25,
      "q": 22,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_15": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "智慧之猿V3天藍",
    "race": "野獸",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 28,
      "s": 23,
      "t": 27,
      "q": 22,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_16": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "智慧之猿V3紫",
    "race": "野獸",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 28,
      "s": 25,
      "t": 25,
      "q": 22,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_17": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "智慧之猿V3粉紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 28,
      "s": 27,
      "t": 23,
      "q": 22,
      "m": 20
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_040_18": {
    "id": "040",
    "baseMonsterKey": "monster_040",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "智慧之猿V3暗影",
    "race": "野獸",
    "attributes": {},
    "bp": {
      "v": 30,
      "s": 22,
      "t": 22,
      "q": 24,
      "m": 22
    },
    "skillSlot": 9,
    "drops": [
      {
        "itemId": 240,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_01": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "地穴幼龍V1地",
    "race": "龍",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 50,
      "s": 35,
      "t": 35,
      "q": 15,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_02": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "地穴幼龍V1水",
    "race": "龍",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 40,
      "s": 35,
      "t": 45,
      "q": 15,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_03": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "地穴幼龍V1火",
    "race": "龍",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 40,
      "s": 45,
      "t": 35,
      "q": 15,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_04": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "地穴幼龍V1風",
    "race": "龍",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 40,
      "s": 35,
      "t": 35,
      "q": 25,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_05": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "地穴幼龍V2地",
    "race": "龍",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 48,
      "s": 35,
      "t": 35,
      "q": 17,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_06": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "地穴幼龍V2水",
    "race": "龍",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 42,
      "s": 35,
      "t": 43,
      "q": 15,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_07": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "地穴幼龍V2火",
    "race": "龍",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 40,
      "s": 43,
      "t": 37,
      "q": 15,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_08": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "地穴幼龍V2風",
    "race": "龍",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 40,
      "s": 37,
      "t": 35,
      "q": 23,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_09": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "地穴幼龍V3緋紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 40,
      "s": 42,
      "t": 35,
      "q": 18,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_10": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "地穴幼龍V3橙",
    "race": "龍",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 35,
      "q": 20,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_11": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "地穴幼龍V3金",
    "race": "龍",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 40,
      "s": 38,
      "t": 35,
      "q": 22,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_12": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "地穴幼龍V3黄綠",
    "race": "龍",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 45,
      "s": 35,
      "t": 35,
      "q": 20,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_13": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "地穴幼龍V3翠",
    "race": "龍",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 47,
      "s": 35,
      "t": 38,
      "q": 15,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_14": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "地穴幼龍V3青",
    "race": "龍",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 45,
      "s": 35,
      "t": 40,
      "q": 15,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_15": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "地穴幼龍V3天藍",
    "race": "龍",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 40,
      "s": 38,
      "t": 42,
      "q": 15,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_16": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "地穴幼龍V3紫",
    "race": "龍",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 40,
      "q": 15,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_17": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "地穴幼龍V3粉紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 40,
      "s": 42,
      "t": 38,
      "q": 15,
      "m": 15
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_041_18": {
    "id": "041",
    "baseMonsterKey": "monster_041",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "地穴幼龍V3暗影",
    "race": "龍",
    "attributes": {},
    "bp": {
      "v": 42,
      "s": 37,
      "t": 37,
      "q": 17,
      "m": 17
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 241,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_01": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "噴火飛龍V1地",
    "race": "龍",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 45,
      "s": 40,
      "t": 25,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_02": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "噴火飛龍V1水",
    "race": "龍",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 35,
      "s": 40,
      "t": 35,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_03": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "噴火飛龍V1火",
    "race": "龍",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 35,
      "s": 50,
      "t": 25,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_04": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "噴火飛龍V1風",
    "race": "龍",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 35,
      "s": 40,
      "t": 25,
      "q": 35,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_05": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "噴火飛龍V2地",
    "race": "龍",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 43,
      "s": 40,
      "t": 25,
      "q": 27,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_06": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "噴火飛龍V2水",
    "race": "龍",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 37,
      "s": 40,
      "t": 33,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_07": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "噴火飛龍V2火",
    "race": "龍",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 35,
      "s": 48,
      "t": 27,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_08": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "噴火飛龍V2風",
    "race": "龍",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 35,
      "s": 42,
      "t": 25,
      "q": 33,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_09": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "噴火飛龍V3緋紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 35,
      "s": 47,
      "t": 25,
      "q": 28,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_10": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "噴火飛龍V3橙",
    "race": "龍",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 35,
      "s": 45,
      "t": 25,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_11": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "噴火飛龍V3金",
    "race": "龍",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 43,
      "t": 25,
      "q": 32,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_12": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "噴火飛龍V3黄綠",
    "race": "龍",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 25,
      "q": 30,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_13": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "噴火飛龍V3翠",
    "race": "龍",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 42,
      "s": 40,
      "t": 28,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_14": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "噴火飛龍V3青",
    "race": "龍",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 30,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_15": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "噴火飛龍V3天藍",
    "race": "龍",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 43,
      "t": 32,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_16": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "噴火飛龍V3紫",
    "race": "龍",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 35,
      "s": 45,
      "t": 30,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_17": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "噴火飛龍V3粉紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 35,
      "s": 47,
      "t": 28,
      "q": 25,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_042_18": {
    "id": "042",
    "baseMonsterKey": "monster_042",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "噴火飛龍V3暗影",
    "race": "龍",
    "attributes": {},
    "bp": {
      "v": 37,
      "s": 42,
      "t": 27,
      "q": 27,
      "m": 17
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 242,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_01": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "深海巨龍V1地",
    "race": "龍",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 55,
      "s": 30,
      "t": 30,
      "q": 15,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_02": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "深海巨龍V1水",
    "race": "龍",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 45,
      "s": 30,
      "t": 40,
      "q": 15,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_03": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "深海巨龍V1火",
    "race": "龍",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 45,
      "s": 40,
      "t": 30,
      "q": 15,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_04": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "深海巨龍V1風",
    "race": "龍",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 45,
      "s": 30,
      "t": 30,
      "q": 25,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_05": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "深海巨龍V2地",
    "race": "龍",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 53,
      "s": 30,
      "t": 30,
      "q": 17,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_06": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "深海巨龍V2水",
    "race": "龍",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 47,
      "s": 30,
      "t": 38,
      "q": 15,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_07": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "深海巨龍V2火",
    "race": "龍",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 45,
      "s": 38,
      "t": 32,
      "q": 15,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_08": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "深海巨龍V2風",
    "race": "龍",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 45,
      "s": 32,
      "t": 30,
      "q": 23,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_09": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "深海巨龍V3緋紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 45,
      "s": 37,
      "t": 30,
      "q": 18,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_10": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "深海巨龍V3橙",
    "race": "龍",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 45,
      "s": 35,
      "t": 30,
      "q": 20,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_11": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "深海巨龍V3金",
    "race": "龍",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 45,
      "s": 33,
      "t": 30,
      "q": 22,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_12": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "深海巨龍V3黄綠",
    "race": "龍",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 50,
      "s": 30,
      "t": 30,
      "q": 20,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_13": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "深海巨龍V3翠",
    "race": "龍",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 52,
      "s": 30,
      "t": 33,
      "q": 15,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_14": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "深海巨龍V3青",
    "race": "龍",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 50,
      "s": 30,
      "t": 35,
      "q": 15,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_15": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "深海巨龍V3天藍",
    "race": "龍",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 45,
      "s": 33,
      "t": 37,
      "q": 15,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_16": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "深海巨龍V3紫",
    "race": "龍",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 45,
      "s": 35,
      "t": 35,
      "q": 15,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_17": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "深海巨龍V3粉紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 45,
      "s": 37,
      "t": 33,
      "q": 15,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_043_18": {
    "id": "043",
    "baseMonsterKey": "monster_043",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "深海巨龍V3暗影",
    "race": "龍",
    "attributes": {},
    "bp": {
      "v": 47,
      "s": 32,
      "t": 32,
      "q": 17,
      "m": 22
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 243,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_01": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "雲端神龍V1地",
    "race": "龍",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 40,
      "s": 25,
      "t": 25,
      "q": 40,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_02": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "雲端神龍V1水",
    "race": "龍",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 30,
      "s": 25,
      "t": 35,
      "q": 40,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_03": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "雲端神龍V1火",
    "race": "龍",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 30,
      "s": 35,
      "t": 25,
      "q": 40,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_04": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "雲端神龍V1風",
    "race": "龍",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 30,
      "s": 25,
      "t": 25,
      "q": 50,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_05": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "雲端神龍V2地",
    "race": "龍",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 38,
      "s": 25,
      "t": 25,
      "q": 42,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_06": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "雲端神龍V2水",
    "race": "龍",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 32,
      "s": 25,
      "t": 33,
      "q": 40,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_07": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "雲端神龍V2火",
    "race": "龍",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 30,
      "s": 33,
      "t": 27,
      "q": 40,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_08": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "雲端神龍V2風",
    "race": "龍",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 30,
      "s": 27,
      "t": 25,
      "q": 48,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_09": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "雲端神龍V3緋紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 30,
      "s": 32,
      "t": 25,
      "q": 43,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_10": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "雲端神龍V3橙",
    "race": "龍",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 30,
      "s": 30,
      "t": 25,
      "q": 45,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_11": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "雲端神龍V3金",
    "race": "龍",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 30,
      "s": 28,
      "t": 25,
      "q": 47,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_12": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "雲端神龍V3黄綠",
    "race": "龍",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 35,
      "s": 25,
      "t": 25,
      "q": 45,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_13": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "雲端神龍V3翠",
    "race": "龍",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 37,
      "s": 25,
      "t": 28,
      "q": 40,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_14": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "雲端神龍V3青",
    "race": "龍",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 35,
      "s": 25,
      "t": 30,
      "q": 40,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_15": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "雲端神龍V3天藍",
    "race": "龍",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 30,
      "s": 28,
      "t": 32,
      "q": 40,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_16": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "雲端神龍V3紫",
    "race": "龍",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 30,
      "s": 30,
      "t": 30,
      "q": 40,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_17": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "雲端神龍V3粉紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 30,
      "s": 32,
      "t": 28,
      "q": 40,
      "m": 25
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_044_18": {
    "id": "044",
    "baseMonsterKey": "monster_044",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "雲端神龍V3暗影",
    "race": "龍",
    "attributes": {},
    "bp": {
      "v": 32,
      "s": 27,
      "t": 27,
      "q": 42,
      "m": 27
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 244,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_01": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "鋼鐵機械龍V1地",
    "race": "龍",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 52,
      "s": 42,
      "t": 45,
      "q": 10,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_02": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "鋼鐵機械龍V1水",
    "race": "龍",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 42,
      "s": 42,
      "t": 55,
      "q": 10,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_03": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "鋼鐵機械龍V1火",
    "race": "龍",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 42,
      "s": 52,
      "t": 45,
      "q": 10,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_04": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "鋼鐵機械龍V1風",
    "race": "龍",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 42,
      "s": 42,
      "t": 45,
      "q": 20,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_05": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "鋼鐵機械龍V2地",
    "race": "龍",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 50,
      "s": 42,
      "t": 45,
      "q": 12,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_06": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "鋼鐵機械龍V2水",
    "race": "龍",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 44,
      "s": 42,
      "t": 53,
      "q": 10,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_07": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "鋼鐵機械龍V2火",
    "race": "龍",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 42,
      "s": 50,
      "t": 47,
      "q": 10,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_08": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "鋼鐵機械龍V2風",
    "race": "龍",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 42,
      "s": 44,
      "t": 45,
      "q": 18,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_09": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "鋼鐵機械龍V3緋紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 42,
      "s": 49,
      "t": 45,
      "q": 13,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_10": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "鋼鐵機械龍V3橙",
    "race": "龍",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 42,
      "s": 47,
      "t": 45,
      "q": 15,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_11": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "鋼鐵機械龍V3金",
    "race": "龍",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 42,
      "s": 45,
      "t": 45,
      "q": 17,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_12": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "鋼鐵機械龍V3黄綠",
    "race": "龍",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 47,
      "s": 42,
      "t": 45,
      "q": 15,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_13": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "鋼鐵機械龍V3翠",
    "race": "龍",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 49,
      "s": 42,
      "t": 48,
      "q": 10,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_14": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "鋼鐵機械龍V3青",
    "race": "龍",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 47,
      "s": 42,
      "t": 50,
      "q": 10,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_15": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "鋼鐵機械龍V3天藍",
    "race": "龍",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 42,
      "s": 45,
      "t": 52,
      "q": 10,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_16": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "鋼鐵機械龍V3紫",
    "race": "龍",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 42,
      "s": 47,
      "t": 50,
      "q": 10,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_17": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "鋼鐵機械龍V3粉紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 42,
      "s": 49,
      "t": 48,
      "q": 10,
      "m": 5
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_045_18": {
    "id": "045",
    "baseMonsterKey": "monster_045",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "鋼鐵機械龍V3暗影",
    "race": "龍",
    "attributes": {},
    "bp": {
      "v": 44,
      "s": 44,
      "t": 47,
      "q": 12,
      "m": 7
    },
    "skillSlot": 5,
    "drops": [
      {
        "itemId": 245,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_01": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "翡翠幼龍V1地",
    "race": "龍",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 48,
      "s": 32,
      "t": 32,
      "q": 20,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_02": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "翡翠幼龍V1水",
    "race": "龍",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 38,
      "s": 32,
      "t": 42,
      "q": 20,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_03": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "翡翠幼龍V1火",
    "race": "龍",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 38,
      "s": 42,
      "t": 32,
      "q": 20,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_04": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "翡翠幼龍V1風",
    "race": "龍",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 38,
      "s": 32,
      "t": 32,
      "q": 30,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_05": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "翡翠幼龍V2地",
    "race": "龍",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 46,
      "s": 32,
      "t": 32,
      "q": 22,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_06": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "翡翠幼龍V2水",
    "race": "龍",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 40,
      "s": 32,
      "t": 40,
      "q": 20,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_07": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "翡翠幼龍V2火",
    "race": "龍",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 38,
      "s": 40,
      "t": 34,
      "q": 20,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_08": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "翡翠幼龍V2風",
    "race": "龍",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 38,
      "s": 34,
      "t": 32,
      "q": 28,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_09": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "翡翠幼龍V3緋紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 38,
      "s": 39,
      "t": 32,
      "q": 23,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_10": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "翡翠幼龍V3橙",
    "race": "龍",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 38,
      "s": 37,
      "t": 32,
      "q": 25,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_11": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "翡翠幼龍V3金",
    "race": "龍",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 38,
      "s": 35,
      "t": 32,
      "q": 27,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_12": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "翡翠幼龍V3黄綠",
    "race": "龍",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 43,
      "s": 32,
      "t": 32,
      "q": 25,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_13": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "翡翠幼龍V3翠",
    "race": "龍",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 45,
      "s": 32,
      "t": 35,
      "q": 20,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_14": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "翡翠幼龍V3青",
    "race": "龍",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 43,
      "s": 32,
      "t": 37,
      "q": 20,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_15": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "翡翠幼龍V3天藍",
    "race": "龍",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 38,
      "s": 35,
      "t": 39,
      "q": 20,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_16": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "翡翠幼龍V3紫",
    "race": "龍",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 38,
      "s": 37,
      "t": 37,
      "q": 20,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_17": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "翡翠幼龍V3粉紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 38,
      "s": 39,
      "t": 35,
      "q": 20,
      "m": 18
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_046_18": {
    "id": "046",
    "baseMonsterKey": "monster_046",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "翡翠幼龍V3暗影",
    "race": "龍",
    "attributes": {},
    "bp": {
      "v": 40,
      "s": 34,
      "t": 34,
      "q": 22,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 246,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_01": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "烈陽龍V1地",
    "race": "龍",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 45,
      "s": 45,
      "t": 20,
      "q": 20,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_02": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "烈陽龍V1水",
    "race": "龍",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 35,
      "s": 45,
      "t": 30,
      "q": 20,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_03": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "烈陽龍V1火",
    "race": "龍",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 35,
      "s": 55,
      "t": 20,
      "q": 20,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_04": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "烈陽龍V1風",
    "race": "龍",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 35,
      "s": 45,
      "t": 20,
      "q": 30,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_05": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "烈陽龍V2地",
    "race": "龍",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 43,
      "s": 45,
      "t": 20,
      "q": 22,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_06": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "烈陽龍V2水",
    "race": "龍",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 37,
      "s": 45,
      "t": 28,
      "q": 20,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_07": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "烈陽龍V2火",
    "race": "龍",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 35,
      "s": 53,
      "t": 22,
      "q": 20,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_08": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "烈陽龍V2風",
    "race": "龍",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 35,
      "s": 47,
      "t": 20,
      "q": 28,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_09": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "烈陽龍V3緋紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 35,
      "s": 52,
      "t": 20,
      "q": 23,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_10": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "烈陽龍V3橙",
    "race": "龍",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 35,
      "s": 50,
      "t": 20,
      "q": 25,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_11": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "烈陽龍V3金",
    "race": "龍",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 48,
      "t": 20,
      "q": 27,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_12": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "烈陽龍V3黄綠",
    "race": "龍",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 40,
      "s": 45,
      "t": 20,
      "q": 25,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_13": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "烈陽龍V3翠",
    "race": "龍",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 42,
      "s": 45,
      "t": 23,
      "q": 20,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_14": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "烈陽龍V3青",
    "race": "龍",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 40,
      "s": 45,
      "t": 25,
      "q": 20,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_15": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "烈陽龍V3天藍",
    "race": "龍",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 48,
      "t": 27,
      "q": 20,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_16": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "烈陽龍V3紫",
    "race": "龍",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 35,
      "s": 50,
      "t": 25,
      "q": 20,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_17": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "烈陽龍V3粉紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 35,
      "s": 52,
      "t": 23,
      "q": 20,
      "m": 20
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_047_18": {
    "id": "047",
    "baseMonsterKey": "monster_047",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "烈陽龍V3暗影",
    "race": "龍",
    "attributes": {},
    "bp": {
      "v": 37,
      "s": 47,
      "t": 22,
      "q": 22,
      "m": 22
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 247,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_01": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "冰霜之翼V1地",
    "race": "龍",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 42,
      "s": 30,
      "t": 25,
      "q": 25,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_02": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "冰霜之翼V1水",
    "race": "龍",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 32,
      "s": 30,
      "t": 35,
      "q": 25,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_03": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "冰霜之翼V1火",
    "race": "龍",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 32,
      "s": 40,
      "t": 25,
      "q": 25,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_04": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "冰霜之翼V1風",
    "race": "龍",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 32,
      "s": 30,
      "t": 25,
      "q": 35,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_05": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "冰霜之翼V2地",
    "race": "龍",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 40,
      "s": 30,
      "t": 25,
      "q": 27,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_06": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "冰霜之翼V2水",
    "race": "龍",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 34,
      "s": 30,
      "t": 33,
      "q": 25,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_07": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "冰霜之翼V2火",
    "race": "龍",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 32,
      "s": 38,
      "t": 27,
      "q": 25,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_08": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "冰霜之翼V2風",
    "race": "龍",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 32,
      "s": 32,
      "t": 25,
      "q": 33,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_09": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "冰霜之翼V3緋紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 32,
      "s": 37,
      "t": 25,
      "q": 28,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_10": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "冰霜之翼V3橙",
    "race": "龍",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 32,
      "s": 35,
      "t": 25,
      "q": 30,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_11": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "冰霜之翼V3金",
    "race": "龍",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 32,
      "s": 33,
      "t": 25,
      "q": 32,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_12": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "冰霜之翼V3黄綠",
    "race": "龍",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 37,
      "s": 30,
      "t": 25,
      "q": 30,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_13": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "冰霜之翼V3翠",
    "race": "龍",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 39,
      "s": 30,
      "t": 28,
      "q": 25,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_14": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "冰霜之翼V3青",
    "race": "龍",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 37,
      "s": 30,
      "t": 30,
      "q": 25,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_15": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "冰霜之翼V3天藍",
    "race": "龍",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 32,
      "s": 33,
      "t": 32,
      "q": 25,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_16": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "冰霜之翼V3紫",
    "race": "龍",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 32,
      "s": 35,
      "t": 30,
      "q": 25,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_17": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "冰霜之翼V3粉紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 32,
      "s": 37,
      "t": 28,
      "q": 25,
      "m": 33
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_048_18": {
    "id": "048",
    "baseMonsterKey": "monster_048",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "冰霜之翼V3暗影",
    "race": "龍",
    "attributes": {},
    "bp": {
      "v": 34,
      "s": 32,
      "t": 27,
      "q": 27,
      "m": 35
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 248,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_01": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "暴風龍V1地",
    "race": "龍",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 38,
      "s": 38,
      "t": 20,
      "q": 35,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_02": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "暴風龍V1水",
    "race": "龍",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 28,
      "s": 38,
      "t": 30,
      "q": 35,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_03": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "暴風龍V1火",
    "race": "龍",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 28,
      "s": 48,
      "t": 20,
      "q": 35,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_04": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "暴風龍V1風",
    "race": "龍",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 28,
      "s": 38,
      "t": 20,
      "q": 45,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_05": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "暴風龍V2地",
    "race": "龍",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 36,
      "s": 38,
      "t": 20,
      "q": 37,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_06": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "暴風龍V2水",
    "race": "龍",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 30,
      "s": 38,
      "t": 28,
      "q": 35,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_07": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "暴風龍V2火",
    "race": "龍",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 28,
      "s": 46,
      "t": 22,
      "q": 35,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_08": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "暴風龍V2風",
    "race": "龍",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 28,
      "s": 40,
      "t": 20,
      "q": 43,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_09": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "暴風龍V3緋紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 28,
      "s": 45,
      "t": 20,
      "q": 38,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_10": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "暴風龍V3橙",
    "race": "龍",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 28,
      "s": 43,
      "t": 20,
      "q": 40,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_11": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "暴風龍V3金",
    "race": "龍",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 28,
      "s": 41,
      "t": 20,
      "q": 42,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_12": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "暴風龍V3黄綠",
    "race": "龍",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 33,
      "s": 38,
      "t": 20,
      "q": 40,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_13": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "暴風龍V3翠",
    "race": "龍",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 35,
      "s": 38,
      "t": 23,
      "q": 35,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_14": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "暴風龍V3青",
    "race": "龍",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 33,
      "s": 38,
      "t": 25,
      "q": 35,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_15": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "暴風龍V3天藍",
    "race": "龍",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 28,
      "s": 41,
      "t": 27,
      "q": 35,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_16": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "暴風龍V3紫",
    "race": "龍",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 28,
      "s": 43,
      "t": 25,
      "q": 35,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_17": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "暴風龍V3粉紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 28,
      "s": 45,
      "t": 23,
      "q": 35,
      "m": 19
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_049_18": {
    "id": "049",
    "baseMonsterKey": "monster_049",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "暴風龍V3暗影",
    "race": "龍",
    "attributes": {},
    "bp": {
      "v": 30,
      "s": 40,
      "t": 22,
      "q": 37,
      "m": 21
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 249,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_01": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "混沌龍V1地",
    "race": "龍",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 50,
      "s": 40,
      "t": 40,
      "q": 10,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_02": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "混沌龍V1水",
    "race": "龍",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 50,
      "q": 10,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_03": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "混沌龍V1火",
    "race": "龍",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 40,
      "s": 50,
      "t": 40,
      "q": 10,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_04": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "混沌龍V1風",
    "race": "龍",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 40,
      "q": 20,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_05": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "混沌龍V2地",
    "race": "龍",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 48,
      "s": 40,
      "t": 40,
      "q": 12,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_06": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "混沌龍V2水",
    "race": "龍",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 42,
      "s": 40,
      "t": 48,
      "q": 10,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_07": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "混沌龍V2火",
    "race": "龍",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 40,
      "s": 48,
      "t": 42,
      "q": 10,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_08": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "混沌龍V2風",
    "race": "龍",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 40,
      "s": 42,
      "t": 40,
      "q": 18,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_09": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "混沌龍V3緋紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 40,
      "s": 47,
      "t": 40,
      "q": 13,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_10": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "混沌龍V3橙",
    "race": "龍",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 40,
      "s": 45,
      "t": 40,
      "q": 15,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_11": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "混沌龍V3金",
    "race": "龍",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 40,
      "s": 43,
      "t": 40,
      "q": 17,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_12": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "混沌龍V3黄綠",
    "race": "龍",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 45,
      "s": 40,
      "t": 40,
      "q": 15,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_13": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "混沌龍V3翠",
    "race": "龍",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 47,
      "s": 40,
      "t": 43,
      "q": 10,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_14": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "混沌龍V3青",
    "race": "龍",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 45,
      "s": 40,
      "t": 45,
      "q": 10,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_15": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "混沌龍V3天藍",
    "race": "龍",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 40,
      "s": 43,
      "t": 47,
      "q": 10,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_16": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "混沌龍V3紫",
    "race": "龍",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 40,
      "s": 45,
      "t": 45,
      "q": 10,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_17": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "混沌龍V3粉紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 40,
      "s": 47,
      "t": 43,
      "q": 10,
      "m": 10
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_050_18": {
    "id": "050",
    "baseMonsterKey": "monster_050",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "混沌龍V3暗影",
    "race": "龍",
    "attributes": {},
    "bp": {
      "v": 42,
      "s": 42,
      "t": 42,
      "q": 12,
      "m": 12
    },
    "skillSlot": 6,
    "drops": [
      {
        "itemId": 250,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_01": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "妖草曼陀羅V1地",
    "race": "植物",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 35,
      "s": 15,
      "t": 20,
      "q": 15,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_02": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "妖草曼陀羅V1水",
    "race": "植物",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 25,
      "s": 15,
      "t": 30,
      "q": 15,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_03": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "妖草曼陀羅V1火",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 25,
      "s": 25,
      "t": 20,
      "q": 15,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_04": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "妖草曼陀羅V1風",
    "race": "植物",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 25,
      "s": 15,
      "t": 20,
      "q": 25,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_05": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "妖草曼陀羅V2地",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 33,
      "s": 15,
      "t": 20,
      "q": 17,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_06": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "妖草曼陀羅V2水",
    "race": "植物",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 27,
      "s": 15,
      "t": 28,
      "q": 15,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_07": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "妖草曼陀羅V2火",
    "race": "植物",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 25,
      "s": 23,
      "t": 22,
      "q": 15,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_08": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "妖草曼陀羅V2風",
    "race": "植物",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 25,
      "s": 17,
      "t": 20,
      "q": 23,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_09": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "妖草曼陀羅V3緋紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 25,
      "s": 22,
      "t": 20,
      "q": 18,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_10": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "妖草曼陀羅V3橙",
    "race": "植物",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 25,
      "s": 20,
      "t": 20,
      "q": 20,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_11": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "妖草曼陀羅V3金",
    "race": "植物",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 18,
      "t": 20,
      "q": 22,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_12": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "妖草曼陀羅V3黄綠",
    "race": "植物",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 30,
      "s": 15,
      "t": 20,
      "q": 20,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_13": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "妖草曼陀羅V3翠",
    "race": "植物",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 32,
      "s": 15,
      "t": 23,
      "q": 15,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_14": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "妖草曼陀羅V3青",
    "race": "植物",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 30,
      "s": 15,
      "t": 25,
      "q": 15,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_15": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "妖草曼陀羅V3天藍",
    "race": "植物",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 18,
      "t": 27,
      "q": 15,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_16": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "妖草曼陀羅V3紫",
    "race": "植物",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 25,
      "s": 20,
      "t": 25,
      "q": 15,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_17": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "妖草曼陀羅V3粉紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 25,
      "s": 22,
      "t": 23,
      "q": 15,
      "m": 40
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_051_18": {
    "id": "051",
    "baseMonsterKey": "monster_051",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "妖草曼陀羅V3暗影",
    "race": "植物",
    "attributes": {},
    "bp": {
      "v": 27,
      "s": 17,
      "t": 22,
      "q": 17,
      "m": 42
    },
    "skillSlot": 8,
    "combatTrait": {
      "actionWeights": [
        {
          "type": "attack",
          "weight": 0.5
        },
        {
          "type": "defense",
          "weight": 0.3
        },
        {
          "type": "skip",
          "weight": 0.1
        },
        {
          "type": "skill",
          "skillKey": "ml_v2_magic_earth",
          "level": 1,
          "weight": 0.1
        }
      ]
    },
    "drops": [
      {
        "itemId": 251,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_01": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "幻影狼V1地",
    "race": "野獸",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 30,
      "s": 35,
      "t": 12,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_02": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "幻影狼V1水",
    "race": "野獸",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 20,
      "s": 35,
      "t": 22,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_03": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "幻影狼V1火",
    "race": "野獸",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 20,
      "s": 45,
      "t": 12,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_04": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "幻影狼V1風",
    "race": "野獸",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 20,
      "s": 35,
      "t": 12,
      "q": 53,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_05": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "幻影狼V2地",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 28,
      "s": 35,
      "t": 12,
      "q": 45,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_06": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "幻影狼V2水",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 22,
      "s": 35,
      "t": 20,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_07": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "幻影狼V2火",
    "race": "野獸",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 20,
      "s": 43,
      "t": 14,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_08": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "幻影狼V2風",
    "race": "野獸",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 20,
      "s": 37,
      "t": 12,
      "q": 51,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_09": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "幻影狼V3緋紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 20,
      "s": 42,
      "t": 12,
      "q": 46,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_10": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "幻影狼V3橙",
    "race": "野獸",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 20,
      "s": 40,
      "t": 12,
      "q": 48,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_11": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "幻影狼V3金",
    "race": "野獸",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 20,
      "s": 38,
      "t": 12,
      "q": 50,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_12": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "幻影狼V3黄綠",
    "race": "野獸",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 25,
      "s": 35,
      "t": 12,
      "q": 48,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_13": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "幻影狼V3翠",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 27,
      "s": 35,
      "t": 15,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_14": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "幻影狼V3青",
    "race": "野獸",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 25,
      "s": 35,
      "t": 17,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_15": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "幻影狼V3天藍",
    "race": "野獸",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 20,
      "s": 38,
      "t": 19,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_16": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "幻影狼V3紫",
    "race": "野獸",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 20,
      "s": 40,
      "t": 17,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_17": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "幻影狼V3粉紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 20,
      "s": 42,
      "t": 15,
      "q": 43,
      "m": 0
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_052_18": {
    "id": "052",
    "baseMonsterKey": "monster_052",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "幻影狼V3暗影",
    "race": "野獸",
    "attributes": {},
    "bp": {
      "v": 22,
      "s": 37,
      "t": 14,
      "q": 45,
      "m": 2
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 252,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_01": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "潮汐浪狗V1地",
    "race": "野獸",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 30,
      "s": 40,
      "t": 25,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_02": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "潮汐浪狗V1水",
    "race": "野獸",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 20,
      "s": 40,
      "t": 35,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_03": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "潮汐浪狗V1火",
    "race": "野獸",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 20,
      "s": 50,
      "t": 25,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_04": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "潮汐浪狗V1風",
    "race": "野獸",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 20,
      "s": 40,
      "t": 25,
      "q": 20,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_05": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "潮汐浪狗V2地",
    "race": "野獸",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 28,
      "s": 40,
      "t": 25,
      "q": 12,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_06": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "潮汐浪狗V2水",
    "race": "野獸",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 22,
      "s": 40,
      "t": 33,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_07": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "潮汐浪狗V2火",
    "race": "野獸",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 20,
      "s": 48,
      "t": 27,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_08": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "潮汐浪狗V2風",
    "race": "野獸",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 20,
      "s": 42,
      "t": 25,
      "q": 18,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_09": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "潮汐浪狗V3緋紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 20,
      "s": 47,
      "t": 25,
      "q": 13,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_10": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "潮汐浪狗V3橙",
    "race": "野獸",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 20,
      "s": 45,
      "t": 25,
      "q": 15,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_11": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "潮汐浪狗V3金",
    "race": "野獸",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 20,
      "s": 43,
      "t": 25,
      "q": 17,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_12": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "潮汐浪狗V3黄綠",
    "race": "野獸",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 25,
      "s": 40,
      "t": 25,
      "q": 15,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_13": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "潮汐浪狗V3翠",
    "race": "野獸",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 27,
      "s": 40,
      "t": 28,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_14": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "潮汐浪狗V3青",
    "race": "野獸",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 25,
      "s": 40,
      "t": 30,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_15": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "潮汐浪狗V3天藍",
    "race": "野獸",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 20,
      "s": 43,
      "t": 32,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_16": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "潮汐浪狗V3紫",
    "race": "野獸",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 20,
      "s": 45,
      "t": 30,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_17": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "潮汐浪狗V3粉紅",
    "race": "野獸",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 20,
      "s": 47,
      "t": 28,
      "q": 10,
      "m": 15
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_053_18": {
    "id": "053",
    "baseMonsterKey": "monster_053",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "潮汐浪狗V3暗影",
    "race": "野獸",
    "attributes": {},
    "bp": {
      "v": 22,
      "s": 42,
      "t": 27,
      "q": 12,
      "m": 17
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 253,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_01": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "黃金飛龍V1地",
    "race": "龍",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 45,
      "s": 40,
      "t": 35,
      "q": 35,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_02": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "黃金飛龍V1水",
    "race": "龍",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 35,
      "s": 40,
      "t": 45,
      "q": 35,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_03": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "黃金飛龍V1火",
    "race": "龍",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 35,
      "s": 50,
      "t": 35,
      "q": 35,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_04": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "黃金飛龍V1風",
    "race": "龍",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 35,
      "s": 40,
      "t": 35,
      "q": 45,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_05": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "黃金飛龍V2地",
    "race": "龍",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 43,
      "s": 40,
      "t": 35,
      "q": 37,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_06": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "黃金飛龍V2水",
    "race": "龍",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 37,
      "s": 40,
      "t": 43,
      "q": 35,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_07": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "黃金飛龍V2火",
    "race": "龍",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 35,
      "s": 48,
      "t": 37,
      "q": 35,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_08": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "黃金飛龍V2風",
    "race": "龍",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 35,
      "s": 42,
      "t": 35,
      "q": 43,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_09": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "黃金飛龍V3緋紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 35,
      "s": 47,
      "t": 35,
      "q": 38,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_10": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "黃金飛龍V3橙",
    "race": "龍",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 35,
      "s": 45,
      "t": 35,
      "q": 40,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_11": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "黃金飛龍V3金",
    "race": "龍",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 43,
      "t": 35,
      "q": 42,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_12": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "黃金飛龍V3黄綠",
    "race": "龍",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 35,
      "q": 40,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_13": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "黃金飛龍V3翠",
    "race": "龍",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 42,
      "s": 40,
      "t": 38,
      "q": 35,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_14": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "黃金飛龍V3青",
    "race": "龍",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 40,
      "q": 35,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_15": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "黃金飛龍V3天藍",
    "race": "龍",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 35,
      "s": 43,
      "t": 42,
      "q": 35,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_16": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "黃金飛龍V3紫",
    "race": "龍",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 35,
      "s": 45,
      "t": 40,
      "q": 35,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_17": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "黃金飛龍V3粉紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 35,
      "s": 47,
      "t": 38,
      "q": 35,
      "m": 25
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_054_18": {
    "id": "054",
    "baseMonsterKey": "monster_054",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "黃金飛龍V3暗影",
    "race": "龍",
    "attributes": {},
    "bp": {
      "v": 37,
      "s": 42,
      "t": 37,
      "q": 37,
      "m": 27
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 254,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_01": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "機械飛龍V1地",
    "race": "龍",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 50,
      "s": 40,
      "t": 40,
      "q": 40,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_02": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "機械飛龍V1水",
    "race": "龍",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 50,
      "q": 40,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_03": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "機械飛龍V1火",
    "race": "龍",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 40,
      "s": 50,
      "t": 40,
      "q": 40,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_04": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "機械飛龍V1風",
    "race": "龍",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 40,
      "s": 40,
      "t": 40,
      "q": 50,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_05": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "機械飛龍V2地",
    "race": "龍",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 48,
      "s": 40,
      "t": 40,
      "q": 42,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_06": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "機械飛龍V2水",
    "race": "龍",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 42,
      "s": 40,
      "t": 48,
      "q": 40,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_07": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "機械飛龍V2火",
    "race": "龍",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 40,
      "s": 48,
      "t": 42,
      "q": 40,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_08": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "機械飛龍V2風",
    "race": "龍",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 40,
      "s": 42,
      "t": 40,
      "q": 48,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_09": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "機械飛龍V3緋紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 40,
      "s": 47,
      "t": 40,
      "q": 43,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_10": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "機械飛龍V3橙",
    "race": "龍",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 40,
      "s": 45,
      "t": 40,
      "q": 45,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_11": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "機械飛龍V3金",
    "race": "龍",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 40,
      "s": 43,
      "t": 40,
      "q": 47,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_12": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "機械飛龍V3黄綠",
    "race": "龍",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 45,
      "s": 40,
      "t": 40,
      "q": 45,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_13": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "機械飛龍V3翠",
    "race": "龍",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 47,
      "s": 40,
      "t": 43,
      "q": 40,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_14": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "機械飛龍V3青",
    "race": "龍",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 45,
      "s": 40,
      "t": 45,
      "q": 40,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_15": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "機械飛龍V3天藍",
    "race": "龍",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 40,
      "s": 43,
      "t": 47,
      "q": 40,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_16": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "機械飛龍V3紫",
    "race": "龍",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 40,
      "s": 45,
      "t": 45,
      "q": 40,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_17": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "機械飛龍V3粉紅",
    "race": "龍",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 40,
      "s": 47,
      "t": 43,
      "q": 40,
      "m": 40
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_055_18": {
    "id": "055",
    "baseMonsterKey": "monster_055",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "機械飛龍V3暗影",
    "race": "龍",
    "attributes": {},
    "bp": {
      "v": 42,
      "s": 42,
      "t": 42,
      "q": 42,
      "m": 42
    },
    "skillSlot": 7,
    "drops": [
      {
        "itemId": 255,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_01": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "01",
    "tintEngine": "v1",
    "tintKey": "earth",
    "name": "新手妖草V1地",
    "race": "植物",
    "attributes": {
      "earth": 10
    },
    "bp": {
      "v": 35,
      "s": 15,
      "t": 20,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_02": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "02",
    "tintEngine": "v1",
    "tintKey": "water",
    "name": "新手妖草V1水",
    "race": "植物",
    "attributes": {
      "water": 10
    },
    "bp": {
      "v": 25,
      "s": 15,
      "t": 30,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_03": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "03",
    "tintEngine": "v1",
    "tintKey": "fire",
    "name": "新手妖草V1火",
    "race": "植物",
    "attributes": {
      "fire": 10
    },
    "bp": {
      "v": 25,
      "s": 25,
      "t": 20,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_04": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "04",
    "tintEngine": "v1",
    "tintKey": "wind",
    "name": "新手妖草V1風",
    "race": "植物",
    "attributes": {
      "wind": 10
    },
    "bp": {
      "v": 25,
      "s": 15,
      "t": 20,
      "q": 25,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_05": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "05",
    "tintEngine": "v2",
    "tintKey": "earth",
    "name": "新手妖草V2地",
    "race": "植物",
    "attributes": {
      "earth": 8,
      "wind": 2
    },
    "bp": {
      "v": 33,
      "s": 15,
      "t": 20,
      "q": 17,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_06": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "06",
    "tintEngine": "v2",
    "tintKey": "water",
    "name": "新手妖草V2水",
    "race": "植物",
    "attributes": {
      "water": 8,
      "earth": 2
    },
    "bp": {
      "v": 27,
      "s": 15,
      "t": 28,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_07": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "07",
    "tintEngine": "v2",
    "tintKey": "fire",
    "name": "新手妖草V2火",
    "race": "植物",
    "attributes": {
      "fire": 8,
      "water": 2
    },
    "bp": {
      "v": 25,
      "s": 23,
      "t": 22,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_08": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "08",
    "tintEngine": "v2",
    "tintKey": "wind",
    "name": "新手妖草V2風",
    "race": "植物",
    "attributes": {
      "wind": 8,
      "fire": 2
    },
    "bp": {
      "v": 25,
      "s": 17,
      "t": 20,
      "q": 23,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_09": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "09",
    "tintEngine": "v3",
    "tintKey": "crimson",
    "name": "新手妖草V3緋紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "wind": 3
    },
    "bp": {
      "v": 25,
      "s": 22,
      "t": 20,
      "q": 18,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_10": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "10",
    "tintEngine": "v3",
    "tintKey": "orange",
    "name": "新手妖草V3橙",
    "race": "植物",
    "attributes": {
      "fire": 5,
      "wind": 5
    },
    "bp": {
      "v": 25,
      "s": 20,
      "t": 20,
      "q": 20,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_11": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "11",
    "tintEngine": "v3",
    "tintKey": "gold",
    "name": "新手妖草V3金",
    "race": "植物",
    "attributes": {
      "wind": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 18,
      "t": 20,
      "q": 22,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_12": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "12",
    "tintEngine": "v3",
    "tintKey": "lime",
    "name": "新手妖草V3黄綠",
    "race": "植物",
    "attributes": {
      "wind": 5,
      "earth": 5
    },
    "bp": {
      "v": 30,
      "s": 15,
      "t": 20,
      "q": 20,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_13": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "13",
    "tintEngine": "v3",
    "tintKey": "emerald",
    "name": "新手妖草V3翠",
    "race": "植物",
    "attributes": {
      "earth": 7,
      "water": 3
    },
    "bp": {
      "v": 32,
      "s": 15,
      "t": 23,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_14": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "14",
    "tintEngine": "v3",
    "tintKey": "cyan",
    "name": "新手妖草V3青",
    "race": "植物",
    "attributes": {
      "earth": 5,
      "water": 5
    },
    "bp": {
      "v": 30,
      "s": 15,
      "t": 25,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_15": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "15",
    "tintEngine": "v3",
    "tintKey": "azure",
    "name": "新手妖草V3天藍",
    "race": "植物",
    "attributes": {
      "water": 7,
      "fire": 3
    },
    "bp": {
      "v": 25,
      "s": 18,
      "t": 27,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_16": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "16",
    "tintEngine": "v3",
    "tintKey": "violet",
    "name": "新手妖草V3紫",
    "race": "植物",
    "attributes": {
      "water": 5,
      "fire": 5
    },
    "bp": {
      "v": 25,
      "s": 20,
      "t": 25,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_17": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "17",
    "tintEngine": "v3",
    "tintKey": "rose",
    "name": "新手妖草V3粉紅",
    "race": "植物",
    "attributes": {
      "fire": 7,
      "water": 3
    },
    "bp": {
      "v": 25,
      "s": 22,
      "t": 23,
      "q": 15,
      "m": 45
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  },
  "monster_056_18": {
    "id": "051",
    "baseMonsterKey": "monster_056",
    "variantSuffix": "18",
    "tintEngine": "v3",
    "tintKey": "shadow",
    "name": "新手妖草V3暗影",
    "race": "植物",
    "attributes": {},
    "bp": {
      "v": 27,
      "s": 17,
      "t": 22,
      "q": 17,
      "m": 47
    },
    "skillSlot": 8,
    "drops": [
      {
        "itemId": 256,
        "rate": 1,
        "qty": 1
      }
    ]
  }
};

module.exports = { MonsterDB };
