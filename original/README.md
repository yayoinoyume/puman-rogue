# 原始 puman 计算器（镜像）

来源：https://www.ntetools.com/puman/index.html
抓取：2026-11-29
页面：铺满全城 · 摆放计算器（线上版本，图标已拆分到 assets/）

## 文件

| 路径 | 说明 |
|---|---|
| `index.html` | 原始页面（309,774 字节），未修改 |
| `assets/buildings/` | 26 张建筑图标 PNG |
| `assets/jokers/` | 111 张策略牌图标 WebP |
| `assets/logo.webp` | 品牌 logo |

## 打开

直接双击 `index.html`（file:// 可用），或：

```bash
python3 -m http.server 8080
# http://localhost:8080
```

## 说明

- 仅作 UI / 数据 / 计分逻辑的参考，未修改任何代码
- 线上版本把图标从 HTML 里拆成了 `assets/`，所以这不是单文件版
- 桌面版入口；移动版 `mobile.html` 依赖 `assets/buildings-m/`，本次未镜像
