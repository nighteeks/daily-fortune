# 每日上上签 - PRD V1.1

# 1 产品概述

## 1.1 产品名称

每日上上签（Daily Fortune）

---

## 1.2 产品简介

每日上上签是一款结合传统灵签文化与 AI 解读能力的移动应用。

用户每天可以抽取一支灵签，并获得对应的签诗与解读，同时可以查看历史签运、收集签卡，并通过 AI 获取更深入的解释。

产品核心目标：

- 提供每日仪式感
- 提供可分享的签卡内容
- 提供轻度付费功能

---

## 1.3 目标平台

```
微信小程序
iOS App
Android App
```

---

## 1.4 技术栈

### 前端

```
uni-app
Vue3
uni-ui
```

### 后端

```
Node.js
Express
PostgreSQL
```

### AI服务

```
OpenAI API
或兼容 LLM API
```

---

## 1.5 编码规范

```
数据库字段使用 snake_case
API JSON 使用 snake_case
代码变量使用 camelCase
时间统一 Unix timestamp
```

---

# 2 系统整体架构

## 2.1 架构图

```
客户端（uni-app）
        │
HTTPS API
        │
Node.js 后端
        │
PostgreSQL
        │
对象存储 OSS / S3
        │
AI 模型 API
```

---

## 2.2 系统组件

### 客户端

负责：

```
页面渲染
用户交互
调用API
埋点
```

### 后端

负责：

```
登录
抽签算法
业务逻辑
AI解读
分享图生成
支付
统计
```

### 数据库

存储：

```
用户
签数据
抽签记录
福缘
AI缓存
埋点
```

### 对象存储

存储：

```
签卡图片
分享图片
静态资源
```

---

# 3 功能模块

```
用户系统
签系统
抽签系统
AI解读系统
图鉴系统
日历系统
福缘系统
```

---

# 4 用户系统

功能：

```
用户登录
用户信息
福缘余额
```

登录方式：

### 小程序

```
微信登录
```

### App

```
设备ID登录
```

---

# 5 签系统

系统支持多个 **签系（Sign System）**。

例如：

```
观音灵签
黄大仙灵签
关帝灵签
吕祖灵签
```

每个签系拥有独立：

```
签数量
吉凶等级体系
签文
```

MVP阶段：

```
仅上线观音灵签（100签）
```

---

## 每支签包含

```
签系 system
签号 sign_number
典故 title
签诗 poem
吉凶等级 level
基础解读 summary
签卡图片 image_url
```

---

# 6 抽签系统

抽签类型：

```
每日抽签
付费再抽
补签
```

规则：

### 每日抽签

```
每天默认一签
```

### 再抽

```
消耗 88 福缘
替换今日签
```

### 补签

```
选择历史日期
消耗 50 福缘
```

---

# 7 AI解读系统

AI生成签运解释。

类型：

```
综合
事业
感情
学业
```

AI结果缓存：

```
避免重复调用
```

Prompt：

```
你是一位东方文化陪伴者。

根据签诗 {poem} 和用户关注点 {type}
生成300字以内解读。

要求：

语气温暖
避免绝对预测
禁止医疗投资政治建议
凶签也给积极建议
```

---

# 8 图鉴系统

展示：

```
已获得签
未获得签
收集进度
```

---

# 9 日历系统

展示历史抽签。

功能：

```
查看历史签
按日期查看
补签
```

---

# 10 福缘系统

虚拟货币：

```
福缘
```

获取：

```
每日登录
分享奖励
充值
```

消耗：

```
再抽
补签
```

---

# 11 数据库设计

---

# 11.1 用户表 user

```
id
openid
device_id
nickname
avatar
fortune_points
created_at
```

---

# 11.2 签系表 sign_system

存储不同签体系。

```
id
name
total_signs
description
created_at
```

示例：

```
1 观音灵签
2 黄大仙灵签
3 关帝灵签
```

---

# 11.3 签等级表 sign_level

不同签系拥有不同等级体系。

```
id
system_id
name
rank
weight
```

示例：

观音灵签：

```
上上
中吉
中平
下下
```

关帝签：

```
大吉/上上
上吉
中吉
中平
中下
下下
```

weight：

```
抽签概率权重
```

---

# 11.4 签表 sign

```
id

system_id
level_id

sign_number
title

poem
summary

image_url

created_at
```

---

# 11.5 抽签记录 user_draw

```
id
user_id
system_id
sign_id

draw_date
draw_type

replaced

created_at
```

draw_type：

```
daily
paid
resign
```

---

# 11.6 图鉴表 user_sign_collection

```
id
user_id
sign_id
obtained_at
```

唯一约束：

```
(user_id, sign_id)
```

---

# 11.7 福缘流水 fortune_log

```
id
user_id
amount
type
description
created_at
```

type：

```
login
share
draw
resign
recharge
```

---

# 11.8 AI解读缓存 ai_explanation_cache

```
id
sign_id
type
content
model
created_at
```

缓存键：

```
sign_id + type
```

---

# 11.9 埋点表 event_log

```
id
user_id
event_name
event_data
platform
created_at
```

---

# 12 API接口

---

Base Path: /api

## 登录

```
POST /login
```

---

## 抽签

```
POST /draw
```

参数：

```
system_id
type
```

示例：

```
{
system_id:1,
type:"daily"
}
```

---

## 再抽

```
POST /draw/paid
```

---

## 补签

```
POST /draw/resign
```

---

## 获取日历

```
GET /calendar
```

---

## 获取图鉴

```
GET /collection
```

---

## AI解读

```
POST /ai/explain
```

参数：

```
sign_id
type
```

---

## 分享图

```
GET /share/card
```

---

# 13 数据埋点

```
app_open
draw_sign
draw_replace
draw_resign
view_calendar
view_collection
view_sign_detail
ai_explain
share_sign
recharge
```

---

# 14 AI开发任务拆分

第一阶段：

```
数据库
登录
签数据API
```

第二阶段：

```
抽签算法
抽签API
再抽
```

第三阶段：

```
图鉴
日历
补签
```

第四阶段：

```
AI解读
缓存
```

第五阶段：

```
福缘
充值
流水
```

第六阶段：

```
分享图
分享系统
```

---

# 15 部署架构

初期：

```
1 ECS
PostgreSQL
OSS
```

生产：

```
负载均衡
多实例API
Redis
CDN
```

---

# 16 成本估算

服务器：

```
$10-20 / 月
```

数据库：

```
$10 / 月
```

AI：

```
$20-50 / 月
```

总计：

```
$50-80 / 月
```

---

# 17 成功指标

```
抽签率 > 70%
再抽率 > 10%
分享率 > 8%
```

---

# 18 抽签算法

目标：

```
随机性
概率控制
收集体验
避免重复
```

---

## 算法流程

```
用户点击抽签
↓
选择签系 system_id
↓
获取该签系等级概率
↓
随机等级
↓
在该等级签池抽签
↓
过滤最近签
↓
优先未收集
↓
返回签
```

---

## 伪代码

```
draw_sign(user_id, system_id):

levels = get_levels(system_id)

level = weighted_random(levels.weight)

candidates = get_signs_by_level(level)

recent = get_recent_draw_signs(user_id,7)

candidates = remove(candidates,recent)

uncollected = filter_uncollected(user_id,candidates)

if uncollected:
    sign=random(uncollected)
else:
    sign=random(candidates)

return sign
```

---

# 19 开发顺序

```
数据库
登录
签API
抽签算法
抽签API
图鉴
日历
AI
分享
福缘
```