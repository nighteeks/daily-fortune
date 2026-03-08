# 项目目录树（当前工作区）

- 根目录: D:\My Projects\Projects\daily fortune
- 生成时间: 2026-03-05 23:38:22 +08:00

```text
daily fortune/
├─ backend/
│  ├─ config/
│  │  ├─ db.js
│  │  ├─ env.js
│  │  └─ index.js
│  ├─ migrations/
│  │  └─ .gitkeep
│  ├─ seeds/
│  │  └─ .gitkeep
│  ├─ src/
│  │  ├─ controllers/
│  │  │  ├─ ai.controller.js
│  │  │  ├─ auth.controller.js
│  │  │  ├─ calendar.controller.js
│  │  │  ├─ collection.controller.js
│  │  │  ├─ draw.controller.js
│  │  │  ├─ event.controller.js
│  │  │  ├─ fortune.controller.js
│  │  │  ├─ points.controller.js
│  │  │  ├─ share.controller.js
│  │  │  ├─ sign-system.controller.js
│  │  │  └─ user.controller.js
│  │  ├─ db/
│  │  │  ├─ client.js
│  │  │  └─ transaction.js
│  │  ├─ middleware/
│  │  │  ├─ auth.middleware.js
│  │  │  ├─ error.middleware.js
│  │  │  └─ validate.middleware.js
│  │  ├─ models/
│  │  │  ├─ fortune.model.js
│  │  │  ├─ index.js
│  │  │  └─ user.model.js
│  │  ├─ providers/
│  │  │  ├─ llm/
│  │  │  │  ├─ index.js
│  │  │  │  └─ openai.provider.js
│  │  │  ├─ payment/
│  │  │  │  └─ index.js
│  │  │  └─ storage/
│  │  │     ├─ index.js
│  │  │     └─ s3.provider.js
│  │  ├─ repositories/
│  │  │  ├─ ai-explanation-cache.repository.js
│  │  │  ├─ event-log.repository.js
│  │  │  ├─ fortune-log.repository.js
│  │  │  ├─ sign.repository.js
│  │  │  ├─ sign-level.repository.js
│  │  │  ├─ sign-system.repository.js
│  │  │  ├─ user.repository.js
│  │  │  ├─ user-draw.repository.js
│  │  │  └─ user-sign-collection.repository.js
│  │  ├─ routes/
│  │  │  ├─ ai.routes.js
│  │  │  ├─ auth.routes.js
│  │  │  ├─ calendar.routes.js
│  │  │  ├─ collection.routes.js
│  │  │  ├─ draw.routes.js
│  │  │  ├─ event.routes.js
│  │  │  ├─ fortune.routes.js
│  │  │  ├─ index.js
│  │  │  ├─ points.routes.js
│  │  │  ├─ share.routes.js
│  │  │  ├─ sign-system.routes.js
│  │  │  └─ user.routes.js
│  │  ├─ schemas/
│  │  │  ├─ ai.schema.js
│  │  │  ├─ auth.schema.js
│  │  │  └─ draw.schema.js
│  │  ├─ services/
│  │  │  ├─ ai.service.js
│  │  │  ├─ auth.service.js
│  │  │  ├─ calendar.service.js
│  │  │  ├─ collection.service.js
│  │  │  ├─ draw.service.js
│  │  │  ├─ draw-algorithm.service.js
│  │  │  ├─ event.service.js
│  │  │  ├─ fortune.service.js
│  │  │  ├─ points.service.js
│  │  │  ├─ share.service.js
│  │  │  ├─ sign-system.service.js
│  │  │  └─ user.service.js
│  │  ├─ utils/
│  │  │  ├─ case.utils.js
│  │  │  ├─ constants.js
│  │  │  ├─ logger.js
│  │  │  ├─ response.js
│  │  │  ├─ response.mapper.js
│  │  │  └─ time.utils.js
│  │  ├─ app.js
│  │  └─ server.js
│  ├─ .env.example
│  ├─ .gitignore
│  └─ package.json
├─ frontend/
│  ├─ components/
│  │  ├─ calendar/
│  │  ├─ collection/
│  │  ├─ sign/
│  │  ├─ DailyTip.vue
│  │  ├─ DrawButton.vue
│  │  └─ FortuneCard.vue
│  ├─ constants/
│  │  └─ api.js
│  ├─ pages/
│  │  ├─ ai-explain/
│  │  │  └─ index.vue
│  │  ├─ calendar/
│  │  │  └─ index.vue
│  │  ├─ collection/
│  │  │  └─ index.vue
│  │  ├─ draw/
│  │  │  └─ draw.vue
│  │  ├─ index/
│  │  │  └─ index.vue
│  │  ├─ points-recharge/
│  │  │  └─ index.vue
│  │  ├─ profile/
│  │  │  └─ profile.vue
│  │  ├─ result/
│  │  │  └─ result.vue
│  │  └─ sign-detail/
│  │     └─ index.vue
│  ├─ services/
│  │  ├─ providers/
│  │  │  ├─ llm.provider.js
│  │  │  └─ storage.provider.js
│  │  ├─ ai.service.js
│  │  ├─ api.js
│  │  ├─ auth.service.js
│  │  ├─ calendar.service.js
│  │  ├─ collection.service.js
│  │  ├─ draw.service.js
│  │  ├─ fortune.service.js
│  │  ├─ points.service.js
│  │  ├─ share.service.js
│  │  └─ sign-system.service.js
│  ├─ store/
│  │  ├─ modules/
│  │  │  ├─ ai.js
│  │  │  ├─ calendar.js
│  │  │  ├─ collection.js
│  │  │  ├─ draw.js
│  │  │  ├─ fortune.js
│  │  │  ├─ points.js
│  │  │  ├─ sign-system.js
│  │  │  └─ user.js
│  │  ├─ getters.js
│  │  └─ index.js
│  ├─ utils/
│  │  ├─ case.js
│  │  ├─ format.js
│  │  ├─ request.js
│  │  ├─ storage.js
│  │  └─ time.js
│  ├─ App.vue
│  ├─ main.js
│  ├─ manifest.json
│  ├─ package.json
│  └─ pages.json
├─ .gitignore
├─ README.md
└─ 每日上上签 - PRD V1.1.md
```
