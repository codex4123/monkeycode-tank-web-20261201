# 坦克大战 · 第 4 轮迭代 · 敌我对抗闭环

纯前端 Canvas 2D + TypeScript + Vite 实现的《坦克大战》，本轮聚焦“敌我对抗闭环修复”：双向伤害真实结算、HUD 实时刷新、胜负条件闭环与重开复位。

## 玩法

- 方向键 / WASD 移动，空格开火。
- 全部敌人击毁进入下一关（末关胜利）；生命归零或基地被摧毁即失败。
- 关卡 / 敌方剩余 / 得分 / 生命 四项 HUD 实时刷新。

## 命令

```bash
# 安装依赖
npm install

# 本地开发
npm run dev

# 类型检查
npm run typecheck

# 单元测试
npm test

# 生产构建
npm run build
```

## 容器化

```bash
# 构建镜像
docker build -t tank-web:round4 .

# 编排启动
docker compose up -d
```

容器内 nginx 监听 80，`/healthz` 返回 200 供健康检查。

## 目录

```
src/game/      战斗核心（World/GameState/EnemyAI/Collision/config/levels/Rng/EventBus）
src/entities/  实体（Tank/PlayerTank/EnemyTank/Bullet/Base）
src/ui/        Renderer/Hud/Overlay
tests/         单元测试（combat/world/collision/enemyai/balance）
```
