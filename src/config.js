/* 游戏规则参数：集中在这里，方便调平衡 */
const CONFIG = {
  maxPlayers: 8,
  maxRound: 12,
  startCoins: 12,
  startDeckSize: 10,
  handSize: 16,
  maxDeck: 16,
  maxJokers: 5,
  maxActionsPerRound: 400,
  shopOffers: 3,
  rerollCost: 2,
  passRewardBase: 12,
  passRewardPer: 80,
  maxCoins: 99,
  targetBase: 200,
  targetGrowth: 1.2,
  targetStep: 10,
  actionRatePerSec: 20
};

if (typeof module !== 'undefined' && module.exports) module.exports = CONFIG;
else (typeof window !== 'undefined' ? window : globalThis).PUMAN_CONFIG = CONFIG;
