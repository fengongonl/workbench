# 工作台 Workbench

基于 **Astro + Cloudflare Workers + D1** 的个人工作台：日志、待办、书签，一个账号，数据存在自己的 D1 数据库里。

## 功能

- **日志**：按天记录，支持标题、心情、全文搜索、按月筛选，首页展示当天日志与连续记录天数。
- **待办**：优先级、截止日期、备注，按「已逾期 / 今天 / 接下来 / 无日期 / 已完成」自动分组，支持搜索、编辑、清空已完成。
- **书签**：多级文件夹、标签、备注、搜索、按标题或时间排序；支持 **导入 / 导出浏览器导出的 HTML 书签文件**（Netscape Bookmark 格式，保留文件夹层级）。
- **登录验证**：首次访问引导创建账号，之后仅该账号可登录；PBKDF2-SHA256 密码哈希、D1 会话表、HttpOnly Cookie、失败锁定、修改密码后强制其他设备下线。
- **数据可带走**：设置页可导出书签 HTML 与全部数据 JSON。
- 浅色 / 深色主题、移动端底部导航、无额外前端框架（纯 Astro + 少量原生 JS）。

## 技术结构

```
src/
├── db/schema.sql            # 表结构（唯一来源，运行时自动建表）
├── lib/
│   ├── auth.ts              # 密码哈希、会话、登录失败锁定
│   ├── db.ts                # D1 helper + 自动建表
│   ├── bookmark-html.ts     # 书签 HTML 解析 / 生成
│   ├── folder-tree.ts       # 目录树与子树统计
│   ├── dates.ts             # 时区、日期格式化、连续记录
│   └── http.ts              # 表单读取、PRG 跳转、站内路径校验
├── middleware.ts            # 会话校验、首次初始化引导、CSRF 同源校验、安全响应头
├── layouts/                 # AppLayout（侧边栏）/ AuthLayout（登录注册）
├── components/              # Icon、JournalForm、TodoRow
├── pages/
│   ├── index.astro          # 概览
│   ├── login.astro / setup.astro / logout.ts
│   ├── journal/             # 列表、新建、详情（含编辑）
│   ├── todos/               # 列表 + [id].ts 处理完成/编辑/删除
│   ├── bookmarks/           # 列表、[id].ts、folders.ts、import.ts、export.ts
│   └── settings/            # 账号、密码、会话、数据导出
└── styles/app.css           # 设计系统（含深色主题）
```

数据库为单文件 D1，绑定名 `DB`（见 `wrangler.json`）。表结构在 `src/db/schema.sql`，应用首次请求时会自动执行（`CREATE TABLE IF NOT EXISTS`，可重复执行），所以新建的空 D1 也能直接跑起来。

## 本地开发

```bash
npm install
npm run dev        # Astro dev（platformProxy 已开启，使用本地 D1）
```

首次打开会跳到 `/setup`，创建账号后即可使用。本地数据在 `.wrangler/state/`。

想跑更接近线上的环境：

```bash
npm run preview    # 构建后 wrangler dev
```

手动初始化 / 重建本地表（可选，正常运行不需要）：

```bash
npm run db:schema:local
```

## 部署到 Cloudflare

```bash
npx wrangler login
npm run build      # 输出 dist/
npm run deploy     # 读取 wrangler.json，部署 Worker + 静态资源
```

部署完成后访问域名，第一次会进入 `/setup` 创建账号。D1 表会在首次请求时自动创建；也可以手动执行：

```bash
npm run db:schema:remote
```

如果要换成自己的 D1：

```bash
npx wrangler d1 create workbench1
# 把返回的 database_id 填到 wrangler.json 的 d1_databases[0].database_id
```

## 实现说明

- **会话**：登录后签发 32 字节随机 token，数据库只存其 SHA-256；Cookie 为 `HttpOnly` + `SameSite=Lax`，HTTPS 下自动加 `Secure`，有效期 30 天。
- **密码**：PBKDF2-SHA256，5 万次迭代（迭代次数写入哈希串，后续可无损提高），随机 16 字节盐。连续 8 次失败锁定 15 分钟。
- **防跨站提交**：中间件对非 GET 请求校验 `Origin`，并拒绝站外来源。
- **书签导入**：解析 `<DL>/<H3>/<A>/<DD>`，保留嵌套目录，同级同名文件夹自动复用；只接受 `http/https/ftp` 地址，跳过 `javascript:` 等危险链接；默认按网址去重；单文件上限 5 MB、单次最多 5000 条。
- **时区**：按 `Asia/Shanghai` 判断「今天」，避免服务器 UTC 导致的日期错位。
- **构建垫片**：`scripts/fs-copy-fallback.cjs` 只在 `fs.copyFile` 遇到 `EPERM/EXDEV` 等受限环境错误时退化为读写复制，正常环境完全走原生实现。

## 已知边界

- 单账号、无注册入口，适合个人自用；多人协作需要自行扩展用户隔离（表结构已带 `user_id`）。
- 日志为纯文本记录（保留换行），不支持 Markdown 渲染。
- D1 不会自动快照，重要数据建议定期用设置页的 JSON 导出备份。
