const PREFIXES = ['小', '阿', '老', ''];
const CORES = [
  '明', '風', '雨', '劍', '心', '豆', '卡', '魚', '旅', '星',
  '月', '雲', '石', '葉', '狼', '狐', '熊', '鴿', '茶', '酒',
];
const SUFFIXES = ['', '', '仔', '哥', '姐', '醫', '俠', '人'];
const STANDALONE = [
  '夜雨', '劍心', '流浪貓', '睡覺魚', '毛豆', '阿Kit', '摩拉旅人',
  '北風', '東遊', '南瓜', '小苦瓜', '大頭虾', '風之子', '地下城新手',
];

export function generateCharName(usedSet = new Set()) {
  for (let attempt = 0; attempt < 80; attempt++) {
    let name;
    if (Math.random() < 0.35) {
      name = STANDALONE[Math.floor(Math.random() * STANDALONE.length)];
    } else {
      const p = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
      const c = CORES[Math.floor(Math.random() * CORES.length)];
      const s = SUFFIXES[Math.floor(Math.random() * SUFFIXES.length)];
      name = `${p}${c}${s}`;
    }
    name = name.slice(0, 8);
    if (name.length >= 2 && !usedSet.has(name)) {
      usedSet.add(name);
      return name;
    }
  }
  const fallback = `旅人${Math.floor(Math.random() * 9000 + 1000)}`.slice(0, 8);
  usedSet.add(fallback);
  return fallback;
}
