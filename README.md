# 钢铁前线 · 坦克大战

纯前端 Canvas 坦克游戏。方向键移动，空格键射击；击毁一辆敌方坦克获得 100 分，达到 500 分胜利，生命归零失败。

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run dev
```

容器运行：

```bash
npm run build
docker build -t monkeycode-tank-web .
docker run --rm -p 8080:8080 monkeycode-tank-web
```
