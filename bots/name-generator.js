// name-generator.js - 【唯一性保證】高級 Bot 名字生成器
const PREFIXES = ['小', '阿', '老', '大', '飛', '狂', ''];
const CORES = [
  '明', '風', '雨', '劍', '心', '豆', '卡', '魚', '旅', '星',
  '月', '雲', '石', '葉', '狼', '狐', '熊', '鴿', '茶', '酒',
  '影', '夜', '夢', '龍', '虎', '太', '玄', '天', '霸', '飛'
];
const SUFFIXES = ['', '', '仔', '哥', '姐', '醫', '俠', '人', '尊', '王'];
const STANDALONE = [
  '夜雨', '劍心', '流浪貓', '睡覺魚', '毛豆', '阿Kit', '摩拉旅人',
  '北風', '東遊', '南瓜', '小苦瓜', '大頭虾', '風之子', '地下城新手',
  '黃金傳奇', '孤獨風中', '修仙大佬', '搬磚小能手', '開圖怪', '平民戰神'
];

/**
 * 生成全宇宙唯一的角色名字
 * @param {Set<string>} usedSet - 已使用的名字緩存
 * @param {number} botIndex - 當前 Bot 的序號 (例如 51)
 */
export function generateCharName(usedSet = new Set(), botIndex = 0) {
  // 提取 Bot 的後兩位數字 (例如 bot051 -> "51", bot100 -> "00")
  const numSuffix = String(botIndex).padStart(3, '0').slice(-2);

  for (let attempt = 0; attempt < 100; attempt++) {
    let baseName;
    if (Math.random() < 0.3) {
      baseName = STANDALONE[Math.floor(Math.random() * STANDALONE.length)];
    } else {
      const p = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
      const c = CORES[Math.floor(Math.random() * CORES.length)];
      const s = SUFFIXES[Math.floor(Math.random() * SUFFIXES.length)];
      baseName = `${p}${c}${s}`;
    }

    // ✨ 核心修正：將數字編號完美融合進名字裡面（切片保持在遊戲名字長度上限 8 字內）
    let finalName = `${baseName.slice(0, 5)}${numSuffix}`;

    if (!usedSet.has(finalName)) {
      usedSet.add(finalName);
      return finalName;
    }
  }

  // 終極保底方案：萬一真的撞了，直接用序號命名
  return `摩拉Bot${String(botIndex).padStart(3, '0')}`;
}