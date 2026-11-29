
/* 铺满全城 · 建筑牌数据（来源：铺满全城道具图鉴_20261119） */
(function (root) {
  const THEMES = {
    food:    { name: '餐饮', color: '#ff8a5c', deep: '#c9502a' },
    fun:     { name: '娱乐', color: '#5cb8ff', deep: '#1f6fb2' },
    shop:    { name: '消费', color: '#ffcb4d', deep: '#b8860b' },
    green:   { name: '自然', color: '#6ad896', deep: '#2b8b57' },
    traffic: { name: '交通', color: '#c07bff', deep: '#7a3fc0' },
    special: { name: '特殊', color: '#b9c3d0', deep: '#6b7686' }
  };

  const RARITY = {
    '普通': { color: '#9fb0c4' },
    '稀有': { color: '#5cb8ff' },
    '史诗': { color: '#e9a6ff' }
  };

  const BUILDINGS = [
    /* ---------- 餐饮 ---------- */
    {
      id: 'OneCafe', name: '一咖舍', code: 'OneCafe', theme: 'food', rarity: '普通', price: 3,
      w: 1, h: 1, cap: 20, conv: 1, icon: '06_Food_Coffee.png',
      ability: '结算时，若存在相邻的餐饮建筑，自身获得 +10 客流',
      fx: { type: 'selfTrafficAdjTheme', theme: 'food', value: 10 },
      model: '周围 1 圈（可切四向）存在任意其他餐饮建筑 → 自身 +10 客流'
    },
    {
      id: 'Mcdonald', name: '便利快餐', code: 'Mcdonald', theme: 'food', rarity: '稀有', price: 5,
      w: 1, h: 2, cap: 30, conv: 1, icon: '05_Food_Burger.png',
      ability: '结算时，每有一栋相邻的便利快餐，自身最终结算得分 +50%',
      fx: { type: 'selfFinalPerAdjSame', per: 0.5 },
      model: '每相邻 1 栋其它便利快餐，自身最终得分 ×(1+0.5n)'
    },
    {
      id: 'Takoyaki', name: '丸子小摊', code: 'Takoyaki', theme: 'food', rarity: '普通', price: 3,
      w: 1, h: 1, cap: 10, conv: 1, icon: '07_Food_Balls.png',
      ability: '通过关卡时，获得金币 1',
      fx: { type: 'coinOnClear', value: 1 },
      model: '只影响金币，不计入得分'
    },
    {
      id: 'Bread', name: '烘焙工坊', code: 'Bread', theme: 'food', rarity: '稀有', price: 5,
      w: 1, h: 2, cap: 40, conv: 1, icon: '26_Food_Bread.png',
      ability: '结算时，每有 1 种不同名称的相邻建筑，自身获得 +8 客流',
      fx: { type: 'selfTrafficPerAdjName', value: 8 },
      model: '统计相邻不同名称建筑种类数 × 8 客流（上限仍受容量限制）'
    },
    {
      id: 'BrandHotel', name: '深夜食堂', code: 'BrandHotel', theme: 'food', rarity: '史诗', price: 10,
      w: 2, h: 2, cap: 120, conv: 1, icon: '08_Food_Hotel.png',
      ability: '结算时，每有 1 种不同名称的相邻餐饮建筑，自身获得 +10 客流且积分转化率 +40%',
      fx: { type: 'selfTrafficConvPerAdjThemeName', theme: 'food', value: 10, conv: 0.4 },
      model: '相邻不同名称餐饮种类数 n → +10n 客流、+40%n 转化率'
    },

    /* ---------- 娱乐 ---------- */
    {
      id: 'Arcade', name: '电玩店', code: 'Arcade', theme: 'fun', rarity: '普通', price: 3,
      w: 1, h: 1, cap: 15, conv: 1, icon: '04_Fun_Game.png',
      ability: '结算时，使相邻具有重复结算的建筑，结算次数 +1',
      fx: { type: 'retriggerAdj', value: 1 },
      model: '每相邻 1 座电玩店，扭蛋店 / 噗卡主题公园结算次数 +1'
    },
    {
      id: 'Gacha', name: '扭蛋店', code: 'Gacha', theme: 'fun', rarity: '普通', price: 3,
      w: 1, h: 1, cap: 30, conv: 0, icon: '03_Fun_Gacha.png',
      ability: '重复结算：每有 15 客流结算 1 次，每次结算获得 15 积分',
      fx: { type: 'retrigger', every: 15, points: 15 },
      model: '结算次数 = ⌊min(客流,容量)/15⌋ + 相邻电玩店数，每次 15 分'
    },
    {
      id: 'DeskGame', name: '桌游店', code: 'DeskGame', theme: 'fun', rarity: '稀有', price: 5,
      w: 1, h: 2, cap: 30, conv: 1, icon: '25_Fun_BoardGame.png',
      ability: '放置时，从牌库中抽 1 张牌，生效后不可撤回',
      fx: { type: 'drawOnPlace' },
      model: '抽牌效果不进入得分模型，仅按 30 容量 / 100% 转化计分'
    },
    {
      id: 'Cinema', name: '电影院', code: 'Cinema', theme: 'fun', rarity: '稀有', price: 5,
      w: 1, h: 2, cap: 40, conv: 1, icon: '02_Fun_Cinema.png',
      ability: '结算时，本建筑每获得 20 点客流，周围建筑每次结算额外获得 +5 积分',
      fx: { type: 'supportAround', per: 20, points: 5 },
      model: '周围（八向）每栋建筑每次结算 +5×⌊自身客流/20⌋'
    },
    {
      id: 'ThemePark', name: '噗卡主题公园', code: 'ThemePark', theme: 'fun', rarity: '史诗', price: 10,
      w: 2, h: 2, cap: 120, conv: 0, icon: '01_Fun_PukaLand.png',
      ability: '重复结算：每有 20 客流结算 1 次，首次 20 积分，此后每次结算多获得 3 积分',
      fx: { type: 'retriggerGrowth', every: 20, first: 20, growth: 3 },
      model: '结算次数 n = ⌊min(客流,容量)/20⌋ + 相邻电玩店数；总分 = 20n + 3·n(n-1)/2'
    },

    /* ---------- 消费 ---------- */
    {
      id: 'StreetShop', name: '街边小铺', code: 'StreetShop', theme: 'shop', rarity: '普通', price: 3,
      w: 1, h: 1, cap: 10, conv: 1, icon: '09_Shop_StreetShop.png',
      ability: '在场上时，每次换牌获得金币 1',
      fx: { type: 'coinOnReroll', value: 1 },
      model: '仅金币，不计入得分'
    },
    {
      id: 'Konbini', name: '社区便利店', code: 'Konbini', theme: 'shop', rarity: '普通', price: 3,
      w: 1, h: 1, cap: 10, conv: 1, icon: '10_Shop_Convenience.png',
      ability: '结算时，若相邻位置均存在建筑，获得金币 1',
      fx: { type: 'coinIfAdjFull', value: 1 },
      model: '四边相邻格全部有建筑 → 金币 +1（金币为参考值，不计入得分）'
    },
    {
      id: 'LargeStore', name: '大型商店', code: 'LargeStore', theme: 'shop', rarity: '稀有', price: 6,
      w: 1, h: 2, cap: 30, conv: 1, icon: '11_Shop_BigShop.png',
      ability: '首次结算时，场上每有 2 种不同名称建筑获得金币 1；此后每次结算获得金币 1',
      fx: { type: 'coinFirstPer2Names', value: 1 },
      model: '金币参考：1 + ⌊全场不同名称数/2⌋'
    },
    {
      id: 'LuxuryHall', name: '奢侈品长廊', code: 'LuxuryHall', theme: 'shop', rarity: '稀有', price: 6,
      w: 1, h: 3, cap: 60, conv: 1, icon: '24_Shop_LuxuryStore.png',
      ability: '结算时，如果本建筑客流达到容量上限，获得金币 2',
      fx: { type: 'coinIfCap', value: 2 },
      model: '客流 ≥ 容量 → 金币 +2（参考）'
    },
    {
      id: 'InvestCenter', name: '投资中心', code: 'InvestCenter', theme: 'shop', rarity: '史诗', price: 10,
      w: 2, h: 2, cap: 120, conv: 1, icon: '12_Shop_Investment.png',
      ability: '本关卡商业建筑每赚取金币 1，自身积分转化率提升 15%；关卡通过时获得金币 3',
      fx: { type: 'convFromCoins', perCoin: 0.15 },
      model: '转化率加成依赖商业建筑赚币，基础版不结算（可在参数中忽略）'
    },

    /* ---------- 自然 ---------- */
    {
      id: 'LittleGreen', name: '小绿化带', code: 'LittleGreen', theme: 'green', rarity: '普通', price: 3,
      w: 1, h: 1, cap: 5, conv: 1, icon: '13_Green_SmallBelt.png',
      ability: '放置时，清除 1 栋相邻建筑的负面效果并使其本关卡容量 +10',
      fx: { type: 'clearDebuff' },
      model: '基础版忽略负面效果，仅按 5 容量 / 100% 转化计分'
    },
    {
      id: 'CityGarden', name: '城市花园', code: 'CityGarden', theme: 'green', rarity: '普通', price: 3,
      w: 1, h: 1, cap: 5, conv: 1, icon: '14_Green_CityGarden.png',
      ability: '首次结算时，相邻每有 1 种不同名称的建筑，获得 +20 积分',
      fx: { type: 'firstSettlePerAdjName', value: 20 },
      model: '相邻不同名称种类数 × 20 固定积分（额外于 容量×转化率）'
    },
    {
      id: 'RainGarden', name: '雨水花市', code: 'RainGarden', theme: 'green', rarity: '稀有', price: 5,
      w: 1, h: 2, cap: 10, conv: 1, icon: '17_Green_EcoRoom.png',
      ability: '光环：所有相邻的计分建筑容量 +40（同一光环效果不叠加）',
      fx: { type: 'auraCap', value: 40 },
      model: '四向相邻（不含斜角）的计分建筑容量 +40；多座雨水花市不叠加'
    },
    {
      id: 'GreenHall', name: '绿荫长廊', code: 'GreenHall', theme: 'green', rarity: '稀有', price: 5,
      w: 1, h: 2, cap: 10, conv: 1, icon: '15_Green_RainGarden.png',
      ability: '光环：所有相邻的计分建筑积分转化率 +60%（同一光环效果不叠加）',
      fx: { type: 'auraConv', value: 0.6 },
      model: '四向相邻（不含斜角）的计分建筑转化率 +60%；多座不叠加'
    },
    {
      id: 'WishFountain', name: '纳库佩达许愿池', code: 'WishFountain', theme: 'green', rarity: '普通', price: 10,
      w: 2, h: 2, cap: 20, conv: 1, icon: '16_Green_WishingWell.png',
      ability: '光环：若相邻的计分建筑与另一栋自然建筑相邻，使其获得神赐（客流上限 +60、转化率 +60%）',
      fx: { type: 'auraGod', cap: 60, conv: 0.6 },
      model: '目标需同时：与许愿池相邻 + 与另一栋自然建筑相邻 → 容量 +60、转化率 +60%'
    },

    /* ---------- 交通 ---------- */
    {
      id: 'Metro', name: '地铁口', code: 'Metro', theme: 'traffic', rarity: '稀有', price: 6,
      w: 1, h: 2, cap: 0, conv: 0, icon: '21_Traffic_Metro.png',
      ability: '结算时，沿自身所在行、列向外延伸 2 格，为范围内的计分建筑提供 +15 客流',
      fx: { type: 'trafficLine', value: 15, range: 2 },
      model: '以自身每格为原点，向所在行、列各延伸 2 格（十字并集）内的计分建筑，每栋 +15'
    },
    {
      id: 'BikeStation', name: '共享骑车站', code: 'BikeStation', theme: 'traffic', rarity: '普通', price: 3,
      w: 1, h: 1, cap: 0, conv: 0, icon: '23_Traffic_SharingBike.png',
      ability: '结算时，为自身周围 1 圈内的计分建筑提供 +10 客流',
      fx: { type: 'trafficAround', value: 10 },
      model: '八向 1 圈内每栋计分建筑 +10（多站可叠加）'
    },
    {
      id: 'TrafficStation', name: '客运小站', code: 'TrafficStation', theme: 'traffic', rarity: '普通', price: 4,
      w: 1, h: 1, cap: 0, conv: 0, icon: '23_Traffic_SharingBike.png',
      ability: '结算时，生成一张临时的小批客流',
      fx: { type: 'pool', value: 40 },
      model: '折算成 40 点可自由分配的客流，工具自动分配给边际收益最高的建筑'
    },
    {
      id: 'CommuHouse', name: '通勤调度室', code: 'CommuHouse', theme: 'traffic', rarity: '稀有', price: 5,
      w: 1, h: 2, cap: 0, conv: 0, icon: '22_Traffic_DispatchStation.png',
      ability: '结算时，若自身短边两端外侧的计分建筑都受到交通建筑影响，为它们提供 +50 客流和 +50% 转化率',
      fx: { type: 'trafficShortSide', traffic: 50, conv: 0.5 },
      model: '短边两端外侧各 1 格都必须有计分建筑，且两栋都已受到交通建筑供流，才为这两栋提供 +50 客流 / +50% 转化率'
    },

    /* ---------- 特殊 ---------- */
    {
      id: 'BuildSite', name: '工地', code: 'BuildSite', theme: 'special', rarity: '普通', price: 3,
      w: 1, h: 1, cap: 0, conv: 1, icon: '19_Special_ConstructionSite.png',
      ability: '首次结算时，变化为一个随机相邻同尺寸建筑',
      fx: { type: 'transform' },
      model: '随机变化无法建模，基础版按 0 分占位处理'
    },
    {
      id: 'TempStore', name: '临时店铺', code: 'TempStore', theme: 'special', rarity: '普通', price: 3,
      w: 1, h: 1, cap: 15, conv: 1, icon: '18_Special_TempStore.png',
      ability: '同时拥有餐饮、娱乐、消费、自然、交通、通用主题',
      fx: { type: 'allTheme' },
      model: '主题判定视为全主题（可充当餐饮邻居等）'
    },
    {
      id: 'LoanCenter', name: '抵押中心', code: 'LoanCenter', theme: 'special', rarity: '史诗', price: 10,
      w: 2, h: 2, cap: 120, conv: 1, icon: '20_Special_MortgageCenter.png',
      ability: '每换掉 1 张手牌获得 +15 客流，自身最终结算积分 +20%，结算后重置',
      fx: { type: 'trafficOnReroll', value: 15 },
      model: '换牌次数不作为基础版输入，只算 120 容量 / 100% 转化'
    }
  ];

  const BY_ID = {};
  BUILDINGS.forEach(b => { BY_ID[b.id] = b; });

  /* 地块类型（来源：图鉴第 9 节） */
  const PLOTS = [
    { id: 'normal', name: '地块', tag: 'Normal', color: '#8b95a4', desc: '普通地块，可放置建筑。' },
    { id: 'river', name: '河景地块', tag: 'Riverside', color: '#3f8fd0', desc: '结算时存储相邻建筑最多 80 点溢出客流，再溢流给相邻未超载建筑。' },
    { id: 'high', name: '高价值地块', tag: 'HighValue', color: '#e8b93c', desc: '计分建筑每覆盖一格，获得 +15 客流、+15% 转化率。' },
    { id: 'monument', name: '城市纪念碑', tag: 'Monument', color: '#4fa06a', desc: '记录相邻建筑得分，获得其 25% 的额外积分。' }
  ];
  const PLOT_BY_ID = {};
  PLOTS.forEach(p => { PLOT_BY_ID[p.id] = p; });

  /* 棋盘限制（本局 debuff，可多选，逐条作用于结算） */
  const LIMITS = [
    { id: 'outerDecay', name: '外环衰退', rule: '占用当前棋盘最外一圈地块的建筑，结算积分 -50%（扩建后外环跟着外移）', short: '最外圈建筑 -50%' },
    { id: 'innerRoll', name: '同业内卷', rule: '场上除自己之外，每有 1 栋同主题建筑，该建筑结算积分 -8%（同主题重复也各算 1 栋）', short: '同主题每栋 -8%' },
    { id: 'heightCap', name: '限高令', rule: '占地 2 格及以上建筑：自身基础转化率与附加加成减半（光环加成不受影响）', short: '2 格以上建筑减半' },
    { id: 'tax', name: '经营税', rule: '本局所有来源产生的积分 -25%', short: '总分 -25%' },
    { id: 'jamZero', name: '拥堵问责', rule: '只要有建筑超过客流上限，本次结算积分归零', short: '有人超容量即归零' },
    { id: 'pollution', name: '污染事件', rule: '所有建筑客流上限 -10（最低 0）', short: '容量 -10' },
    { id: 'funControl', name: '娱乐管制', rule: '所有【娱乐】建筑转化率降至 75%', short: '娱乐转化率 75%' },
    { id: 'foodControl', name: '餐饮限令', rule: '所有【餐饮】建筑转化率降至 75%', short: '餐饮转化率 75%' }
  ];
  const LIMIT_BY_ID = {};
  LIMITS.forEach(l => { LIMIT_BY_ID[l.id] = l; });

  const GAME_DATA = { THEMES, RARITY, BUILDINGS, BY_ID, PLOTS, PLOT_BY_ID, LIMITS, LIMIT_BY_ID, version: '1.1 · 2026-11-20' };
  root.GAME_DATA = GAME_DATA;
  if (typeof module !== 'undefined' && module.exports) module.exports = GAME_DATA;
})(typeof globalThis !== 'undefined' ? globalThis : this);

