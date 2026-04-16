# 个人品牌站设计文档

**日期**: 2026-04-14  
**作者**: Vair  
**状态**: 已确认，待实现

---

## 一、背景与目标

### 核心痛点
在 Steam 创意工坊发布 Mod 后，存在三个主要问题：
1. **信息分散**：10+ 个 Mod 分散在 Steam 各自页面，没有统一聚合入口
2. **无主动触达渠道**：只能依赖 Steam 订阅通知，无法主动通知粉丝新 Mod 或更新
3. **个人品牌碎片化**：玩家看不到"Vair 这个作者还有哪些作品"，无个人落脚点

### 网站目标
- 建立个人品牌的统一落脚点
- 聚合展示所有 Mod，解决信息分散问题
- 建立 Newsletter 渠道，解决主动触达问题
- 提供结构化创意征集入口，收集高质量反馈
- 预留扩展空间，未来可添加 Blog（SEO 内容）等模块

---

## 二、网站结构

### 导航
```
Home · Mods · About    （右上角：🌙/☀️ 主题切换 · 🌐 语言切换）
```

### 页面架构
```
/ (Home)
  ├── Hero 区域：作者定位 + CTA 按钮
  ├── 精选 Mod 展示（3-4 个代表作）
  └── Newsletter 订阅框

/mods
  └── 所有 Mod 卡片列表（标签筛选）

/mods/[slug]           ← 从列表点进去，不在导航
  ├── 左侧：功能介绍 + 截图 Gallery + 更新日志
  └── 右侧：Steam 订阅按钮 + 创意征集表单 + 作者其他 Mod

/about
  ├── 作者简介
  ├── 联系方式（Steam / GitHub）
  └── 开发统计数据

/blog                  ← 预留，暂不实现，写 SEO 内容时开启
```

---

## 三、核心功能

### 3.1 Mod 聚合展示
- Mod 列表页：卡片网格 + 标签筛选（战斗 / 生存 / 玩法 / UI）
- Mod 详情页：比 Steam 页面更自由的排版，支持截图 Gallery、详细功能说明、版本更新日志
- **添加新 Mod 的方式**：在 `content/mods/` 下新建一个 `.mdx` 文件，自动出现在列表，无需改代码

### 3.2 Newsletter 订阅
- 首页放邮件订阅框，文案：「新 Mod 发布第一时间通知你」
- 使用 Resend 发送邮件，免费额度 3000 封/月
- 订阅者数据存储：Resend Contacts 或轻量级数据库（初期可用 Resend 自带）

### 3.3 创意征集表单
- 位置：每个 Mod 详情页右侧边栏
- 表单字段：创意描述（文本框）+ 提交按钮
- 提交后：通过 Resend 发邮件到作者邮箱，邮件包含创意内容 + 来源 Mod 页面

---

## 四、技术方案

### 技术栈
| 层级 | 技术选型 | 说明 |
|------|---------|------|
| 框架 | Next.js 15 (App Router) | 静态生成 → SEO 最优；渐进式扩展后端 |
| 双语 | next-intl | URL 结构：`/zh/...` 和 `/en/...` |
| 内容 | MDX (next-mdx-remote 或 Fumadocs) | 加新 Mod = 加文件 |
| 样式 | Tailwind CSS + shadcn/ui | ShipAny 同款，可直接参考 |
| 主题 | next-themes | 深色默认，支持切换亮色 |
| 邮件 | Resend + React Email | Newsletter + 创意征集，ShipAny 有示例 |
| 部署 | Vercel（免费个人计划） | 自动 CI/CD，绑自定义域名 |
| SEO | Next.js Metadata API + next-sitemap | 静态生成天然 SEO 友好 |

### 内容目录结构
```
content/
  mods/
    special-zombies/
      zh.mdx        ← 中文内容
      en.mdx        ← 英文内容
      meta.json     ← 标签、封面图、Steam 链接等元数据
    cultivator-mod/
      zh.mdx
      en.mdx
      meta.json
    ...（其他 Mod）
  pages/
    about/
      zh.mdx
      en.mdx
```

### 双语 URL 结构
```
/zh/              → 中文首页
/en/              → 英文首页
/zh/mods          → 中文 Mod 列表
/en/mods          → 英文 Mod 列表
/zh/mods/special-zombies → 中文详情
/en/mods/special-zombies → 英文详情
```
Google 和百度同时收录两个语言版本。

---

## 五、视觉风格

- **默认**：深色主题（黑红/黑紫，契合 PZ 末日氛围）
- **切换**：亮色主题（白底极简，阅读友好）
- **切换按钮**：导航右上角 🌙/☀️
- **配色方向**：深色背景 `#0d0d0d` / `#111827`，强调色暗红 `#8b0000` 或深紫 `#6366f1`（具体实现时确定）

---

## 六、SEO 策略

1. **静态生成**：所有页面在构建时生成 HTML，页面加载极快，Google Core Web Vitals 高分
2. **每页独立 Meta**：每个 Mod 详情页有专属 `title`、`description`、`og:image`
3. **双语 hreflang**：`/zh/` 和 `/en/` 互相声明，Google 同时收录两个版本
4. **关键词方向**：
   - 英文：`Project Zomboid mod`、`PZ {mod名称}`、`Zomboid survival mod`
   - 中文：`僵尸毁灭工程 模组`、`PZ {mod名称}`
5. **XML Sitemap**：`next-sitemap` 自动生成，提交 Google Search Console + 百度站长

---

## 七、里程碑（实现顺序建议）

1. **Phase 1 — 框架搭建**：Next.js 初始化 + next-intl 双语 + Tailwind + next-themes
2. **Phase 2 — 内容系统**：MDX 内容层 + Mod 列表页 + Mod 详情页
3. **Phase 3 — 核心功能**：Newsletter 订阅（Resend） + 创意征集表单
4. **Phase 4 — 首页 & About**：Landing page Hero + About 页面
5. **Phase 5 — SEO**：Metadata API + Sitemap + hreflang
6. **Phase 6 — 部署**：Vercel 部署 + 自定义域名
7. **Phase N — 预留**：`/blog` 路由 + SEO 文章内容

---

## 八、参考资料

- ShipAny Template 2（`/Users/10021594/Work/Project/shipany-2-template`）：参考其 next-intl 配置、Resend 邮件实现、shadcn/ui 组件用法
- 现有 Mod 列表：SpecialZombies、SpecialZombiesMP、CultivatorMod、ElectricFence、GutDisguise、CarryMore、HeKnowsYou、NoBoringWork、QuickWheel、SeeClearer、SprintSmashWindows、VehicleUpgrade 等
