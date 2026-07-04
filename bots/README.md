# Pika Online — Bot Runner

假玩家 client，連接現有 `server.js`（唔改 game server）。

## 第一次

```bash
cd bots
npm install
node run.js --provision --count 50
```

建立 `bot001`–`bot050`（密碼 `123123`），角色名自然中文。

## 之後每次開服

1. 啟動 `server.js`
2. `node run.js --count 50`

或設 `BOT_COUNT=50`。

## NAS Docker 環境變數（重要）

Bot container 同遊戲服喺同一部 NAS 時，**唔好用公網域名**：

| 變數 | 值 |
|------|-----|
| `SERVER_URL` | `https://192.168.31.172:3001`（改成你 NAS 內網 IP） |
| `NODE_TLS_REJECT_UNAUTHORIZED` | `0` |
| `BOT_PASSWORD` | `123123` |
| `BOT_COUNT` | `50` |

命令：`node /app/bots/run.js --count 50`

掛載：`/Web/molai-online` → `/app`

## 行為概要（v9 — 遊戲內 AI 角色）

- **Agent 循環**：感知 → 反思 → 計劃 → 行動 → 學習；每人 `bots/data/{charId}.json` 有 `self` 自我模型（性格、ambition、lifeLog、strategy）
- **8 種 archetype**：grinder / explorer / merchant / scholar / bold / cautious / social / wanderer，影響遇敵率、逃戰、村莊停留
- **練級驅動**：`xp-brain` 低等於樓層時主動刷怪；6 小時冇升級自動切 grinder 策略
- **迷宮巡邏**：waypoint 巡邏取代隨機亂走；戰鬥內按隊伍人數決定逃唔逃（唔再遇敵即走）
- **討伐友善循環**：低血 → 返村 → 醫院 → 旅館交任務（印記留袋）→ 可重組隊再入迷宮
- **API 節流**：`refreshStats` 每 8–12 秒（錯開 index），失敗用快取，減少 `fetch failed`
- **聊天**：廣東話模板反映 ambition、升級、討伐返村、lifeLog

## 新增 bot021–050

```bash
node /app/bots/run.js --provision --count 50
```

## Docker

```bash
docker compose -f bots/docker-compose.yml run --rm pika-bots node run.js --provision --count 50
docker compose -f bots/docker-compose.yml up -d
```

## 帳號辨識

- 登入：`bot001` / `123123`
- 遊戲內顯示：自然角色名
