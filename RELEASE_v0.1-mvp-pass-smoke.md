# Release: v0.1-mvp-pass-smoke

## 1) Git 提交建议

- 建议分支名: `codex/release-v0.1-mvp-pass-smoke`
- 建议提交信息: `chore(release): cut v0.1-mvp-pass-smoke rollback baseline`
- 建议包含文件:
  - 文档: `RELEASE_v0.1-mvp-pass-smoke.md`, `DEPLOYMENT.md`, `.env.example`
  - 当前前后端源码与配置（排除 `.env`、`node_modules`、运行时上传目录）

## 2) 版本号命名建议

- 当前标签: `v0.1-mvp-pass-smoke`
- 命名结构: `v<major>.<minor>-<stage>-<quality-gate>`
  - `v0.1`: MVP 早期版本，允许快速迭代
  - `mvp`: 功能范围为 MVP
  - `pass-smoke`: 已通过基础接口冒烟检查
- 后续建议:
  - 功能增强: `v0.2-mvp-pass-smoke`
  - 首个对外稳定版: `v1.0-ga`

## 3) 当前功能清单

### 后端 API（Express + PostgreSQL + Redis）

- 用户登录与鉴权:
  - `POST /api/login` 支持 `openid/device_id` 登录
  - 每日首次登录发放福缘奖励（+20）
- 签系与签文:
  - `GET /api/systems`
  - `GET /api/sign/:id`
  - `GET /api/sign-systems`
  - `GET /api/sign-systems/:system_id/signs`
- 抽签能力:
  - `POST /api/draw` 每日抽签
  - `POST /api/draw/paid` 付费重抽（扣 88）
  - `POST /api/draw/resign` 补签（扣 50，仅限历史日期）
- 日历与图鉴:
  - `GET /api/calendar?month=YYYY-MM`
  - `GET /api/collection?system_id=1`
- 福缘账户:
  - `GET /api/points` 余额
  - `POST /api/points/recharge` 充值（MVP 模拟）
  - `POST /api/points/deduct` 扣减
  - `GET /api/points/logs` 流水
- AI 与分享:
  - `POST /api/ai/explain` AI 解读（规则生成 + DB/Redis 缓存）
  - `GET /api/share/card` 生成分享卡片（Canvas）
  - `POST /api/share/sign` 上报分享事件并发放每日分享奖励
- 上传与埋点:
  - `POST /api/upload`, `/api/upload/sign-card`, `/api/upload/share-card`
  - `POST /api/event`
- 健康检查:
  - `GET /health`

### 前端页面（uni-app）

- 首页（今日签、福缘展示、功能入口）
- 抽签页（摇签动效 + 抽签结果）
- 签文结果页
- 签文详情页（AI 解读 + 分享）
- 日历页（按月查看 + 补签）
- 图鉴页（收集进度）
- AI 解读页（多维度切换）
- 福缘中心页（余额、充值、流水）
- 个人页（基础档案）

## 4) 已知问题清单

- 文案编码异常:
  - 若干前端页面存在中文乱码，主要见:
    - `frontend/pages/index/index.vue`
    - `frontend/pages/draw/draw.vue`
    - `frontend/pages/calendar/index.vue`
    - `frontend/pages/collection/index.vue`
    - `frontend/pages/sign-detail/index.vue`
- 数据内容仍含占位:
  - `backend/seeds/20260307_seed_mvp_signs.sql` 中 13-100 签为模板化占位文案
  - `sign.image_url` 默认使用 `example.com` 占位地址
- 充值为 MVP 模拟流程:
  - `ENABLE_MOCK_RECHARGE=true` 时可直接调用充值接口，不含真实支付闭环
- 供应商集成未完成:
  - `backend/src/providers/llm/openai.provider.js` 为空
  - `backend/src/providers/payment/index.js` 为空
  - `backend/src/providers/storage/s3.provider.js` 为空
- 前端服务层未统一:
  - `frontend/services/` 下多个 service 文件为空，页面中存在重复 request/login 逻辑

## 5) 回滚说明

- 查看版本:
  - `git tag -n`
- 基于标签创建回滚分支:
  - `git switch -c rollback/v0.1-mvp-pass-smoke tags/v0.1-mvp-pass-smoke`
- 回到该版本（分离头指针）:
  - `git checkout tags/v0.1-mvp-pass-smoke`
