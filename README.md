# Daily Fortune App

- Frontend: uni-app + Vue3 + uni-ui
- Backend: Node.js + Express + PostgreSQL

## 本地启动（推荐）

### 1) 启动数据库与缓存

可使用 Docker（确保 Docker Desktop 已启动）：

```powershell
docker compose up -d
```

或手动启动：

```powershell
docker run -d --name daily-fortune-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_USER=postgres -e POSTGRES_DB=daily_fortune -p 5432:5432 postgres:16
docker run -d --name daily-fortune-redis -p 6379:6379 redis:7-alpine
```

### 2) 配置后端环境变量

```powershell
Copy-Item backend/.env.example backend/.env
```

生产环境建议设置 `ENABLE_MOCK_RECHARGE=false`，避免未接入支付时被直接调用充值接口。

### 3) 初始化数据库

```powershell
cd backend
npm run migrate
npm run seed:mvp
```

### 4) 启动后端

```powershell
npm run dev
```

后端默认地址：`http://localhost:3000`

### 5) 启动前端

- 推荐使用 HBuilderX 直接运行到 H5 / 微信开发者工具。
- 若使用 npm 脚本，请确保本地已安装 uni CLI。
- 可通过环境变量 `UNI_APP_API_BASE_URL` 指定后端地址（如 `http://127.0.0.1:3000`），前端会自动补全 `/api`。

### 6) 一键接口冒烟测试（后端）

```powershell
cd backend
npm run test:smoke
```

## 数据初始化说明

- `backend/migrations/20260305_init_fortune_schema.sql`：建表
- `backend/seeds/20260307_seed_mvp_signs.sql`：MVP 签系与 100 签占位数据

后续可用你的正式签文素材替换 seed 文件中的占位内容。
