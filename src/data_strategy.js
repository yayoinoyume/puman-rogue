
/* 策略牌数据（来源：铺满全城道具图鉴_20261119 第 1 节，111 张）
   —— 只用于「参考 + 倍率显示」，不进入棋盘计分与求解 */
(function () {
  const CARDS = [
  {
    "num": "07",
    "code": "GourmetFrenzy",
    "name": "美食狂热",
    "theme": "餐饮",
    "themeKey": "food",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，场上每存在1栋餐饮建筑，提供+0.3倍率",
    "unlock": "默认解锁",
    "icon": "Joker_07_GourmetFrenzy_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.3,
          "per": {
            "unit": "theme",
            "theme": "food"
          }
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "09",
    "code": "GoldenJoker",
    "name": "黄金地段",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "普通",
    "effect": "通过关卡时，获得金币3",
    "unlock": "默认解锁",
    "icon": "Joker_09_GoldenJoker_Icon.webp",
    "spec": null,
    "cat": [
      "coin"
    ]
  },
  {
    "num": "10",
    "code": "GluttonJoker",
    "name": "美食城",
    "theme": "餐饮",
    "themeKey": "food",
    "price": 5,
    "rarity": "普通",
    "effect": "结算时，场上每有1栋餐饮建筑，提供+15积分",
    "unlock": "默认解锁",
    "icon": "Joker_10_GluttonJoker_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "11",
    "code": "TransitKing",
    "name": "交通枢纽",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "普通",
    "effect": "结算时，场上交通建筑每为其他建筑提供50客流，提供+0.4倍率",
    "unlock": "默认解锁",
    "icon": "Joker_11_TransitKing_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.4,
          "per": {
            "unit": "trafficProviderDiv",
            "div": 1
          },
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "14A",
    "code": "EarlyShowing",
    "name": "早场热映",
    "theme": "通用",
    "themeKey": "all",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，前12次娱乐建筑结算额外+10积分",
    "unlock": "默认解锁",
    "icon": "Joker_14A_EarlyShowing_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "15",
    "code": "IceCream",
    "name": "冰淇淋",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "普通",
    "effect": "结算时，提供120积分；每次结算后，本牌失去10积分，最低为0",
    "unlock": "默认解锁",
    "icon": "Joker_15_IceCream_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "16",
    "code": "PlayJoker",
    "name": "基建狂魔",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "普通",
    "effect": "结算时，场上每次建筑结算提供+10积分",
    "unlock": "默认解锁",
    "icon": "Joker_16_PlayJoker_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "21",
    "code": "RoadsideShops",
    "name": "沿街商铺",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "普通",
    "effect": "结算时，场上每有一栋接触可建设地块边界的建筑，提供+12积分",
    "unlock": "默认解锁",
    "icon": "Joker_21_RoadsideShops_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "22",
    "code": "CityObserver",
    "name": "城市观察员",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "普通",
    "effect": "结算时，场上每有1种不同名称的建筑，提供+10积分",
    "unlock": "默认解锁",
    "icon": "Joker_22_CityObserver_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "23",
    "code": "MicroDistrict",
    "name": "微型街区",
    "theme": "通用",
    "themeKey": "all",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，场上每有一栋占地1格的建筑，提供+12积分",
    "unlock": "默认解锁",
    "icon": "Joker_23_MicroDistrict_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "24",
    "code": "LevelUp",
    "name": "升级咯",
    "theme": "通用",
    "themeKey": "all",
    "price": 4,
    "rarity": "普通",
    "effect": "每使用一张修缮功能牌，这张牌获得+15积分",
    "unlock": "默认解锁",
    "icon": "Joker_24_LevelUp_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "25",
    "code": "EcoNetwork",
    "name": "生态网络",
    "theme": "自然",
    "themeKey": "green",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，场上每有1栋受到自然建筑增益的非自然计分建筑，提供+15积分",
    "unlock": "默认解锁",
    "icon": "Joker_25_EcoNetwork_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "43",
    "code": "CreditCard",
    "name": "超额支付",
    "theme": "通用",
    "themeKey": "all",
    "price": 1,
    "rarity": "普通",
    "effect": "规则：允许最多负债金币20",
    "unlock": "默认解锁",
    "icon": "Joker_43_CreditCard_Icon.webp",
    "spec": null,
    "cat": [
      "coin"
    ]
  },
  {
    "num": "47",
    "code": "StationPartnership",
    "name": "站点联营",
    "theme": "交通",
    "themeKey": "traffic",
    "price": 6,
    "rarity": "普通",
    "effect": "结算时，每有1栋提供客流的交通建筑，提供+0.6倍率",
    "unlock": "默认解锁",
    "icon": "Joker_47_StationPartnership_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.6,
          "per": {
            "unit": "trafficProvider"
          }
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "48",
    "code": "MysticSummit",
    "name": "破釜沉舟",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "普通",
    "effect": "结算时，若换牌次数耗尽，提供+1.5倍率",
    "unlock": "默认解锁",
    "icon": "Joker_48_MysticSummit_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 1.5,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "49",
    "code": "Swashbuckler",
    "name": "兄弟会",
    "theme": "通用",
    "themeKey": "all",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，其余策略牌售价每有金币1，提供+0.1倍率",
    "unlock": "默认解锁",
    "icon": "Joker_49_Swashbuckler_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.1,
          "per": {
            "unit": "jokerPriceOther"
          }
        }
      ]
    },
    "cat": [
      "mult",
      "coin"
    ]
  },
  {
    "num": "50",
    "code": "ShootTheMoon",
    "name": "收藏家",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "普通",
    "effect": "结算时，手牌中每有一张功能牌，提供+1倍率",
    "unlock": "默认解锁",
    "icon": "Joker_50_ShootTheMoon_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 1,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "51",
    "code": "GreedyJoker",
    "name": "原罪：暴食",
    "theme": "通用",
    "themeKey": "all",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，若场上餐饮建筑数量最多，提供+1.2倍率",
    "unlock": "默认解锁",
    "icon": "Joker_51_GreedyJoker_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 1.2,
          "cond": "most:food"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "52",
    "code": "LustyJoker",
    "name": "原罪：色欲",
    "theme": "通用",
    "themeKey": "all",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，若场上娱乐建筑数量最多，提供+1.2倍率",
    "unlock": "默认解锁",
    "icon": "Joker_52_LustyJoker_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 1.2,
          "cond": "most:fun"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "53",
    "code": "WrathfulJoker",
    "name": "原罪：贪婪",
    "theme": "通用",
    "themeKey": "all",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，若场上消费建筑数量最多，提供+1.2倍率",
    "unlock": "默认解锁",
    "icon": "Joker_53_WrathfulJoker_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 1.2,
          "cond": "most:shop"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "72",
    "code": "ComparisonShopper",
    "name": "货比三家",
    "theme": "通用",
    "themeKey": "all",
    "price": 4,
    "rarity": "普通",
    "effect": "规则：每间商店第一次刷新费用不消耗金币",
    "unlock": "默认解锁",
    "icon": "Joker_72_ComparisonShopper_Icon.webp",
    "spec": null,
    "cat": [
      "coin"
    ]
  },
  {
    "num": "73",
    "code": "GreenCredit",
    "name": "绿色信贷",
    "theme": "自然",
    "themeKey": "green",
    "price": 4,
    "rarity": "普通",
    "effect": "通过关卡时，每有2栋受到自然建筑增益的非自然计分建筑，获得金币1",
    "unlock": "默认解锁",
    "icon": "Joker_73_GreenCredit_Icon.webp",
    "spec": null,
    "cat": [
      "coin"
    ]
  },
  {
    "num": "76",
    "code": "MailInRebate",
    "name": "换新返利",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "普通",
    "effect": "随机选择一种主题，本关卡换掉该主题建筑时，获得金币2",
    "unlock": "默认解锁",
    "icon": "Joker_76_MailInRebate_Icon.webp",
    "spec": null,
    "cat": [
      "coin"
    ]
  },
  {
    "num": "77",
    "code": "TurnoverSpecialist",
    "name": "周转专员",
    "theme": "通用",
    "themeKey": "all",
    "price": 4,
    "rarity": "普通",
    "effect": "规则：每个关卡第一次换牌不消耗换牌次数",
    "unlock": "默认解锁",
    "icon": "Joker_77_TurnoverSpecialist_Icon.webp",
    "spec": null,
    "cat": [
      "other"
    ]
  },
  {
    "num": "81",
    "code": "WorkingCapital",
    "name": "流动资金",
    "theme": "消费",
    "themeKey": "shop",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，每持有金币10，提供+25积分",
    "unlock": "默认解锁",
    "icon": "Joker_81_WorkingCapital_Icon.webp",
    "spec": null,
    "cat": [
      "points",
      "coin"
    ]
  },
  {
    "num": "82",
    "code": "ComboMeal",
    "name": "双拼套餐",
    "theme": "餐饮",
    "themeKey": "food",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，每有1栋与不同名称餐饮建筑相邻的餐饮建筑，提供+20积分",
    "unlock": "默认解锁",
    "icon": "Joker_82_ComboMeal_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "85",
    "code": "BustlingAtmosphere",
    "name": "烟火气息",
    "theme": "餐饮",
    "themeKey": "food",
    "price": 4,
    "rarity": "普通",
    "effect": "餐饮建筑相邻每有另一栋餐饮建筑，其积分转化率+20%",
    "unlock": "默认解锁",
    "icon": "Joker_85_BustlingAtmosphere_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "86",
    "code": "StreetPerformance",
    "name": "街头演出",
    "theme": "娱乐",
    "themeKey": "fun",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，场上每有1栋娱乐建筑，提供+15积分",
    "unlock": "默认解锁",
    "icon": "Joker_86_StreetPerformance_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "87",
    "code": "ArrivalTraffic",
    "name": "到站客流",
    "theme": "交通",
    "themeKey": "traffic",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，每有1栋获得交通建筑客流的计分建筑，提供+15积分",
    "unlock": "默认解锁",
    "icon": "Joker_87_ArrivalTraffic_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "89",
    "code": "StrengthInNumbers",
    "name": "人多势众",
    "theme": "通用",
    "themeKey": "all",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，每持有1张策略牌，提供+0.3倍率，本牌计入数量",
    "unlock": "默认解锁",
    "icon": "Joker_89_StrengthInNumbers_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.3,
          "per": {
            "unit": "joker"
          }
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "90",
    "code": "GrandOpening",
    "name": "开业大吉",
    "theme": "通用",
    "themeKey": "all",
    "price": 2,
    "rarity": "普通",
    "effect": "结算时，提供+0.5倍率",
    "unlock": "默认解锁",
    "icon": "Joker_90_GrandOpening_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.5
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "91",
    "code": "ViralHit",
    "name": "加注骰子",
    "theme": "通用",
    "themeKey": "all",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，随机提供0~3倍率",
    "unlock": "默认解锁",
    "icon": "Joker_91_ViralHit_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "92",
    "code": "SpareRoom",
    "name": "留一手",
    "theme": "通用",
    "themeKey": "all",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，若手牌中至少有一张建筑牌，提供+100积分",
    "unlock": "默认解锁",
    "icon": "Joker_92_SpareRoom_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "93",
    "code": "PopUpCraze",
    "name": "短期热潮",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "普通",
    "effect": "结算时，提供+2.5倍率；每通过1个关卡，本牌失去+0.5倍率",
    "unlock": "默认解锁",
    "icon": "Joker_93_PopUpCraze_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 2.5
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "94",
    "code": "ToolkitJoker",
    "name": "营运工具箱",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "普通",
    "effect": "结算时，完整牌库中每有一张功能牌，提供+40积分",
    "unlock": "默认解锁",
    "icon": "Joker_94_ToolkitJoker_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "97",
    "code": "MoreGuests",
    "name": "客源滚滚",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "普通",
    "effect": "规则：每次换牌时生成一张临时的小批客流",
    "unlock": "默认解锁",
    "icon": "Joker_97_MoreGuests_Icon.webp",
    "spec": null,
    "cat": [
      "other"
    ]
  },
  {
    "num": "98",
    "code": "EmptyLand",
    "name": "城市留白",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "普通",
    "effect": "结算时，场上每有1个未被建筑占据的可建设地块，提供+10积分",
    "unlock": "默认解锁",
    "icon": "Joker_98_EmptyLand_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "102",
    "code": "GardenRenewal",
    "name": "伐木工",
    "theme": "自然",
    "themeKey": "green",
    "price": 5,
    "rarity": "普通",
    "effect": "拆除一栋自然建筑时，获得金币4",
    "unlock": "默认解锁",
    "icon": "Joker_102_GardenRenewal_Icon.webp",
    "spec": null,
    "cat": [
      "coin"
    ]
  },
  {
    "num": "106",
    "code": "ClearanceSale",
    "name": "穷开心",
    "theme": "消费",
    "themeKey": "shop",
    "price": 5,
    "rarity": "普通",
    "effect": "若金币<10，结算时，每栋消费建筑提供+30积分",
    "unlock": "默认解锁",
    "icon": "Joker_106_ClearanceSale_Icon.webp",
    "spec": null,
    "cat": [
      "points",
      "coin"
    ]
  },
  {
    "num": "110",
    "code": "MerchSales",
    "name": "周边售卖",
    "theme": "娱乐",
    "themeKey": "fun",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，若存在结算至少3次的娱乐建筑，获得金币2",
    "unlock": "默认解锁",
    "icon": "Joker_110_MerchSales_Icon.webp",
    "spec": null,
    "cat": [
      "points",
      "coin"
    ]
  },
  {
    "num": "111",
    "code": "WarmupShow",
    "name": "暖场演出",
    "theme": "娱乐",
    "themeKey": "fun",
    "price": 4,
    "rarity": "普通",
    "effect": "结算时，若场上所有娱乐建筑一共结算至少8次，提供+120积分",
    "unlock": "默认解锁",
    "icon": "Joker_111_WarmupShow_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "03",
    "code": "CrowdFrenzy",
    "name": "人来疯",
    "theme": "交通",
    "themeKey": "traffic",
    "price": 6,
    "rarity": "稀有",
    "effect": "结算时，总客流条每有50客流，这张牌提供+0.4倍率",
    "unlock": "总客流条上限达到500",
    "icon": "Joker_03_CrowdFrenzy_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.4,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "04",
    "code": "CrowdMagnet",
    "name": "全天候客流",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "稀有",
    "effect": "规则：打出客流牌时，额外为指定目标相邻的建筑提供+15客流",
    "unlock": "默认解锁",
    "icon": "Joker_04_CrowdMagnet_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "08",
    "code": "ForestRestaurant",
    "name": "自然餐厅",
    "theme": "餐饮",
    "themeKey": "food",
    "price": 8,
    "rarity": "稀有",
    "effect": "规则：所有自然建筑同时被视为餐饮建筑",
    "unlock": "玩家累计购买4次餐饮建筑、4次自然建筑",
    "icon": "Joker_08_ForestRestaurant_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "12",
    "code": "SynergyMaster",
    "name": "连线大师",
    "theme": "通用",
    "themeKey": "all",
    "price": 7,
    "rarity": "稀有",
    "effect": "结算时，场上建筑本次每成功触发1次联动效果，本牌提供＋0.1倍率",
    "unlock": "默认解锁",
    "icon": "Joker_12_SynergyMaster_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.1,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "13",
    "code": "OneMoreRound",
    "name": "好事成双",
    "theme": "娱乐",
    "themeKey": "fun",
    "price": 7,
    "rarity": "稀有",
    "effect": "规则：所有具有重复结算效果的娱乐建筑，结算次数+2",
    "unlock": "单次结算中，场上总结算次数达到20次",
    "icon": "Joker_13_OneMoreRound_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "17",
    "code": "HighRiseJoker",
    "name": "摩天巨构",
    "theme": "通用",
    "themeKey": "all",
    "price": 7,
    "rarity": "稀有",
    "effect": "结算时，场上占地2格及以上的建筑，每栋提供+20积分与+0.4倍率",
    "unlock": "默认解锁",
    "icon": "Joker_17_HighRiseJoker_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.4,
          "per": {
            "unit": "big"
          }
        }
      ]
    },
    "cat": [
      "mult",
      "points"
    ]
  },
  {
    "num": "18",
    "code": "NailHouse",
    "name": "钉子户",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "稀有",
    "effect": "结算时，场上每有1栋四周被围合的建筑，提供+0.2倍率",
    "unlock": "默认解锁",
    "icon": "Joker_18_NailHouse_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.2,
          "per": {
            "unit": "enclosed"
          }
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "20",
    "code": "GreenOasis",
    "name": "绿洲生态",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "稀有",
    "effect": "结算时，每有1栋自然建筑，提供+20积分和+0.2倍率；每有1栋与河景地块相邻的建筑，额外提供+10积分和+0.1倍率",
    "unlock": "默认解锁",
    "icon": "Joker_20_GreenOasis_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.2,
          "per": {
            "unit": "theme",
            "theme": "green"
          }
        },
        {
          "v": 0.1,
          "per": {
            "unit": "riverAdj"
          }
        }
      ]
    },
    "cat": [
      "mult",
      "points"
    ]
  },
  {
    "num": "26",
    "code": "LandmarkProject",
    "name": "地标工程",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "稀有",
    "effect": "基础客流容量最高的一栋计分建筑，积分转化率提升100%",
    "unlock": "默认解锁",
    "icon": "Joker_26_LandmarkProject_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "28",
    "code": "LastStand",
    "name": "全场结算",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "稀有",
    "effect": "结算时，若本次为本关卡最后一次结算，提供×2倍率",
    "unlock": "默认解锁",
    "icon": "Joker_28_LastStand_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 2,
          "cond": "last"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "29",
    "code": "FirstCharge",
    "name": "一鼓作气",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "稀有",
    "effect": "规则：本关卡首次结算时提供×3倍率；第二次结算最终得分为0",
    "unlock": "默认解锁",
    "icon": "Joker_29_FirstCharge_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 3,
          "cond": "first"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "30",
    "code": "HologramProjection",
    "name": "军备扩充",
    "theme": "通用",
    "themeKey": "all",
    "price": 7,
    "rarity": "稀有",
    "effect": "每向牌库增加一张建筑牌，这张牌获得×0.1倍率",
    "unlock": "游戏结束时，牌库中至少有20张建筑牌",
    "icon": "Joker_30_HologramProjection_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 0.1,
          "per": {
            "unit": "deckBuilding"
          }
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "31",
    "code": "Ramen",
    "name": "工资帽",
    "theme": "通用",
    "themeKey": "all",
    "price": 7,
    "rarity": "稀有",
    "effect": "提供×2倍率；每换掉1张牌，这张牌失去×0.02倍率",
    "unlock": "不换牌赢得一个关卡",
    "icon": "Joker_31_Ramen_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 2
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "37",
    "code": "OnSiteDispatch",
    "name": "临场调度",
    "theme": "通用",
    "themeKey": "all",
    "price": 7,
    "rarity": "稀有",
    "effect": "若本回合打出至少2张功能牌，则结算时提供×2.5倍率",
    "unlock": "默认解锁",
    "icon": "Joker_37_OnSiteDispatch_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 2.5,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "38",
    "code": "RefinedLifestyle",
    "name": "精致生活",
    "theme": "通用",
    "themeKey": "all",
    "price": 8,
    "rarity": "稀有",
    "effect": "结算时，牌库中每有1张带有正面附加效果的建筑牌，本牌提供的乘算倍率增加0.2",
    "unlock": "默认解锁",
    "icon": "Joker_38_RefinedLifestyle_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 0.2,
          "per": {
            "unit": "extraEffect"
          },
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "42",
    "code": "ParallelTransit",
    "name": "并线经营",
    "theme": "交通",
    "themeKey": "traffic",
    "price": 7,
    "rarity": "稀有",
    "effect": "结算时，若场上有两栋交通建筑相邻，提供+2.5倍率",
    "unlock": "玩家累计使用客流牌10次",
    "icon": "Joker_42_ParallelTransit_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 2.5,
          "cond": "twoTrafficAdj"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "44",
    "code": "CityPass",
    "name": "全城联票",
    "theme": "娱乐",
    "themeKey": "fun",
    "price": 6,
    "rarity": "稀有",
    "effect": "规则：每有2栋不具有重复结算的娱乐建筑，所有重复结算娱乐建筑结算次数+1",
    "unlock": "默认解锁",
    "icon": "Joker_44_CityPass_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "45",
    "code": "MrBones",
    "name": "超越生死",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "稀有",
    "effect": "规则：结算次数耗尽时，若分数≥目标分数的25%则可通过关卡，生效后自毁",
    "unlock": "输掉一局游戏",
    "icon": "Joker_45_MrBones_Icon.webp",
    "spec": null,
    "cat": [
      "other"
    ]
  },
  {
    "num": "46",
    "code": "Consumerism",
    "name": "消费主义",
    "theme": "消费",
    "themeKey": "shop",
    "price": 7,
    "rarity": "稀有",
    "effect": "购买直售栏位商品时，获得金币1；商店刷新时，获得金币2",
    "unlock": "默认解锁",
    "icon": "Joker_46_Consumerism_Icon.webp",
    "spec": null,
    "cat": [
      "coin"
    ]
  },
  {
    "num": "54",
    "code": "GreenJoker",
    "name": "包工头",
    "theme": "通用",
    "themeKey": "all",
    "price": 7,
    "rarity": "稀有",
    "effect": "每放置1张建筑牌，这张牌获得×0.02倍率；每换掉1张牌，这张牌失去×0.02倍率",
    "unlock": "默认解锁",
    "icon": "Joker_54_GreenJoker_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 0.02,
          "per": {
            "unit": "count"
          }
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "55",
    "code": "ProjectSupervisor",
    "name": "工程监理",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "稀有",
    "effect": "每使用一次修缮或拆除，这张牌获得+0.2倍率",
    "unlock": "默认解锁",
    "icon": "Joker_55_ProjectSupervisor_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.2,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "56",
    "code": "GoldenHours",
    "name": "工程验收",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "稀有",
    "effect": "结算时，场上建筑总结算次数达到15次时提供+1.5倍率；达到30次时额外提供+1.5倍率",
    "unlock": "默认解锁",
    "icon": "Joker_56_GoldenHours_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 1.5,
          "cond": "settleSum>=15"
        },
        {
          "v": 1.5,
          "cond": "settleSum>=30"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "57",
    "code": "FinancialAdvisor",
    "name": "理财顾问",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "稀有",
    "effect": "通过关卡时，每获得金币1利息，获得+0.06倍率",
    "unlock": "默认解锁",
    "icon": "Joker_57_FinancialAdvisor_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.06,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult",
      "coin"
    ]
  },
  {
    "num": "58",
    "code": "BusPriorityLane",
    "name": "公交专线",
    "theme": "交通",
    "themeKey": "traffic",
    "price": 5,
    "rarity": "稀有",
    "effect": "交通建筑提供的客流提高50%",
    "unlock": "默认解锁",
    "icon": "Joker_58_BusPriorityLane_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "59",
    "code": "BrandFranchise",
    "name": "品牌加盟",
    "theme": "餐饮",
    "themeKey": "food",
    "price": 6,
    "rarity": "稀有",
    "effect": "结算时，场上每有一种成对的餐饮建筑，提供+0.8倍率",
    "unlock": "默认解锁",
    "icon": "Joker_59_BrandFranchise_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.8,
          "per": {
            "unit": "themePairs",
            "theme": "food"
          }
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "60",
    "code": "BookendEcho",
    "name": "首尾呼应",
    "theme": "通用",
    "themeKey": "all",
    "price": 5,
    "rarity": "稀有",
    "effect": "结算时，拥有至少3张策略牌，且最上方与最下方策略牌品质相同时，提供+2倍率",
    "unlock": "默认解锁",
    "icon": "Joker_60_BookendEcho_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 2,
          "cond": "bookend"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "61",
    "code": "CityLightShow",
    "name": "城市灯光秀",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "稀有",
    "effect": "结算时，场上建筑每有1种不同的正面附加效果，提供+0.6倍率",
    "unlock": "默认解锁",
    "icon": "Joker_61_CityLightShow_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.6,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "62",
    "code": "FoodStreet",
    "name": "满汉全席",
    "theme": "餐饮",
    "themeKey": "food",
    "price": 6,
    "rarity": "稀有",
    "effect": "结算时，每种与不同名称餐饮建筑相邻的餐饮建筑，提供+0.6倍率",
    "unlock": "默认解锁",
    "icon": "Joker_62_FoodStreet_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.6,
          "per": {
            "unit": "foodNeighborName"
          }
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "63",
    "code": "Biodiversity",
    "name": "生物多样性",
    "theme": "自然",
    "themeKey": "green",
    "price": 6,
    "rarity": "稀有",
    "effect": "结算时，每种光环每影响1种主题的非自然计分建筑，提供+0.5倍率",
    "unlock": "默认解锁",
    "icon": "Joker_63_Biodiversity_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.5,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "64",
    "code": "NightEconomy",
    "name": "夜间经济",
    "theme": "消费",
    "themeKey": "shop",
    "price": 7,
    "rarity": "稀有",
    "effect": "结算时，场上每有1栋消费建筑，提供+0.3倍率；本关卡最后一次结算时改为每栋提供+0.6倍率",
    "unlock": "默认解锁",
    "icon": "Joker_64_NightEconomy_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.3,
          "per": {
            "unit": "theme",
            "theme": "shop"
          }
        },
        {
          "v": 0.3,
          "per": {
            "unit": "theme",
            "theme": "shop"
          },
          "cond": "last"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "65",
    "code": "FullLoadLine",
    "name": "满载专线",
    "theme": "交通",
    "themeKey": "traffic",
    "price": 6,
    "rarity": "稀有",
    "effect": "结算时，每有1种获得交通建筑客流且客流达到容量上限的计分建筑，提供+0.4倍率",
    "unlock": "默认解锁",
    "icon": "Joker_65_FullLoadLine_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.4,
          "per": {
            "unit": "trafficFull"
          }
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "66",
    "code": "DemolitionOffice",
    "name": "拆迁办",
    "theme": "交通",
    "themeKey": "traffic",
    "price": 6,
    "rarity": "稀有",
    "effect": "每拆除一栋非交通建筑，这张牌获得+0.3倍率",
    "unlock": "默认解锁",
    "icon": "Joker_66_DemolitionOffice_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.3,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "67",
    "code": "OniWarrior",
    "name": "异象：鬼郎丸",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "稀有",
    "effect": "进入关卡时，吞噬上方策略牌，吞噬对象的售价每有金币1，鬼郎丸获得+0.1倍率",
    "unlock": "玩家累计售出10次策略牌",
    "icon": "Joker_67_OniWarrior_Icon.webp",
    "spec": {
      "eatAbove": 0.1
    },
    "cat": [
      "mult",
      "coin"
    ]
  },
  {
    "num": "68",
    "code": "WelcomeBack",
    "name": "欢迎您再来",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "稀有",
    "effect": "每次商店刷新，这张牌获得+0.2倍率",
    "unlock": "默认解锁",
    "icon": "Joker_68_WelcomeBack_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.2,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "71",
    "code": "NewTransitRoute",
    "name": "新线开通",
    "theme": "交通",
    "themeKey": "traffic",
    "price": 6,
    "rarity": "稀有",
    "effect": "结算时，场上每有1栋受到交通建筑影响的计分建筑，本牌获得+0.02倍率",
    "unlock": "默认解锁",
    "icon": "Joker_71_NewTransitRoute_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.02,
          "per": {
            "unit": "trafficFed"
          }
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "74",
    "code": "BigIsGood",
    "name": "收租公",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "稀有",
    "effect": "结算时，每一栋2格及以上的建筑有1/3几率获得金币1",
    "unlock": "默认解锁",
    "icon": "Joker_74_BigIsGood_Icon.webp",
    "spec": null,
    "cat": [
      "points",
      "coin"
    ]
  },
  {
    "num": "75",
    "code": "DelayedGratification",
    "name": "永不言弃",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "稀有",
    "effect": "通过关卡时，若未使用换牌，则每次换牌机会获得金币2",
    "unlock": "默认解锁",
    "icon": "Joker_75_DelayedGratification_Icon.webp",
    "spec": null,
    "cat": [
      "coin"
    ]
  },
  {
    "num": "78",
    "code": "TenantSubsidy",
    "name": "入驻补贴",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "稀有",
    "effect": "随机选择一种主题，本关卡放置该主题建筑时，获得金币2",
    "unlock": "默认解锁",
    "icon": "Joker_78_TenantSubsidy_Icon.webp",
    "spec": null,
    "cat": [
      "coin"
    ]
  },
  {
    "num": "79",
    "code": "ImportantCustomer",
    "name": "重要客户",
    "theme": "消费",
    "themeKey": "shop",
    "price": 8,
    "rarity": "稀有",
    "effect": "利息金币获得数量翻倍",
    "unlock": "本局游戏通过利息赚取50金币",
    "icon": "Joker_79_ImportantCustomer_Icon.webp",
    "spec": null,
    "cat": [
      "coin"
    ]
  },
  {
    "num": "80",
    "code": "CommercialBank",
    "name": "商业银行",
    "theme": "消费",
    "themeKey": "shop",
    "price": 7,
    "rarity": "稀有",
    "effect": "规则：关卡结束时，场上每有1栋消费建筑，利息上限金币+1",
    "unlock": "默认解锁",
    "icon": "Joker_80_CommercialBank_Icon.webp",
    "spec": null,
    "cat": [
      "coin"
    ]
  },
  {
    "num": "83",
    "code": "SignboardStreet",
    "name": "招牌街",
    "theme": "餐饮",
    "themeKey": "food",
    "price": 7,
    "rarity": "稀有",
    "effect": "每有一种餐饮建筑，所有餐饮建筑获得5客流",
    "unlock": "场上同时存在4种餐饮主题建筑",
    "icon": "Joker_83_SignboardStreet_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "84",
    "code": "MembershipPass",
    "name": "会员通票",
    "theme": "娱乐",
    "themeKey": "fun",
    "price": 6,
    "rarity": "稀有",
    "effect": "规则：娱乐建筑触发【重复结算】所需客流-5",
    "unlock": "默认解锁",
    "icon": "Joker_84_MembershipPass_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "95",
    "code": "EmpowerDna",
    "name": "复印中心",
    "theme": "通用",
    "themeKey": "all",
    "price": 7,
    "rarity": "稀有",
    "effect": "规则：每个关卡首次成功使用非临时功能牌时，复制该牌并将副本加入抽牌堆",
    "unlock": "游戏结束时，牌库中至少有5张功能牌",
    "icon": "Joker_95_EmpowerDna_Icon.webp",
    "spec": null,
    "cat": [
      "other"
    ]
  },
  {
    "num": "99",
    "code": "LessIsMore",
    "name": "低密度开发",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "稀有",
    "effect": "结算时，若场上建筑不超过8栋，提供+2倍率",
    "unlock": "默认解锁",
    "icon": "Joker_99_LessIsMore_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 2,
          "cond": "count<=8"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "100",
    "code": "PuzzleGame",
    "name": "拼图达人",
    "theme": "通用",
    "themeKey": "all",
    "price": 8,
    "rarity": "稀有",
    "effect": "结算时，若场上所有可建设地块均被建筑占据，提供×2.5倍率",
    "unlock": "默认解锁",
    "icon": "Joker_100_PuzzleGame_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 2.5,
          "cond": "full"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "103",
    "code": "GreenAudit",
    "name": "物种普查",
    "theme": "自然",
    "themeKey": "green",
    "price": 7,
    "rarity": "稀有",
    "effect": "规则：首次结算后，每有1种自然建筑，抽1张牌",
    "unlock": "同时换掉至少两张自然建筑",
    "icon": "Joker_103_GreenAudit_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "104",
    "code": "GreenArchive",
    "name": "生态红利",
    "theme": "自然",
    "themeKey": "green",
    "price": 6,
    "rarity": "稀有",
    "effect": "通关时，每种受自然增益的非自然计分建筑，使本牌获得＋0.05倍率",
    "unlock": "通关一局游戏时，携带不少于4张自然建筑",
    "icon": "Joker_104_GreenArchive_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.05,
          "per": {
            "unit": "greenFed"
          },
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "105",
    "code": "Greenway",
    "name": "依山傍水",
    "theme": "自然",
    "themeKey": "green",
    "price": 5,
    "rarity": "稀有",
    "effect": "结算时，计分建筑相邻每有一栋自然建筑，积分转化率+30%",
    "unlock": "默认解锁",
    "icon": "Joker_105_Greenway_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "107",
    "code": "CreditTerms",
    "name": "账期经营",
    "theme": "消费",
    "themeKey": "shop",
    "price": 6,
    "rarity": "稀有",
    "effect": "允许负债金币10；结算时，场上每种不同的消费建筑提供＋0.5倍率",
    "unlock": "同时换掉至少两张消费建筑",
    "icon": "Joker_107_CreditTerms_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.5,
          "per": {
            "unit": "shopDistinct"
          }
        }
      ]
    },
    "cat": [
      "mult",
      "coin"
    ]
  },
  {
    "num": "108",
    "code": "BrandExpansion",
    "name": "品牌拓展",
    "theme": "消费",
    "themeKey": "shop",
    "price": 5,
    "rarity": "稀有",
    "effect": "每张主题为消费的建筑牌加入牌库时，本牌获得+0.4倍率",
    "unlock": "默认解锁",
    "icon": "Joker_108_BrandExpansion_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.4,
          "per": {
            "unit": "deckShop"
          }
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "109",
    "code": "TourBuzz",
    "name": "巡演口碑",
    "theme": "娱乐",
    "themeKey": "fun",
    "price": 5,
    "rarity": "稀有",
    "effect": "通关时，如果一栋娱乐建筑本关卡累计结算至少6次，本牌获得+0.4倍率",
    "unlock": "同时换掉至少两张娱乐建筑",
    "icon": "Joker_109_TourBuzz_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.4,
          "cond": "funMax>=6"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "01",
    "code": "Blueprint",
    "name": "复制",
    "theme": "通用",
    "themeKey": "all",
    "price": 10,
    "rarity": "史诗",
    "effect": "规则：复制其上方策略牌的能力",
    "unlock": "赢得一局游戏",
    "icon": "Joker_01_Blueprint_Icon.webp",
    "spec": {
      "copy": "above"
    },
    "cat": [
      "other"
    ]
  },
  {
    "num": "02",
    "code": "Brainstorm",
    "name": "首位拷贝",
    "theme": "通用",
    "themeKey": "all",
    "price": 10,
    "rarity": "史诗",
    "effect": "规则：复制位于最下方策略牌的能力",
    "unlock": "本局游戏中累计换掉餐饮、娱乐、消费、自然、交通五种主题的建筑牌",
    "icon": "Joker_02_Brainstorm_Icon.webp",
    "spec": {
      "copy": "bottom"
    },
    "cat": [
      "other"
    ]
  },
  {
    "num": "05",
    "code": "EntertainmentSupremacy",
    "name": "娱乐至上",
    "theme": "娱乐",
    "themeKey": "fun",
    "price": 8,
    "rarity": "史诗",
    "effect": "结算时，若本次建筑总计结算次数大于30，提供×3倍率",
    "unlock": "玩家累计购买5次主题为娱乐的策略牌",
    "icon": "Joker_05_EntertainmentSupremacy_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 3,
          "cond": "settleSum>30"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "06",
    "code": "Environmentalist",
    "name": "环保主义",
    "theme": "自然",
    "themeKey": "green",
    "price": 8,
    "rarity": "史诗",
    "effect": "规则：自然建筑可以被升级；升级后，该建筑的光环效果数值提升100%",
    "unlock": "玩家累计使用【修缮】功能牌5次",
    "icon": "Joker_06_Environmentalist_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "19",
    "code": "Tycoon",
    "name": "商界大亨",
    "theme": "消费",
    "themeKey": "shop",
    "price": 8,
    "rarity": "史诗",
    "effect": "结算时，每持有金币10，这张牌提供+0.7倍率",
    "unlock": "游戏结束时，单局游戏中至少拥有50金币",
    "icon": "Joker_19_Tycoon_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.7,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult",
      "coin"
    ]
  },
  {
    "num": "27",
    "code": "CentralHub",
    "name": "集中枢纽",
    "theme": "交通",
    "themeKey": "traffic",
    "price": 8,
    "rarity": "史诗",
    "effect": "受到至少三个交通建筑影响的建筑，积分转化率增加200%",
    "unlock": "场上同时存在至少3栋交通建筑",
    "icon": "Joker_27_CentralHub_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "32",
    "code": "CoreTeam",
    "name": "核心班底",
    "theme": "通用",
    "themeKey": "all",
    "price": 6,
    "rarity": "史诗",
    "effect": "结算时，若持有的策略牌不超过4张，提供×3.5倍率，本牌计入数量",
    "unlock": "通关一局游戏时，只拥有不超过4张策略牌",
    "icon": "Joker_32_CoreTeam_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 3.5,
          "cond": "jokers<=4"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "33",
    "code": "BigSpender",
    "name": "一掷千金",
    "theme": "消费",
    "themeKey": "shop",
    "price": 8,
    "rarity": "史诗",
    "effect": "规则：首次结算时，若持有至少金币50，自动支付金币10，本关卡提供×2.5倍率",
    "unlock": "玩家累计购买5次主题为消费的策略牌",
    "icon": "Joker_33_BigSpender_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 2.5,
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult",
      "coin"
    ]
  },
  {
    "num": "34",
    "code": "CommercialEmpire",
    "name": "商业帝国",
    "theme": "消费",
    "themeKey": "shop",
    "price": 7,
    "rarity": "史诗",
    "effect": "结算时，若场上至少有4种不同名称的消费建筑，提供×2倍率",
    "unlock": "场上放置至少4栋娱乐建筑",
    "icon": "Joker_34_CommercialEmpire_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 2,
          "cond": "shopNames>=4"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "35",
    "code": "RestaurantGroup",
    "name": "餐饮集团",
    "theme": "餐饮",
    "themeKey": "food",
    "price": 8,
    "rarity": "史诗",
    "effect": "结算时，若存在3种成对的不同餐饮建筑，提供×3倍率",
    "unlock": "玩家累计购买5次主题为餐饮的策略牌",
    "icon": "Joker_35_RestaurantGroup_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 3,
          "cond": "foodPairs>=3"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "36",
    "code": "LivableCity",
    "name": "宜居城市",
    "theme": "自然",
    "themeKey": "green",
    "price": 8,
    "rarity": "史诗",
    "effect": "结算时，若至少有8种非自然计分建筑受到自然建筑增益，提供×3倍率",
    "unlock": "玩家累计购买5次主题为自然的策略牌",
    "icon": "Joker_36_LivableCity_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 3,
          "cond": "greenFed>=8"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "39",
    "code": "UrbanArtery",
    "name": "城市动脉",
    "theme": "交通",
    "themeKey": "traffic",
    "price": 8,
    "rarity": "史诗",
    "effect": "结算时，若场上存在至少20栋建筑受到交通建筑的增益，提供×3倍率",
    "unlock": "玩家累计购买5次主题为交通的策略牌",
    "icon": "Joker_39_UrbanArtery_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 3,
          "cond": "trafficFed>=20"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "40",
    "code": "FlagshipStore",
    "name": "招牌名店",
    "theme": "餐饮",
    "themeKey": "food",
    "price": 7,
    "rarity": "史诗",
    "effect": "结算时，若场上存在餐饮建筑本回合产生积分>=100，提供×2倍率",
    "unlock": "单栋建筑结算时至少获得200积分",
    "icon": "Joker_40_FlagshipStore_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 2,
          "cond": "foodScore>=100"
        }
      ]
    },
    "cat": [
      "mult",
      "points"
    ]
  },
  {
    "num": "41",
    "code": "HeadlineStar",
    "name": "当红主演",
    "theme": "娱乐",
    "themeKey": "fun",
    "price": 7,
    "rarity": "史诗",
    "effect": "结算时，若场上有1栋娱乐建筑本次结算至少6次，提供×2倍率",
    "unlock": "单个建筑单回合至少结算4次",
    "icon": "Joker_41_HeadlineStar_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 2,
          "cond": "funMax>=6"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "69",
    "code": "BoxOfficeChampion",
    "name": "票房冠军",
    "theme": "娱乐",
    "themeKey": "fun",
    "price": 7,
    "rarity": "史诗",
    "effect": "结算时，取本次结算次数最高的娱乐建筑，该建筑每结算1次，提供+0.5倍率",
    "unlock": "默认解锁",
    "icon": "Joker_69_BoxOfficeChampion_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 0.5,
          "per": {
            "unit": "funMaxSettle"
          }
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "70",
    "code": "InternalBidding",
    "name": "内部招标",
    "theme": "交通",
    "themeKey": "traffic",
    "price": 7,
    "rarity": "史诗",
    "effect": "结算时，若本关卡累计拆除至少4格非交通建筑，场上每有1栋交通建筑提供+2倍率",
    "unlock": "默认解锁",
    "icon": "Joker_70_InternalBidding_Icon.webp",
    "spec": {
      "add": [
        {
          "v": 2,
          "per": {
            "unit": "theme",
            "theme": "traffic"
          },
          "cond": "unknown"
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "88",
    "code": "PickySelection",
    "name": "精挑细选",
    "theme": "通用",
    "themeKey": "all",
    "price": 8,
    "rarity": "史诗",
    "effect": "规则：手牌上限-1，结算时提供+250积分",
    "unlock": "单次结算得到至少10000分",
    "icon": "Joker_88_PickySelection_Icon.webp",
    "spec": null,
    "cat": [
      "points"
    ]
  },
  {
    "num": "96",
    "code": "OnePunch",
    "name": "一锤定音",
    "theme": "通用",
    "themeKey": "all",
    "price": 7,
    "rarity": "史诗",
    "effect": "规则：每关卡结算次数降为1，手牌上限+2，换牌次数+1；结算时提供×4倍率",
    "unlock": "关卡首次结算达到目标分数",
    "icon": "Joker_96_OnePunch_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 4
        }
      ]
    },
    "cat": [
      "mult"
    ]
  },
  {
    "num": "101",
    "code": "SmallThingsAddUp",
    "name": "聚沙成塔",
    "theme": "通用",
    "themeKey": "all",
    "price": 8,
    "rarity": "史诗",
    "effect": "结算时，本关卡每成功放置1栋建筑，本牌提供的乘算倍率增加×0.06",
    "unlock": "场上同时存在15栋建筑",
    "icon": "Joker_101_SmallThingsAddUp_Icon.webp",
    "spec": {
      "mul": [
        {
          "v": 0.06,
          "per": {
            "unit": "count"
          }
        }
      ]
    },
    "cat": [
      "mult"
    ]
  }
];
  const BY_CODE = {};
  CARDS.forEach(c => { BY_CODE[c.code] = c; });
  const CATS = [
    { key: 'mult', name: '倍率' },
    { key: 'points', name: '积分' },
    { key: 'coin', name: '金币' },
    { key: 'other', name: '其他' }
  ];
  window.STRATEGY_DATA = {
    cards: CARDS, BY_CODE, CATS, RARITY_LIST: ['普通', '稀有', '史诗'], version: '1.2 · 2026-11-23'
  };
})();

