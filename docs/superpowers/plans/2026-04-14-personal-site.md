# 个人品牌站 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 从零搭建一个 Next.js 个人品牌站，聚合展示 PZ Mod 作品，支持中英双语、Newsletter 订阅、Mod 创意征集，并以 SEO 为核心设计。

**Architecture:** Next.js 15 App Router + next-intl 双语路由（`/zh/`、`/en/`）+ MDX 文件驱动内容（加 Mod = 加文件）+ Resend 处理 Newsletter 和创意征集邮件。所有页面静态生成（`generateStaticParams`），SEO 天然最优。

**Tech Stack:** Next.js 15, next-intl, next-themes, Tailwind CSS v4, shadcn/ui, next-mdx-remote, gray-matter, Resend SDK, Vercel

**Spec:** `docs/superpowers/specs/2026-04-14-personal-site-design.md`

---

## 文件结构总览

```
vair-workshop/                          ← 新建项目根目录（位置自选）
├── src/
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── layout.tsx              ← 根 Layout（Nav + ThemeProvider）
│   │   │   ├── page.tsx                ← 首页（Hero + 精选 Mod + Newsletter）
│   │   │   ├── mods/
│   │   │   │   ├── page.tsx            ← Mod 列表（全部 Mod + 标签筛选）
│   │   │   │   └── [slug]/
│   │   │   │       └── page.tsx        ← Mod 详情（说明 + 截图 + 创意表单）
│   │   │   └── about/
│   │   │       └── page.tsx            ← 关于我
│   │   └── api/
│   │       ├── newsletter/
│   │       │   └── route.ts            ← POST：收邮箱 → Resend Contacts
│   │       └── idea/
│   │           └── route.ts            ← POST：创意内容 → 邮件发给作者
│   ├── components/
│   │   ├── nav.tsx                     ← 顶部导航（含语言/主题切换）
│   │   ├── theme-toggle.tsx            ← 🌙/☀️ 按钮
│   │   ├── locale-switcher.tsx         ← 🌐 切换按钮
│   │   ├── mod-card.tsx                ← Mod 卡片（列表用）
│   │   ├── newsletter-form.tsx         ← 邮件订阅表单
│   │   └── idea-form.tsx               ← 创意征集表单
│   ├── lib/
│   │   ├── mods.ts                     ← 读取 Mod 内容（getAllMods / getModBySlug）
│   │   └── resend.ts                   ← Resend 客户端初始化
│   └── i18n/
│       ├── routing.ts                  ← 定义 locales 和 defaultLocale
│       └── request.ts                  ← next-intl 请求配置
├── content/
│   └── mods/
│       └── special-zombies/
│           ├── zh.mdx                  ← 中文内容
│           ├── en.mdx                  ← 英文内容
│           └── meta.json               ← 元数据（标签、Steam 链接、封面图）
├── messages/
│   ├── zh.json                         ← 中文 UI 字符串
│   └── en.json                         ← 英文 UI 字符串
├── public/
│   └── mods/
│       └── special-zombies/
│           └── cover.png               ← Mod 封面图
├── next.config.mjs
├── middleware.ts                        ← next-intl 语言路由中间件
└── .env.local                          ← RESEND_API_KEY, AUTHOR_EMAIL
```

---

## Task 1: 初始化 Next.js 项目

**Files:**
- Create: `next.config.mjs`
- Create: `middleware.ts`
- Create: `.env.local`
- Create: `src/i18n/routing.ts`
- Create: `src/i18n/request.ts`
- Create: `messages/zh.json`
- Create: `messages/en.json`

- [ ] **Step 1: 创建 Next.js 项目**

在你想存放网站的目录下运行（不要放在 PZModDevPre 里）：

```bash
npx create-next-app@latest vair-workshop \
  --typescript \
  --tailwind \
  --app \
  --src-dir \
  --no-eslint \
  --import-alias "@/*"
cd vair-workshop
```

- [ ] **Step 2: 安装所有依赖**

```bash
npm install next-intl next-themes next-mdx-remote gray-matter resend
npx shadcn@latest init
```

shadcn init 时选择：
- Style: Default
- Base color: Slate
- CSS variables: Yes

然后安装常用组件：
```bash
npx shadcn@latest add button input card badge
```

- [ ] **Step 3: 配置 next-intl routing**

创建 `src/i18n/routing.ts`：

```typescript
import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["zh", "en"],
  defaultLocale: "zh",
});
```

- [ ] **Step 4: 配置 next-intl request**

创建 `src/i18n/request.ts`：

```typescript
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;
  if (!locale || !routing.locales.includes(locale as "zh" | "en")) {
    locale = routing.defaultLocale;
  }
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
```

- [ ] **Step 5: 配置 middleware**

创建 `middleware.ts`（项目根目录，不在 src 里）：

```typescript
import createMiddleware from "next-intl/middleware";
import { routing } from "./src/i18n/routing";

export default createMiddleware(routing);

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
```

- [ ] **Step 6: 配置 next.config.mjs**

```javascript
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {};

export default withNextIntl(nextConfig);
```

- [ ] **Step 7: 创建初始翻译文件**

`messages/zh.json`：
```json
{
  "nav": {
    "home": "首页",
    "mods": "模组",
    "about": "关于"
  },
  "home": {
    "hero_title": "Vair 的 Mod 工坊",
    "hero_subtitle": "制作让末日更有趣的 Project Zomboid 模组",
    "view_all_mods": "查看所有模组",
    "steam_page": "Steam 主页",
    "featured_title": "精选模组",
    "view_all": "查看全部"
  },
  "newsletter": {
    "title": "新 Mod 第一时间通知你",
    "subtitle": "订阅邮件，模组发布或更新时自动收到通知",
    "placeholder": "your@email.com",
    "submit": "订阅",
    "disclaimer": "不发垃圾邮件，随时可退订",
    "success": "订阅成功！",
    "error": "订阅失败，请重试"
  },
  "mods": {
    "title": "所有模组",
    "filter_all": "全部",
    "filter_combat": "战斗",
    "filter_survival": "生存",
    "filter_gameplay": "玩法",
    "filter_ui": "UI",
    "view_detail": "查看详情",
    "steam_subscribe": "Steam 订阅"
  },
  "idea": {
    "title": "提交新想法",
    "subtitle": "有好的 Mod 创意？告诉我",
    "placeholder": "描述你的想法...",
    "submit": "提交",
    "success": "想法已提交，感谢！",
    "error": "提交失败，请重试"
  },
  "about": {
    "title": "关于我",
    "bio": "热爱《僵尸毁灭工程》，觉得原版还不够有趣，于是开始自己写 Mod。目前发布了多个模组，涵盖战斗、生存、玩法扩展等方向。",
    "contact": "联系方式",
    "stats_mods": "已发布模组",
    "stats_version": "支持版本",
    "stats_lang": "双语支持"
  }
}
```

`messages/en.json`：
```json
{
  "nav": {
    "home": "Home",
    "mods": "Mods",
    "about": "About"
  },
  "home": {
    "hero_title": "Vair's Mod Workshop",
    "hero_subtitle": "Making Project Zomboid survival more interesting",
    "view_all_mods": "Browse Mods",
    "steam_page": "Steam Page",
    "featured_title": "Featured Mods",
    "view_all": "View All"
  },
  "newsletter": {
    "title": "Get notified about new mods",
    "subtitle": "Subscribe to receive updates when new mods are released",
    "placeholder": "your@email.com",
    "submit": "Subscribe",
    "disclaimer": "No spam. Unsubscribe anytime.",
    "success": "Subscribed successfully!",
    "error": "Failed to subscribe, please try again"
  },
  "mods": {
    "title": "All Mods",
    "filter_all": "All",
    "filter_combat": "Combat",
    "filter_survival": "Survival",
    "filter_gameplay": "Gameplay",
    "filter_ui": "UI",
    "view_detail": "View Details",
    "steam_subscribe": "Subscribe on Steam"
  },
  "idea": {
    "title": "Submit an Idea",
    "subtitle": "Got a mod idea? Let me know",
    "placeholder": "Describe your idea...",
    "submit": "Submit",
    "success": "Idea submitted, thanks!",
    "error": "Failed to submit, please try again"
  },
  "about": {
    "title": "About",
    "bio": "I love Project Zomboid and kept thinking the base game could be more interesting, so I started writing mods. I've released multiple mods covering combat, survival, and gameplay expansion.",
    "contact": "Contact",
    "stats_mods": "Mods Released",
    "stats_version": "Game Version",
    "stats_lang": "Bilingual"
  }
}
```

- [ ] **Step 8: 创建 .env.local**

```bash
# .env.local
RESEND_API_KEY=re_xxxxxxxxxxxx
AUTHOR_EMAIL=your@email.com
RESEND_AUDIENCE_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

（API Key 从 resend.com 控制台获取，Audience ID 在 Resend → Audiences 创建后获取）

- [ ] **Step 9: 重组 app 目录结构**

把 Next.js 默认生成的 `src/app/` 内容清空，重新创建：

```bash
# 删除默认文件
rm -rf src/app/page.tsx src/app/layout.tsx src/app/globals.css src/app/favicon.ico

# 创建目录结构
mkdir -p src/app/[locale]/mods/[slug]
mkdir -p src/app/[locale]/about
mkdir -p src/app/api/newsletter
mkdir -p src/app/api/idea
mkdir -p src/lib
mkdir -p src/components
mkdir -p src/i18n
mkdir -p content/mods/special-zombies
mkdir -p messages
mkdir -p public/mods/special-zombies
```

- [ ] **Step 10: 验证项目可以启动**

```bash
npm run dev
```

Expected: 浏览器打开 `http://localhost:3000`，自动跳转到 `/zh`（或显示 404，因为 `[locale]/page.tsx` 还没有）。控制台无报错即可。

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "chore: init Next.js project with next-intl, shadcn/ui, Resend"
```

---

## Task 2: 内容系统 — Mod 数据层

**Files:**
- Create: `src/lib/mods.ts`
- Create: `content/mods/special-zombies/meta.json`
- Create: `content/mods/special-zombies/zh.mdx`
- Create: `content/mods/special-zombies/en.mdx`

- [ ] **Step 1: 定义 Mod 类型和读取函数**

创建 `src/lib/mods.ts`：

```typescript
import fs from "fs";
import path from "path";
import matter from "gray-matter";

export type ModTag = "combat" | "survival" | "gameplay" | "ui";

export interface ModMeta {
  slug: string;
  name_zh: string;
  name_en: string;
  desc_zh: string;
  desc_en: string;
  tags: ModTag[];
  steam_url: string;
  cover: string;        // /mods/{slug}/cover.png
  featured?: boolean;
  version: string;      // e.g. "B42"
}

export interface ModContent {
  meta: ModMeta;
  content: string;      // MDX string
}

const MODS_DIR = path.join(process.cwd(), "content", "mods");

export function getAllMods(): ModMeta[] {
  const slugs = fs.readdirSync(MODS_DIR).filter((d) =>
    fs.statSync(path.join(MODS_DIR, d)).isDirectory()
  );

  return slugs
    .map((slug) => {
      const metaPath = path.join(MODS_DIR, slug, "meta.json");
      if (!fs.existsSync(metaPath)) return null;
      const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8")) as Omit<ModMeta, "slug">;
      return { ...meta, slug };
    })
    .filter((m): m is ModMeta => m !== null);
}

export function getFeaturedMods(): ModMeta[] {
  return getAllMods().filter((m) => m.featured);
}

export function getModsByTag(tag: ModTag): ModMeta[] {
  return getAllMods().filter((m) => m.tags.includes(tag));
}

export function getModContent(slug: string, locale: "zh" | "en"): ModContent | null {
  const metaPath = path.join(MODS_DIR, slug, "meta.json");
  const mdxPath = path.join(MODS_DIR, slug, `${locale}.mdx`);

  if (!fs.existsSync(metaPath) || !fs.existsSync(mdxPath)) return null;

  const meta = JSON.parse(fs.readFileSync(metaPath, "utf-8")) as Omit<ModMeta, "slug">;
  const { content } = matter(fs.readFileSync(mdxPath, "utf-8"));

  return { meta: { ...meta, slug }, content };
}

export function getAllModSlugs(): string[] {
  return fs
    .readdirSync(MODS_DIR)
    .filter((d) => fs.statSync(path.join(MODS_DIR, d)).isDirectory());
}
```

- [ ] **Step 2: 创建第一个 Mod 的 meta.json**

`content/mods/special-zombies/meta.json`：

```json
{
  "name_zh": "特殊僵尸",
  "name_en": "SpecialZombies",
  "desc_zh": "为游戏添加 6 种具有特殊能力的僵尸变种，让末日生存更具挑战性",
  "desc_en": "Adds 6 special zombie variants with unique abilities to make survival more challenging",
  "tags": ["combat"],
  "steam_url": "https://steamcommunity.com/sharedfiles/filedetails/?id=YOUR_ID",
  "cover": "/mods/special-zombies/cover.png",
  "featured": true,
  "version": "B42"
}
```

- [ ] **Step 3: 创建中文 MDX 内容**

`content/mods/special-zombies/zh.mdx`：

```mdx
## 功能介绍

本模组为《僵尸毁灭工程》添加 6 种具有特殊能力的僵尸变种：

| 类型 | 颜色 | 能力 |
|------|------|------|
| 召唤师 | 🟣 紫色光环 | 召唤周围僵尸群聚集 |
| 扩音器 | 🔵 蓝色光环 | 增强周围僵尸攻击力和移速 |
| 爆炸者 | 🟠 橙红光环 | 死亡时自爆，造成范围伤害 |
| 吞噬者 | 🟢 绿色光环 | 击杀玩家后恢复血量 |
| 尖叫者 | 🔴 红色光环 | 大范围警报，吸引更多僵尸 |
| Boss  | 🟡 金色光环 | 极高生命值，多阶段能力 |

## 安装方式

在 Steam 创意工坊订阅即可，无需手动安装。

## 沙盒选项

模组支持在沙盒设置中调整：
- 各类型僵尸的生成概率
- 技能触发冷却时间
- Boss 僵尸生命值倍数

## 兼容性

- 支持版本：B42.16+
- 支持多人模式：✅
- 与大多数 Mod 兼容

## 更新日志

### v1.3
- 新增 Boss 僵尸
- 支持 B42.16

### v1.2
- 修复多人模式同步问题

### v1.1
- 添加沙盒选项配置
```

- [ ] **Step 4: 创建英文 MDX 内容**

`content/mods/special-zombies/en.mdx`：

```mdx
## Features

This mod adds 6 special zombie variants with unique abilities:

| Type | Color | Ability |
|------|-------|---------|
| Summoner | 🟣 Purple | Calls nearby zombies to converge |
| Amplifier | 🔵 Blue | Boosts attack and speed of nearby zombies |
| Bomber | 🟠 Orange | Explodes on death, dealing area damage |
| Devourer | 🟢 Green | Heals when killing players |
| Screamer | 🔴 Red | Long-range alarm that attracts more zombies |
| Boss | 🟡 Gold | Very high HP, multi-phase abilities |

## Installation

Subscribe on Steam Workshop — no manual installation required.

## Sandbox Options

Configure in sandbox settings:
- Spawn probability for each type
- Ability trigger cooldown
- Boss HP multiplier

## Compatibility

- Supported version: B42.16+
- Multiplayer: ✅
- Compatible with most mods

## Changelog

### v1.3
- Added Boss zombie
- Support for B42.16

### v1.2
- Fixed multiplayer sync issues

### v1.1
- Added sandbox configuration options
```

- [ ] **Step 5: 验证内容读取**

在项目根目录创建临时测试脚本 `test-mods.mjs`：

```javascript
import { getAllMods, getModContent } from "./src/lib/mods.js";
console.log(JSON.stringify(getAllMods(), null, 2));
console.log(getModContent("special-zombies", "zh")?.meta);
```

```bash
node test-mods.mjs
```

Expected output:
```json
[
  {
    "name_zh": "特殊僵尸",
    "name_en": "SpecialZombies",
    "tags": ["combat"],
    "slug": "special-zombies",
    ...
  }
]
```

```bash
rm test-mods.mjs
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add MDX content system and SpecialZombies mod content"
```

---

## Task 3: Resend 邮件服务层

**Files:**
- Create: `src/lib/resend.ts`
- Create: `src/app/api/newsletter/route.ts`
- Create: `src/app/api/idea/route.ts`

- [ ] **Step 1: 初始化 Resend 客户端**

创建 `src/lib/resend.ts`：

```typescript
import { Resend } from "resend";

if (!process.env.RESEND_API_KEY) {
  throw new Error("Missing RESEND_API_KEY environment variable");
}

export const resend = new Resend(process.env.RESEND_API_KEY);
```

- [ ] **Step 2: 创建 Newsletter 订阅 API**

创建 `src/app/api/newsletter/route.ts`：

```typescript
import { NextRequest, NextResponse } from "next/server";
import { resend } from "@/lib/resend";

export async function POST(req: NextRequest) {
  const { email } = await req.json();

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }

  const audienceId = process.env.RESEND_AUDIENCE_ID;
  if (!audienceId) {
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  }

  const { error } = await resend.contacts.create({
    email,
    audienceId,
    unsubscribed: false,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
```

- [ ] **Step 3: 创建创意征集 API**

创建 `src/app/api/idea/route.ts`：

```typescript
import { NextRequest, NextResponse } from "next/server";
import { resend } from "@/lib/resend";

export async function POST(req: NextRequest) {
  const { idea, modSlug } = await req.json();

  if (!idea || idea.trim().length < 10) {
    return NextResponse.json({ error: "Idea too short" }, { status: 400 });
  }

  const authorEmail = process.env.AUTHOR_EMAIL;
  if (!authorEmail) {
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  }

  const { error } = await resend.emails.send({
    from: "noreply@yourdomain.com",   // 替换为你的发信域名（在 Resend 验证）
    to: authorEmail,
    subject: `[Mod 创意] ${modSlug ?? "通用"}`,
    text: `来自网站的 Mod 创意建议：\n\n${idea}\n\n来源 Mod: ${modSlug ?? "无"}`,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
```

- [ ] **Step 4: 测试 API（用 curl）**

先确保 `npm run dev` 在运行，然后：

```bash
# 测试 newsletter 订阅（会实际调用 Resend，确保 .env.local 已配置）
curl -X POST http://localhost:3000/api/newsletter \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}'
```

Expected: `{"success":true}`

```bash
# 测试创意征集
curl -X POST http://localhost:3000/api/idea \
  -H "Content-Type: application/json" \
  -d '{"idea":"希望能添加可以驾驶飞机的模组功能，这样可以快速转移阵地","modSlug":"special-zombies"}'
```

Expected: `{"success":true}` 且你的邮箱收到邮件

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add Resend newsletter and idea submission API routes"
```

---

## Task 4: 公共组件

**Files:**
- Create: `src/components/nav.tsx`
- Create: `src/components/theme-toggle.tsx`
- Create: `src/components/locale-switcher.tsx`
- Create: `src/components/mod-card.tsx`
- Create: `src/components/newsletter-form.tsx`
- Create: `src/components/idea-form.tsx`

- [ ] **Step 1: 创建主题切换按钮**

创建 `src/components/theme-toggle.tsx`：

```tsx
"use client";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      aria-label="Toggle theme"
    >
      <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
    </Button>
  );
}
```

- [ ] **Step 2: 创建语言切换按钮**

创建 `src/components/locale-switcher.tsx`：

```tsx
"use client";
import { useLocale } from "next-intl";
import { useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";

export function LocaleSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const toggle = () => {
    const next = locale === "zh" ? "en" : "zh";
    // pathname is like /zh/mods/xxx → replace locale segment
    const newPath = pathname.replace(`/${locale}`, `/${next}`);
    router.push(newPath);
  };

  return (
    <Button variant="ghost" size="sm" onClick={toggle}>
      {locale === "zh" ? "EN" : "中文"}
    </Button>
  );
}
```

- [ ] **Step 3: 创建顶部导航**

创建 `src/components/nav.tsx`：

```tsx
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { ThemeToggle } from "./theme-toggle";
import { LocaleSwitcher } from "./locale-switcher";

export function Nav() {
  const t = useTranslations("nav");
  const locale = useLocale();

  return (
    <nav className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href={`/${locale}`} className="font-bold text-foreground">
          ⚙ Vair
        </Link>
        <div className="flex items-center gap-4">
          <Link href={`/${locale}/mods`} className="text-sm text-muted-foreground hover:text-foreground">
            {t("mods")}
          </Link>
          <Link href={`/${locale}/about`} className="text-sm text-muted-foreground hover:text-foreground">
            {t("about")}
          </Link>
          <LocaleSwitcher />
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}
```

- [ ] **Step 4: 创建 Mod 卡片组件**

创建 `src/components/mod-card.tsx`：

```tsx
import Link from "next/link";
import Image from "next/image";
import { useLocale } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { ModMeta, ModTag } from "@/lib/mods";

const TAG_LABELS: Record<ModTag, { zh: string; en: string }> = {
  combat: { zh: "战斗", en: "Combat" },
  survival: { zh: "生存", en: "Survival" },
  gameplay: { zh: "玩法", en: "Gameplay" },
  ui: { zh: "UI", en: "UI" },
};

export function ModCard({ mod }: { mod: ModMeta }) {
  const locale = useLocale() as "zh" | "en";

  return (
    <Link
      href={`/${locale}/mods/${mod.slug}`}
      className="group block rounded-lg border bg-card p-4 hover:border-primary transition-colors"
    >
      <div className="relative mb-3 aspect-video w-full overflow-hidden rounded-md bg-muted">
        <Image
          src={mod.cover}
          alt={locale === "zh" ? mod.name_zh : mod.name_en}
          fill
          className="object-cover transition-transform group-hover:scale-105"
        />
      </div>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold leading-tight">
            {locale === "zh" ? mod.name_zh : mod.name_en}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
            {locale === "zh" ? mod.desc_zh : mod.desc_en}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {mod.tags.map((tag) => (
          <Badge key={tag} variant="secondary" className="text-xs">
            {TAG_LABELS[tag][locale]}
          </Badge>
        ))}
        <Badge variant="outline" className="text-xs">{mod.version}</Badge>
      </div>
    </Link>
  );
}
```

- [ ] **Step 5: 创建 Newsletter 表单**

创建 `src/components/newsletter-form.tsx`：

```tsx
"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function NewsletterForm() {
  const t = useTranslations("newsletter");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    const res = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setStatus(res.ok ? "success" : "error");
  };

  if (status === "success") {
    return <p className="text-center text-green-400">{t("success")}</p>;
  }

  return (
    <form onSubmit={submit} className="flex flex-col items-center gap-3">
      <div className="flex gap-2 w-full max-w-sm">
        <Input
          type="email"
          placeholder={t("placeholder")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={status === "loading"}
        />
        <Button type="submit" disabled={status === "loading"}>
          {status === "loading" ? "..." : t("submit")}
        </Button>
      </div>
      {status === "error" && <p className="text-sm text-red-400">{t("error")}</p>}
      <p className="text-xs text-muted-foreground">{t("disclaimer")}</p>
    </form>
  );
}
```

- [ ] **Step 6: 创建创意征集表单**

创建 `src/components/idea-form.tsx`：

```tsx
"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function IdeaForm({ modSlug }: { modSlug: string }) {
  const t = useTranslations("idea");
  const [idea, setIdea] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    const res = await fetch("/api/idea", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idea, modSlug }),
    });
    setStatus(res.ok ? "success" : "error");
  };

  if (status === "success") {
    return <p className="text-sm text-green-400">{t("success")}</p>;
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <Textarea
        placeholder={t("placeholder")}
        value={idea}
        onChange={(e) => setIdea(e.target.value)}
        rows={3}
        disabled={status === "loading"}
      />
      <Button type="submit" size="sm" disabled={status === "loading" || idea.trim().length < 10}>
        {status === "loading" ? "..." : t("submit")}
      </Button>
      {status === "error" && <p className="text-xs text-red-400">{t("error")}</p>}
    </form>
  );
}
```

安装 Textarea 组件：
```bash
npx shadcn@latest add textarea
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add Nav, ThemeToggle, LocaleSwitcher, ModCard, NewsletterForm, IdeaForm components"
```

---

## Task 5: 根 Layout 和主题配置

**Files:**
- Create: `src/app/[locale]/layout.tsx`
- Create: `src/app/globals.css`（修改）

- [ ] **Step 1: 创建根 Layout**

创建 `src/app/[locale]/layout.tsx`：

```tsx
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { ThemeProvider } from "next-themes";
import { Nav } from "@/components/nav";
import { routing } from "@/i18n/routing";
import { notFound } from "next/navigation";
import "@/app/globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });

  return {
    title: {
      default: t("hero_title"),
      template: `%s | ${t("hero_title")}`,
    },
    description: t("hero_subtitle"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as "zh" | "en")) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <NextIntlClientProvider messages={messages}>
            <Nav />
            <main>{children}</main>
            <footer className="border-t py-6 text-center text-sm text-muted-foreground">
              © Vair · Built with Next.js
            </footer>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 2: 配置深色主题颜色**

修改 `src/app/globals.css`，在 `:root` 和 `.dark` 中设置深色为主、红色为强调：

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 0 0% 9%;
    --card: 0 0% 97%;
    --card-foreground: 0 0% 9%;
    --primary: 0 72% 40%;        /* 暗红 */
    --primary-foreground: 0 0% 98%;
    --secondary: 0 0% 94%;
    --secondary-foreground: 0 0% 9%;
    --muted: 0 0% 94%;
    --muted-foreground: 0 0% 45%;
    --border: 0 0% 89%;
    --input: 0 0% 89%;
    --ring: 0 72% 40%;
    --radius: 0.5rem;
  }

  .dark {
    --background: 0 0% 5%;       /* 近黑 */
    --foreground: 0 0% 93%;
    --card: 0 0% 8%;
    --card-foreground: 0 0% 93%;
    --primary: 0 72% 45%;        /* 暗红强调色 */
    --primary-foreground: 0 0% 98%;
    --secondary: 0 0% 12%;
    --secondary-foreground: 0 0% 93%;
    --muted: 0 0% 12%;
    --muted-foreground: 0 0% 55%;
    --border: 0 0% 15%;
    --input: 0 0% 15%;
    --ring: 0 72% 45%;
  }
}

@layer base {
  * { @apply border-border; }
  body { @apply bg-background text-foreground; }
}
```

- [ ] **Step 3: 验证 Layout 渲染**

```bash
npm run dev
```

打开 `http://localhost:3000/zh`，预期：
- 顶部导航可见，有 Mods / About / EN / 🌙 按钮
- 背景为深黑色（暗色主题）
- 点击 🌙 切换到亮色
- 点击 EN 切换到 `/en` 路由

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add root layout with ThemeProvider, NextIntlClientProvider, dark theme"
```

---

## Task 6: Mod 列表页

**Files:**
- Create: `src/app/[locale]/mods/page.tsx`

- [ ] **Step 1: 创建 Mod 列表页**

创建 `src/app/[locale]/mods/page.tsx`：

```tsx
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getAllMods } from "@/lib/mods";
import { ModCard } from "@/components/mod-card";
import type { ModTag } from "@/lib/mods";

const TAGS: ModTag[] = ["combat", "survival", "gameplay", "ui"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "mods" });
  return { title: t("title") };
}

export default async function ModsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tag?: string }>;
}) {
  const { locale } = await params;
  const { tag } = await searchParams;
  const t = await getTranslations({ locale, namespace: "mods" });

  const allMods = getAllMods();
  const filtered = tag && TAGS.includes(tag as ModTag)
    ? allMods.filter((m) => m.tags.includes(tag as ModTag))
    : allMods;

  const TAG_KEYS = ["filter_all", "filter_combat", "filter_survival", "filter_gameplay", "filter_ui"] as const;
  const tagValues = [undefined, "combat", "survival", "gameplay", "ui"];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="mb-8 text-3xl font-bold">{t("title")}</h1>

      {/* 标签筛选 */}
      <div className="mb-8 flex flex-wrap gap-2">
        {TAG_KEYS.map((key, i) => {
          const value = tagValues[i];
          const isActive = (!tag && !value) || tag === value;
          return (
            <a
              key={key}
              href={value ? `?tag=${value}` : "?"}
              className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              {t(key)}
            </a>
          );
        })}
      </div>

      {/* Mod 卡片网格 */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((mod) => (
          <ModCard key={mod.slug} mod={mod} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 验证列表页**

```bash
npm run dev
```

访问 `http://localhost:3000/zh/mods`，预期：
- 显示"所有模组"标题
- 标签筛选按钮可点击
- SpecialZombies 卡片可见（如果封面图不存在，会显示灰色区域，正常）

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add Mod list page with tag filtering"
```

---

## Task 7: Mod 详情页

**Files:**
- Create: `src/app/[locale]/mods/[slug]/page.tsx`

- [ ] **Step 1: 创建 Mod 详情页**

创建 `src/app/[locale]/mods/[slug]/page.tsx`：

```tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { MDXRemote } from "next-mdx-remote/rsc";
import { getAllModSlugs, getModContent } from "@/lib/mods";
import { IdeaForm } from "@/components/idea-form";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { routing } from "@/i18n/routing";

export async function generateStaticParams() {
  const slugs = getAllModSlugs();
  return routing.locales.flatMap((locale) =>
    slugs.map((slug) => ({ locale, slug }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const mod = getModContent(slug, locale as "zh" | "en");
  if (!mod) return {};
  return {
    title: locale === "zh" ? mod.meta.name_zh : mod.meta.name_en,
    description: locale === "zh" ? mod.meta.desc_zh : mod.meta.desc_en,
    openGraph: {
      images: [mod.meta.cover],
    },
  };
}

export default async function ModDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const mod = getModContent(slug, locale as "zh" | "en");
  if (!mod) notFound();

  const t = await getTranslations({ locale, namespace: "mods" });
  const tIdea = await getTranslations({ locale, namespace: "idea" });

  const name = locale === "zh" ? mod.meta.name_zh : mod.meta.name_en;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="flex flex-col gap-8 lg:flex-row">
        {/* 左侧主内容 */}
        <div className="flex-1 min-w-0">
          <a href={`/${locale}/mods`} className="text-sm text-muted-foreground hover:text-foreground">
            ← {t("title")}
          </a>
          <h1 className="mt-3 text-3xl font-bold">{name}</h1>
          <div className="mt-3 flex flex-wrap gap-2">
            {mod.meta.tags.map((tag) => (
              <Badge key={tag} variant="secondary">{tag}</Badge>
            ))}
            <Badge variant="outline">{mod.meta.version}</Badge>
          </div>

          {/* 封面图 */}
          <div className="relative mt-6 aspect-video w-full overflow-hidden rounded-lg bg-muted">
            <Image src={mod.meta.cover} alt={name} fill className="object-cover" />
          </div>

          {/* MDX 内容 */}
          <div className="prose prose-invert mt-8 max-w-none dark:prose-invert">
            <MDXRemote source={mod.content} />
          </div>
        </div>

        {/* 右侧边栏 */}
        <div className="w-full lg:w-64 shrink-0 flex flex-col gap-4">
          <a href={mod.meta.steam_url} target="_blank" rel="noopener noreferrer">
            <Button className="w-full" size="lg">
              {t("steam_subscribe")} →
            </Button>
          </a>

          {/* 创意征集 */}
          <div className="rounded-lg border bg-card p-4">
            <h3 className="font-semibold">{tIdea("title")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{tIdea("subtitle")}</p>
            <div className="mt-3">
              <IdeaForm modSlug={slug} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

安装 prose 支持：
```bash
npm install @tailwindcss/typography
```

在 `tailwind.config.ts` 的 plugins 数组里加：
```typescript
plugins: [require("@tailwindcss/typography")],
```

- [ ] **Step 2: 验证详情页**

```bash
npm run dev
```

访问 `http://localhost:3000/zh/mods/special-zombies`，预期：
- 显示 Mod 标题和标签
- MDX 内容正确渲染（功能介绍表格、更新日志）
- 右侧有 Steam 订阅按钮和创意征集表单

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add Mod detail page with MDX rendering and IdeaForm"
```

---

## Task 8: 首页

**Files:**
- Create: `src/app/[locale]/page.tsx`

- [ ] **Step 1: 创建首页**

创建 `src/app/[locale]/page.tsx`：

```tsx
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getFeaturedMods } from "@/lib/mods";
import { ModCard } from "@/components/mod-card";
import { NewsletterForm } from "@/components/newsletter-form";
import { Button } from "@/components/ui/button";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const tNewsletter = await getTranslations({ locale, namespace: "newsletter" });
  const featured = getFeaturedMods();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-background via-background to-primary/10 py-24">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <p className="mb-4 text-sm font-medium uppercase tracking-widest text-primary">
            Project Zomboid Mod Creator
          </p>
          <h1 className="text-5xl font-bold leading-tight tracking-tight">
            {t("hero_title")}
          </h1>
          <p className="mt-6 text-xl text-muted-foreground max-w-2xl mx-auto">
            {t("hero_subtitle")}
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href={`/${locale}/mods`}>
              <Button size="lg">{t("view_all_mods")}</Button>
            </Link>
            <a
              href="https://steamcommunity.com/id/YOUR_STEAM_ID/myworkshopfiles/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="lg" variant="outline">{t("steam_page")}</Button>
            </a>
          </div>
        </div>
      </section>

      {/* 精选 Mod */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 py-16">
          <div className="mb-8 flex items-center justify-between">
            <h2 className="text-2xl font-bold">{t("featured_title")}</h2>
            <Link href={`/${locale}/mods`} className="text-sm text-primary hover:underline">
              {t("view_all")} →
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((mod) => (
              <ModCard key={mod.slug} mod={mod} />
            ))}
          </div>
        </section>
      )}

      {/* Newsletter */}
      <section className="border-t bg-card py-16">
        <div className="mx-auto max-w-xl px-4 text-center">
          <h2 className="text-2xl font-bold">{tNewsletter("title")}</h2>
          <p className="mt-3 text-muted-foreground">{tNewsletter("subtitle")}</p>
          <div className="mt-8">
            <NewsletterForm />
          </div>
        </div>
      </section>
    </div>
  );
}
```

- [ ] **Step 2: 验证首页**

```bash
npm run dev
```

访问 `http://localhost:3000/zh`，预期：
- Hero 区域展示标题和两个按钮
- 精选 Mod 展示（SpecialZombies）
- Newsletter 订阅框
- 访问 `/en` 切换英文

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add Home page with Hero, featured mods, Newsletter section"
```

---

## Task 9: About 页面

**Files:**
- Create: `src/app/[locale]/about/page.tsx`

- [ ] **Step 1: 创建 About 页面**

创建 `src/app/[locale]/about/page.tsx`：

```tsx
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getAllMods } from "@/lib/mods";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return { title: t("title") };
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  const modCount = getAllMods().length;

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-bold">{t("title")}</h1>

      <div className="mt-8 flex items-start gap-6">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-primary/10 text-4xl">
          🧟
        </div>
        <div>
          <p className="text-lg text-muted-foreground leading-relaxed">{t("bio")}</p>
        </div>
      </div>

      {/* 统计 */}
      <div className="mt-12 grid grid-cols-3 gap-6 rounded-lg border bg-card p-6 text-center">
        <div>
          <div className="text-3xl font-bold text-primary">{modCount}+</div>
          <div className="mt-1 text-sm text-muted-foreground">{t("stats_mods")}</div>
        </div>
        <div>
          <div className="text-3xl font-bold text-primary">B42</div>
          <div className="mt-1 text-sm text-muted-foreground">{t("stats_version")}</div>
        </div>
        <div>
          <div className="text-3xl font-bold text-primary">中/EN</div>
          <div className="mt-1 text-sm text-muted-foreground">{t("stats_lang")}</div>
        </div>
      </div>

      {/* 联系方式 */}
      <div className="mt-12">
        <h2 className="mb-4 text-xl font-semibold">{t("contact")}</h2>
        <div className="flex flex-wrap gap-3">
          <a
            href="https://steamcommunity.com/id/YOUR_STEAM_ID/myworkshopfiles/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border px-4 py-2 text-sm hover:border-primary transition-colors"
          >
            Steam 主页
          </a>
          <a
            href="https://github.com/YOUR_GITHUB"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border px-4 py-2 text-sm hover:border-primary transition-colors"
          >
            GitHub
          </a>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 验证 About 页面**

访问 `http://localhost:3000/zh/about`，预期：
- 显示作者介绍、统计数字（Mod 数量从 `getAllMods()` 动态读取）
- 联系方式链接可点击

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add About page with bio, stats, contact links"
```

---

## Task 10: SEO — Sitemap 和 hreflang

**Files:**
- Create: `src/app/sitemap.ts`

- [ ] **Step 1: 创建动态 Sitemap**

创建 `src/app/sitemap.ts`：

```typescript
import { MetadataRoute } from "next";
import { getAllModSlugs } from "@/lib/mods";
import { routing } from "@/i18n/routing";

const BASE_URL = "https://yourdomain.com"; // 替换为你的域名

export default function sitemap(): MetadataRoute.Sitemap {
  const slugs = getAllModSlugs();
  const locales = routing.locales;

  const staticRoutes = ["", "/mods", "/about"];

  const staticEntries = staticRoutes.flatMap((route) =>
    locales.map((locale) => ({
      url: `${BASE_URL}/${locale}${route}`,
      lastModified: new Date(),
      alternates: {
        languages: Object.fromEntries(
          locales.map((l) => [l, `${BASE_URL}/${l}${route}`])
        ),
      },
    }))
  );

  const modEntries = slugs.flatMap((slug) =>
    locales.map((locale) => ({
      url: `${BASE_URL}/${locale}/mods/${slug}`,
      lastModified: new Date(),
      alternates: {
        languages: Object.fromEntries(
          locales.map((l) => [l, `${BASE_URL}/${l}/mods/${slug}`])
        ),
      },
    }))
  );

  return [...staticEntries, ...modEntries];
}
```

- [ ] **Step 2: 验证 Sitemap**

```bash
npm run dev
```

访问 `http://localhost:3000/sitemap.xml`，预期显示包含 `/zh`、`/en`、`/zh/mods`、`/zh/mods/special-zombies` 等 URL 的 XML。

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add dynamic sitemap with hreflang alternates"
```

---

## Task 11: 部署到 Vercel

- [ ] **Step 1: 构建验证**

```bash
npm run build
```

Expected: 所有页面构建成功，无 TypeScript 错误。如有报错先修复。

- [ ] **Step 2: 推送到 GitHub**

```bash
git remote add origin https://github.com/YOUR_GITHUB/vair-workshop.git
git push -u origin main
```

- [ ] **Step 3: 在 Vercel 导入项目**

1. 打开 [vercel.com](https://vercel.com)，点击 Import Project
2. 选择你的 GitHub 仓库
3. Framework Preset 选 **Next.js**
4. 在 Environment Variables 里添加：
   - `RESEND_API_KEY`
   - `AUTHOR_EMAIL`
   - `RESEND_AUDIENCE_ID`
5. 点击 Deploy

- [ ] **Step 4: 验证线上部署**

访问 Vercel 给出的 URL，测试：
- 首页、Mod 列表、详情页正常加载
- 语言切换正常
- Newsletter 订阅表单提交后收到邮件
- 创意征集表单提交后邮箱收到邮件

- [ ] **Step 5: 提交 Sitemap 到 Google Search Console**

1. 登录 [Google Search Console](https://search.google.com/search-console)
2. 添加你的域名属性
3. 在 Sitemap 栏提交 `https://yourdomain.com/sitemap.xml`

---

## Task 12: 添加更多 Mod 内容

新增一个 Mod 的完整流程（以 CultivatorMod 为例）：

- [ ] **Step 1: 创建目录和 meta**

```bash
mkdir -p content/mods/cultivator-mod
mkdir -p public/mods/cultivator-mod
```

`content/mods/cultivator-mod/meta.json`：
```json
{
  "name_zh": "修仙者",
  "name_en": "CultivatorMod",
  "desc_zh": "末日修仙，在僵尸横行的世界中修炼功法，突破境界",
  "desc_en": "Cultivate in the apocalypse, practice martial arts and break through cultivation realms",
  "tags": ["gameplay"],
  "steam_url": "https://steamcommunity.com/sharedfiles/filedetails/?id=YOUR_ID",
  "cover": "/mods/cultivator-mod/cover.png",
  "featured": true,
  "version": "B42"
}
```

- [ ] **Step 2: 添加 MDX 内容**

按照 `content/mods/special-zombies/zh.mdx` 的格式创建 `zh.mdx` 和 `en.mdx`。

- [ ] **Step 3: 放置封面图**

将封面图命名为 `cover.png` 放到 `public/mods/cultivator-mod/` 下。

- [ ] **Step 4: 验证**

访问 `/zh/mods`，新 Mod 卡片自动出现，无需改任何代码。

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "content: add CultivatorMod"
```

---

## 自检清单

### Spec 覆盖检查
- ✅ 个人品牌落脚点 → Task 8 首页 Hero
- ✅ Mod 聚合展示 → Task 6 列表 + Task 7 详情
- ✅ Newsletter → Task 3 API + Task 4 组件 + Task 8 首页 Newsletter 区
- ✅ 创意征集表单 → Task 3 API + Task 4 IdeaForm + Task 7 详情页边栏
- ✅ 中英双语 → Task 1 next-intl + 所有页面 generateStaticParams
- ✅ 深色默认 + 亮色切换 → Task 4 ThemeToggle + Task 5 Layout
- ✅ SEO → Task 10 Sitemap + generateMetadata in each page
- ✅ 可扩展（/blog 预留）→ 目录结构预留，加页面即可
- ✅ 加 Mod = 加文件 → Task 12 流程

### 类型一致性
- `ModMeta.slug` 在 `getAllMods()` 中注入，在 `ModCard` 和详情页中使用 ✅
- `getModContent(slug, locale)` 返回类型在 Task 7 中 `notFound()` 处理 null ✅
- `ModTag` 类型在 `mod-card.tsx` 的 `TAG_LABELS` 中全部覆盖 ✅
