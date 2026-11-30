# puman-rogue

## 内容

| 路径 | 说明 |
|---|---|
| `index.html` | 用户改造版游戏（单文件，内嵌 137 张建筑/策略牌图标） |
| `original/` | 原版 puman 计算器镜像（UI / 数据参考） |

## 打开

直接双击 `index.html`，或：

```bash
python3 -m http.server 8080
# http://localhost:8080
```

## 说明

- `index.html` 依赖 Google Fonts（Noto Sans SC / Space Grotesk），断网时会退化到系统字体
- 图标以 base64 WebP 内嵌，不依赖 `assets/`
- `original/` 是线上原版，未修改

## 用 LLM 驱动两个 Agent（无浏览器）

\`\`\`bash
node agents/llm_agent_gv2.js --steps=8 --model=group/hy4-flash --reasoning=high
\`\`\`

- 无需浏览器：\`src/gv2_harness.js\` 用 Node \`vm\` + 最小 DOM stub 加载页面，去掉 UI 初始化后直接调 \`window.PumanAgentAPI\`
- 两个 Agent 各自一个 session，同 seed、同规则
- 每次决策把 observation + 预估收益最高的 12 个候选摆法发给模型，模型返回 JSON 动作
- API Key 默认从 \`~/.pi/agent/models.json\` 的 cpamp provider 读取，也可以用 \`MAGPIE_API_KEY\` 覆盖
- 日志写到 \`test/llm_run.json\`

## 局域网观战（LLM 自动对局）

\`\`\`bash
node server_gv2.js
# 浏览器打开 http://<手机IP>:5180/?llm=1
\`\`\`

- 两个 Agent 用 \`group/hy4-flash\`（reasoning: high）自动对局，没有人为步数上限（只有 600 步防死循环）
- 直接用 game-v2 页面自身的导播台/四宫格观战，没有第二套 UI
- 环境变量：\`PORT\`、\`SEED\`、\`PUMAN_MODEL\`、\`PUMAN_REASONING\`、\`MAX_STEPS\`
- 停止：\`kill $(cat /tmp/gv2-watch.pid)\`
