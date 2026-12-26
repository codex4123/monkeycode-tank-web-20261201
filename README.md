# 坦克大战 · Tank Battle（第 3 轮迭代：游戏效果改进）

纯前端 Canvas 坦克大战小游戏：三关递进、A* 寻路敌人（chaser/hunter/camper）、事件驱动粒子特效与屏幕震动、Web Audio 合成音效与音乐开关、HUD 四项常显、暂停/继续、响应式布局与触屏虚拟控件。

## 开发

```
npm ci
npm run dev
```

## 质量门槛

```
npm run lint       # tsc --noEmit
npm run typecheck
npm run test       # vitest
npm run build      # tsc + vite build
```

## 容器化

```
docker build -t tank-web:round3 .
docker compose up -d
```

静态资源由 nginx 托管（端口 80，compose 映射 8080），`/healthz` 返回 200。

## 操作

- 键盘：方向键/WASD 移动，空格/J 发射，Enter 开始，P/Esc 暂停，R 重开
- 触屏：左下十字方向键 + 右下开火键（触屏设备自动显示）
- HUD：关卡 / 敌方剩余 / 得分 / 生命，含暂停与音乐、音效开关（设置跨刷新保持）
