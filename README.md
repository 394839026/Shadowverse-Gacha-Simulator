# Shadowverse Gacha Simulator

影之诗 Evolve 模拟抽卡器：纯前端抽卡、图鉴、成就、商店与记录。

完整项目说明见 [项目说明.md](项目说明.md)。

## 运行

直接用浏览器打开 `index.html`，或用任意静态服务器托管当前目录：

```bash
python3 -m http.server 8000
```

然后访问 `http://localhost:8000`。

## 数据

- `data.js` 为生成的卡池数据，共 6351 张卡
- `thumbs/` 为本地 WebP 卡图缩略图
- `cover.webp` 为抽卡页封面
- 卡图远程地址也写在 `data.js` 中，缺少本地缩略图时会自动回退到远程图片

## 说明

本项目仅作个人原型演示。卡牌图片与官网角色视觉版权归原权利方所有。
