# 深淵塔樓：暗影契約 (Abyss Tower: Shadow Pact)

競技型卡牌 RPG 核心系統模組（JavaScript / Node.js）。

## 主要功能
- 10 點固定魔力上限（每回合自動回滿），主動抽牌耗 2 點魔力
- 20 張新手初始牌組與帳號初始化
- 開發人員測試碼系統（高級 2 組、中級 8 組，支援大廳聊天室私密攔截兌換）
- 管理員專屬卡牌（`DEV-01` ~ `DEV-03`）與操作日誌
- 四大排行榜產生器（自動排除開發帳號）
- 玩家間安全交易系統（原子性資產交換）

## 本機設定
1. 複製 `.env.example` 並重新命名為 `.env`
2. 在 `.env` 填入 `DEV_SENIOR_CODES` 與 `DEV_MID_CODES`
3. 確認 `.gitignore` 已排除 `.env`，再推送至 GitHub
