# Release: v0.1-mvp-pass-smoke

## 1) Git 提交建议

- 建议分支名：`codex/release-v0.1-mvp-pass-smoke`
- 建议提交信息：`chore(release): cut v0.1-mvp-pass-smoke rollback baseline`
- 建议提交范围：
  - 前端源码配置（含 H5 入口、manifest、路由别名）
  - 后端种子数据（`backend/seeds/20260309_seed_materials_from_excel.sql`）
  - 发布文档（本文件、`.env.example`、`DEPLOYMENT.md`）
  - 不包含构建产物（如 `frontend/unpackage/`）与私密配置（`.env`）

## 2) 版本号命名

- 当前标签：`v0.1-mvp-pass-smoke`
- 命名规则：`v<major>.<minor>-<stage>-<quality-gate>`
  - `v0.1`：MVP 初始可回滚基线
  - `mvp`：功能范围处于 MVP 阶段
  - `pass-smoke`：至少通过后端接口冒烟验证
- 后续建议：
  - 功能增强：`v0.2-mvp-pass-smoke`
  - 外部稳定发布：`v1.0-ga`

## 3) 当前功能清单

### 后端（Express + PostgreSQL + Redis）

- 认证与用户
  - `POST /api/login`（设备号/开放标识登录）
  - `GET /api/users/profile`
- 抽签主流程
  - `POST /api/draw`（每日首抽）
  - `POST /api/draw/paid`（付费重抽）
  - `POST /api/draw/resign`（历史补签）
- 签文与签系
  - `GET /api/sign/:id`
  - `GET /api/systems`
  - `GET /api/sign-systems`
  - `GET /api/sign-systems/:system_id/signs`
- 数据页能力
  - `GET /api/calendar?month=YYYY-MM`
  - `GET /api/collection?system_id=...`
  - `GET /api/fortune/today`
- 福缘账户
  - `GET /api/points`
  - `POST /api/points/recharge`
  - `POST /api/points/deduct`
  - `GET /api/points/logs`
- AI 与分享
  - `POST /api/ai/explain`
  - `GET /api/share/card`
  - `POST /api/share/sign`
- 上传与埋点
  - `POST /api/upload`
  - `POST /api/upload/sign-card`
  - `POST /api/upload/share-card`
  - `POST /api/event`
- 健康检查
  - `GET /health`

### 前端（uni-app）

- 页面：首页、抽签页、结果页、签文详情、日历、图鉴、AI 解读、福缘中心、个人页
- 新增/调整：
  - `frontend/index.html`：H5 入口页
  - `frontend/pages.json`：首页 `aliasPath` 为 `/`
  - `frontend/manifest.json`：补充 H5 与微信小程序运行配置
  - `frontend/App.vue`：使用 uni-app 生命周期钩子骨架

## 4) 已知问题清单

- 三方能力仍为占位实现：
  - `backend/src/providers/llm/openai.provider.js`
  - `backend/src/providers/payment/index.js`
  - `backend/src/providers/storage/s3.provider.js`
- 充值仍为 MVP 模拟链路：`ENABLE_MOCK_RECHARGE=true` 时可直接调用充值接口。
- 部分前端 service 为占位文件（仅 `export {}`），尚未完全收敛为统一服务层。
- 签文素材图片链接仍使用占位域名（`https://xxx/...`），上线前需替换为真实可访问资源。
- 当前自动化验证以 `backend/scripts/smoke-test.js` 为主，缺少前端自动化测试覆盖。

## 5) 回滚说明

1. 查看标签

```bash
git tag -n
```

2. 基于标签创建回滚分支

```bash
git switch -c rollback/v0.1-mvp-pass-smoke tags/v0.1-mvp-pass-smoke
```

3. 或直接检出标签（分离头指针）

```bash
git checkout tags/v0.1-mvp-pass-smoke
```
