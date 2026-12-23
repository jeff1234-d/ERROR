/**
 * 《深淵塔樓：暗影契約》— 完整核心系統程式碼
 * 使用環境變數讀取開發人員測試碼，避免明文外流至 GitHub
 */

// 1. 常數與設定
const GAME_CONFIG = {
  MANA_CAP: 10,
  ACTIVE_DRAW_COST: 2,
  HP_TIERS: [60, 100, 250, 500, 1000],
  DAILY_RANKED_GOLD_CAP: 200,
  GOLD_WIN: 20,
  GOLD_LOSS: 8,
  CARD_BASE_PRICE: 100,
};

// 從環境變數讀取測試碼（.env 格式：DEV_SENIOR_CODES=YEEPRO1,YEEPRO2）
function loadDevCodesFromEnv() {
  const codes = {};
  const seniorList = (process.env.DEV_SENIOR_CODES || '').split(',').filter(Boolean);
  const midList = (process.env.DEV_MID_CODES || '').split(',').filter(Boolean);

  for (const c of seniorList) {
    codes[c.trim().toUpperCase()] = { tier: 'senior', usedBy: null, usedAt: null };
  }
  for (const c of midList) {
    codes[c.trim().toUpperCase()] = { tier: 'mid', usedBy: null, usedAt: null };
  }
  return codes;
}

const DEV_INVITE_CODES = loadDevCodesFromEnv();

// 管理員專屬卡牌
const DEV_CARDS = [
  {
    id: 'DEV-01',
    name: '管理員之怒・強制清場',
    series: 'DEV',
    rarity: 'dev',
    cost: 1,
    type: '終結',
    desc: '無視護盾造成 999 點傷害，並清除對手所有蓄力與增益（僅供開發測試）。',
    devOnly: true,
    minTier: 'mid',
  },
  {
    id: 'DEV-02',
    name: '系統調試・魔力無限',
    series: 'DEV',
    rarity: 'dev',
    cost: 0,
    type: '資源',
    desc: '立刻回復 10 點魔力並抽 3 張牌（本回合不計入主動抽牌消耗）。',
    devOnly: true,
    minTier: 'mid',
  },
  {
    id: 'DEV-03',
    name: '伺服器權限・全狀態凍結',
    series: 'DEV',
    rarity: 'dev',
    cost: 0,
    type: '控制',
    desc: '高級開發限定：將對手下回合魔力上限鎖為 0，並為自己回復 100 生命。',
    devOnly: true,
    minTier: 'senior',
  },
];

// 新手初始卡組配方（共 20 張）
const STARTER_DECK_RECIPE = [
  { id: 'B-01', count: 3 },
  { id: 'B-02', count: 3 },
  { id: 'B-03', count: 2 },
  { id: 'B-04', count: 2 },
  { id: 'B-05', count: 1 },
  { id: 'B-06', count: 1 },
  { id: 'C-01', count: 2 },
  { id: 'K-01', count: 2 },
  { id: 'K-02', count: 1 },
  { id: 'D-01', count: 1 },
  { id: 'I-01', count: 1 },
  { id: 'B-07', count: 1 },
];

// 2. 帳號初始化與洗牌工具
function buildStarterDeckArray() {
  const deck = [];
  for (const item of STARTER_DECK_RECIPE) {
    for (let i = 0; i < item.count; i++) deck.push(item.id);
  }
  return deck;
}

function buildStarterCollection() {
  const collection = {};
  for (const item of STARTER_DECK_RECIPE) {
    collection[item.id] = item.count;
  }
  return collection;
}

function createNewPlayerProfile(accountName) {
  const now = Date.now();
  return {
    uid: `P_${now}_${Math.floor(Math.random() * 10000)}`,
    accountName,
    createdAt: now,
    role: 'player',
    excludeFromLeaderboard: false,
    permissions: [],
    gold: 100,
    dailyRankedGoldEarned: 0,
    lastGoldResetDate: new Date().toISOString().slice(0, 10),
    rankTier: 1,
    rankPoints: 0,
    seasonPeakTier: 1,
    totalMatches: 0,
    totalWins: 0,
    gachaPityRare: 0,
    gachaPityEpic: 0,
    ownedCards: buildStarterCollection(),
    activeDeck: buildStarterDeckArray(),
    ownedWeapons: ['W_DEFAULT_IRON'],
    equippedWeapon: 'W_DEFAULT_IRON',
  };
}

function shuffleDeck(deckIds) {
  const arr = [...deckIds];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 3. 開發人員權限、日誌與聊天室攔截
const DEV_AUDIT_LOGS = [];

function logDevAction(actorUid, role, action, detail) {
  DEV_AUDIT_LOGS.unshift({
    time: new Date().toLocaleTimeString(),
    actorUid,
    role,
    action,
    detail,
  });
  if (DEV_AUDIT_LOGS.length > 50) DEV_AUDIT_LOGS.pop();
}

function canUseCard(playerProfile, card) {
  if (!card.devOnly) return true;
  if (playerProfile.role === 'dev_senior') return true;
  if (playerProfile.role === 'dev_mid' && card.minTier === 'mid') return true;
  return false;
}

function redeemDevCode(playerProfile, inputCode) {
  const code = (inputCode || '').trim().toUpperCase();
  const record = DEV_INVITE_CODES[code];

  if (!record) return { success: false, message: '測試碼不存在或格式錯誤。' };
  if (record.usedBy !== null) return { success: false, message: '此測試碼已被佔位（已使用）。' };
  if (playerProfile.role === 'dev_senior' || playerProfile.role === 'dev_mid') {
    return { success: false, message: '此帳號已經是開發人員帳號，無需重複兌換。' };
  }

  record.usedBy = playerProfile.uid;
  record.usedAt = Date.now();
  playerProfile.role = record.tier === 'senior' ? 'dev_senior' : 'dev_mid';
  playerProfile.excludeFromLeaderboard = true;
  playerProfile.permissions =
    record.tier === 'senior'
      ? ['ALL_CARDS_UNLOCK', 'SPAWN_GOLD', 'TOGGLE_MATCH_SETTINGS', 'MANAGE_CODES', 'VIEW_AUDIT_LOGS']
      : ['ALL_CARDS_UNLOCK', 'SPAWN_GOLD_SELF', 'TOGGLE_MATCH_SETTINGS'];

  logDevAction(playerProfile.uid, playerProfile.role, 'REDEEM_CODE', `兌換測試碼 ${code}`);
  return {
    success: true,
    tier: record.tier,
    message: `兌換成功！已升級為「${record.tier === 'senior' ? '高級' : '中級'}開發人員帳號」，且已自動排除於排行榜之外。`,
  };
}

function unlockDevCards(playerProfile) {
  if (playerProfile.role !== 'dev_senior' && playerProfile.role !== 'dev_mid') {
    return { success: false, message: '權限不足：僅限開發人員帳號領取。' };
  }
  const unlocked = [];
  for (const card of DEV_CARDS) {
    if (canUseCard(playerProfile, card)) {
      playerProfile.ownedCards[card.id] = 3;
      unlocked.push(card.name);
    }
  }
  logDevAction(playerProfile.uid, playerProfile.role, 'UNLOCK_DEV_CARDS', unlocked.join(', '));
  return { success: true, message: `已解鎖管理員卡牌：${unlocked.join('、')}` };
}

function devGrantGold(actorProfile, targetProfile, amount) {
  const safeAmount = Math.floor(Number(amount));
  if (!safeAmount || safeAmount <= 0) return { success: false, message: '請輸入正確的金幣數量。' };
  if (actorProfile.role === 'dev_mid' && actorProfile.uid !== targetProfile.uid) {
    return { success: false, message: '中級開發權限僅能發放金幣給自己的帳號。' };
  }
  if (actorProfile.role !== 'dev_senior' && actorProfile.role !== 'dev_mid') {
    return { success: false, message: '權限不足。' };
  }
  targetProfile.gold += safeAmount;
  logDevAction(
    actorProfile.uid,
    actorProfile.role,
    'GRANT_GOLD',
    `發送 ${safeAmount} 金幣給 ${targetProfile.accountName || targetProfile.uid}`
  );
  return { success: true, message: `已發送 ${safeAmount} 金幣！目前餘額：${targetProfile.gold}` };
}

function handleLobbyChatSubmit(rawMessage, playerProfile, appendChatUI) {
  const message = (rawMessage || '').trim();
  if (!message) return;

  const upperCode = message.toUpperCase();
  if (Object.prototype.hasOwnProperty.call(DEV_INVITE_CODES, upperCode)) {
    const result = redeemDevCode(playerProfile, upperCode);
    appendChatUI('系統提示', result.message, true);
    return;
  }
  appendChatUI(playerProfile.accountName || '玩家', message, false);
}

// 4. 排行榜系統
function generateLeaderboard(allPlayers, type = 'currentRank') {
  const eligible = allPlayers.filter(
    (p) => !p.excludeFromLeaderboard && p.role !== 'dev_senior' && p.role !== 'dev_mid'
  );

  switch (type) {
    case 'wins':
      return eligible.sort((a, b) => b.totalWins - a.totalWins).slice(0, 100);
    case 'winrate':
      return eligible
        .filter((p) => p.totalMatches >= 150)
        .sort((a, b) => b.totalWins / b.totalMatches - a.totalWins / a.totalMatches)
        .slice(0, 100);
    case 'seasonPeak':
      return eligible.sort((a, b) => b.seasonPeakTier - a.seasonPeakTier).slice(0, 100);
    case 'currentRank':
    default:
      return eligible
        .sort((a, b) => b.rankTier - a.rankTier || b.rankPoints - a.rankPoints)
        .slice(0, 100);
  }
}

// 5. 安全交易系統（無管理員交易攔截）
const TRADE_OFFERS = new Map();

function verifyOwnership(player, bundle) {
  const gold = Math.max(0, bundle.gold || 0);
  if (player.gold < gold) return { ok: false, reason: `金幣不足（需要 ${gold}）` };
  const cards = bundle.cards || {};
  for (const [cardId, qty] of Object.entries(cards)) {
    if (qty <= 0) continue;
    const owned = player.ownedCards[cardId] || 0;
    if (owned < qty) return { ok: false, reason: `卡牌 ${cardId} 數量不足（擁有 ${owned}，需要 ${qty}）` };
  }
  return { ok: true };
}

function applyTransfer(sender, receiver, bundle) {
  const gold = Math.max(0, bundle.gold || 0);
  if (gold > 0) {
    sender.gold -= gold;
    receiver.gold += gold;
  }
  const cards = bundle.cards || {};
  for (const [cardId, qty] of Object.entries(cards)) {
    if (qty <= 0) continue;
    sender.ownedCards[cardId] -= qty;
    if (sender.ownedCards[cardId] <= 0) {
      delete sender.ownedCards[cardId];
      if (Array.isArray(sender.activeDeck)) {
        sender.activeDeck = sender.activeDeck.filter((id) => id !== cardId);
      }
    }
    receiver.ownedCards[cardId] = (receiver.ownedCards[cardId] || 0) + qty;
  }
}

function createTradeOffer(fromPlayer, toPlayer, offer, request) {
  if (fromPlayer.uid === toPlayer.uid) return { success: false, message: '無法與自己建立交易。' };
  const hasItems = verifyOwnership(fromPlayer, offer);
  if (!hasItems.ok) return { success: false, message: `發起失敗：${hasItems.reason}` };

  const tradeId = `TRD_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const trade = {
    id: tradeId,
    fromUid: fromPlayer.uid,
    toUid: toPlayer.uid,
    offer: { cards: offer.cards || {}, gold: Math.max(0, offer.gold || 0) },
    request: { cards: request.cards || {}, gold: Math.max(0, request.gold || 0) },
    status: 'pending',
    createdAt: Date.now(),
  };

  TRADE_OFFERS.set(tradeId, trade);
  return { success: true, tradeId, trade };
}

function acceptTradeOffer(tradeId, fromPlayer, toPlayer) {
  const trade = TRADE_OFFERS.get(tradeId);
  if (!trade || trade.status !== 'pending') return { success: false, message: '交易不存在或已失效。' };
  if (trade.toUid !== toPlayer.uid || trade.fromUid !== fromPlayer.uid) {
    return { success: false, message: '交易雙方身分驗證失敗。' };
  }

  const checkFrom = verifyOwnership(fromPlayer, trade.offer);
  if (!checkFrom.ok) {
    trade.status = 'cancelled';
    return { success: false, message: `發起方資產不足，交易已自動取消（${checkFrom.reason}）。` };
  }
  const checkTo = verifyOwnership(toPlayer, trade.request);
  if (!checkTo.ok) {
    return { success: false, message: `接收方資產不足，無法完成交易（${checkTo.reason}）。` };
  }

  applyTransfer(fromPlayer, toPlayer, trade.offer);
  applyTransfer(toPlayer, fromPlayer, trade.request);

  trade.status = 'accepted';
  trade.completedAt = Date.now();
  return { success: true, message: '交易完成！卡牌與金幣已安全交換。', trade };
}

function cancelTradeOffer(tradeId, actorUid) {
  const trade = TRADE_OFFERS.get(tradeId);
  if (!trade || trade.status !== 'pending') return { success: false, message: '交易不存在或已結束。' };
  if (actorUid !== trade.fromUid && actorUid !== trade.toUid) return { success: false, message: '無權限操作此交易。' };
  trade.status = actorUid === trade.fromUid ? 'cancelled' : 'rejected';
  return { success: true, status: trade.status };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    GAME_CONFIG,
    DEV_INVITE_CODES,
    DEV_CARDS,
    STARTER_DECK_RECIPE,
    DEV_AUDIT_LOGS,
    createNewPlayerProfile,
    shuffleDeck,
    canUseCard,
    redeemDevCode,
    unlockDevCards,
    devGrantGold,
    handleLobbyChatSubmit,
    generateLeaderboard,
    createTradeOffer,
    acceptTradeOffer,
    cancelTradeOffer,
  };
}
