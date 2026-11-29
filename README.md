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
