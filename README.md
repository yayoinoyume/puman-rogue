# 铺满全城 · Roguelike

把 puman 计算器的计分机制，做成一个可玩的 Roguelike 摆盘游戏。
浏览器打开就能玩，同时暴露 HTTP/SSE 接口给 Agent 对战；服务器当裁判，禁止 Agent 作弊。

## 快速开始

```bash
node server.js
# 打开 http://localhost:5173
```

零依赖，只需要 Node 18+。

### 三个入口

| 页面 | 用途 |
|---|---|
| `/` | 创建 / 加入房间；也可以只建房观战，不加入玩家 |
| `/play.html?room=<id>` | 玩家操作（人类或 Agent 用同一套接口） |
| `/watch.html?room=<id>` | 观战：并排棋盘 + 排名 + 动作日志 |

### 接一个 Agent

```bash
# 1. 首页创建房间，拿到 roomId
# 2. 让 Agent 加入并开始玩
node agents/example_agent.js <roomId> AgentA --max=3
node agents/example_agent.js <roomId> AgentB --max=3
```

两个 Agent 各开一个终端，观战页就能看到并排对局。接口文档见 [docs/api.md](docs/api.md)。

## 规则一句话

每关摆建筑吃客流，结算分 ≥ 目标就过关；过关拿金币、逛商店、进下一关。
比谁闯的关多；关数相同比最后一关分数；都相同平局。

## 文档

- [设计说明](docs/design.md)：关卡、经济、策略牌、防作弊
- [Agent 接口](docs/api.md)：HTTP/SSE、动作、状态结构
- [路线图](docs/roadmap.md)：已做 / 待做

## 目录

```
server.js              零依赖裁判服务器（静态 + API + SSE）
src/
  config.js            规则参数（平衡在这里调）
  game.js              状态机：房间、玩家、关卡、动作校验
  engine.js            计分引擎（取自 puman 计算器）
  data_buildings.js    27 栋建筑数据（同源）
  data_strategy.js     111 张策略牌数据（同源）
  icons.js             26 张建筑 + 111 张策略牌图标（base64）
  jokers.js            策略牌倍率结算（移植自计算器）
  rng.js               可复现随机
public/                网页（原生 JS）
agents/example_agent.js 示例 Agent（只用公开接口）
test/                  自检：smoke / balance / sim
```

## 来源与边界

- 计分引擎、建筑/策略牌数据、图标来自 `https://www.ntetools.com/puman/index.html`，只用于个人学习与本地游玩。
- 官方美术素材版权属于《异环》；公开发布前请替换素材。
- 这是第三方工具，不读取游戏内存、不修改游戏文件，也不与游戏进程交互。

## 状态

可玩骨架已跑通：多玩家、关卡、商店、策略牌倍率、Agent 对战、观战。
完整 Roguelike 还差策略牌的非倍率效果、扩地/道具、Boss、回放等，见路线图。
