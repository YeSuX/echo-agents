# 小荧（echo-agents）

面向 **AI 影像性暴力** 相关困扰的 Web 应用：同伴式对话（DeepSeek）、自助资源包、科普与匿名案例示意。技术栈为 **Next.js**（App Router）+ **React** + **TypeScript** + **Tailwind**。

## 文档约定

- 产品说明、研究报告与实现计划等**统一使用 Markdown**（`.md`），便于版本管理与评审。
- 仓库内主要文档示例：`plan.md`、`research.md`、`docs/safety-test-cases.md`（安全验收）、`docs/legal-manual-review-sop.md`（**法律顾问人工抽检 SOP**）；设计稿类说明可在 `docs/` 下维护。
- **对话中的 AI 回复**在界面上按 **Markdown（GFM）** 渲染（列表、加粗、代码块、表格等）；流式生成过程中仍显示为纯文本，完成后切换为渲染结果，避免半段语法闪烁。
- 普通同伴陪伴默认使用简短纯对话体；法律/SOP与危机固定话术保留原有规则。具体改动见 [提示词与产品反馈对应表](docs/prompt-feedback-mapping.md)。

## 包管理器：Bun

本项目以 **[Bun](https://bun.sh)** 安装依赖并执行脚本（锁文件为 `bun.lock`）。

```bash
bun install
bun run dev
bun run build
bun run lint
bun run test:safety
bun run test:safety:e2e   # 需另开终端 bun run dev
bun run test:legal-golden # 法律问句 golden 回归；live 需 DEEPSEEK_API_KEY
```

### 常用脚本

| 命令 | 说明 |
|------|------|
| `bun run dev` | 本地开发 |
| `bun run build` | 生产构建 |
| `bun run start` | 启动生产服务 |
| `bun run build:cloudflare` | OpenNext → Cloudflare 构建 |
| `bun run preview` / `bun run deploy` | Cloudflare 预览 / 部署（需已配置 Wrangler） |
| `bun run test:safety` | 安全护栏单元回归（见 `docs/safety-test-cases.md`） |
| `bun run test:prompts` | 同伴表达层接入与原有法律/安全提示词保护测试 |
| `bun run test:safety:e2e` | 安全护栏 E2E（需先 `bun run dev`） |
| `bun run test:legal-golden` | 法律 Golden 自动回归（人工抽检 SOP：`docs/legal-manual-review-sop.md`） |

## 环境变量

复制 `.env.example` 为 `.env` 并填写：

- `DEEPSEEK_API_KEY`：DeepSeek API Key（对话接口需要；也可仅在浏览器弹窗中配置）
- `DEEPSEEK_BASE_URL`：可选，默认 `https://api.deepseek.com`
- `DEEPSEEK_MODEL`: optional server-side model override; defaults to `deepseek-flash` (DeepSeek-V4.1-Flash) with thinking enabled. The configured DeepSeek account must have access to the selected model.
- `DEEPSEEK_TIMEOUT_MS`: total generation timeout, default `120000` ms.
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`：Clerk frontend publishable key
- `CLERK_SECRET_KEY`：Clerk server secret
- `CLERK_WEBHOOK_SIGNING_SECRET`：Clerk `user.deleted` webhook verification secret
- `CONVERSATION_ENCRYPTION_KEY_V1`：32-byte Base64 key，用于对话正文 AES-GCM 加密

Companion and guest chats display streamed thinking separately in a collapsible panel. Thinking stays in current-page memory; cloud history stores encrypted final replies using the existing format. Run `bun run test:deepseek` to verify stream framing, output boundaries, interruptions, cancellation, and timeout handling against a synthetic upstream.

Cloudflare D1 使用 `DB` binding。仓库内的 `database_id` 是全零占位符；创建远端数据库并确认数据 location 后，必须替换为真实 ID。创建本地 schema：

```bash
bunx wrangler d1 migrations apply echo-agents-db --local
bun run cf-typegen
```

在 **同伴对话** 与 **嘉宾对话** 页顶栏点击 **齿轮按钮**，可打开 shadcn `Dialog`，将 `DEEPSEEK_API_KEY` / `DEEPSEEK_BASE_URL` 存入 **localStorage**；调用 `/api/chat` 时会随请求体带上，**优先于**服务端环境变量。点击「清除本地配置」后恢复为仅使用 `.env`。

## Production build and deployment

`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` must be available **during the build**.
Set the existing production instance's `pk_live_` key in the CI build environment
or the ignored `.env.production.local`; keep `CLERK_SECRET_KEY` in Worker secrets.
Runtime Worker secrets alone cannot populate the browser bundle. Builds now fail
early when the publishable key is empty, missing, or a development key. If a
Clerk secret is supplied at build time, it must also be a production key.

Start Bun in production mode so it loads `.env.production.local` before
`.env.local`. Otherwise Bun can pass development keys to Next.js through the
process environment, which takes precedence over Next.js environment files.

```bash
NODE_ENV=production bun run build:cloudflare
NODE_ENV=production bunx opennextjs-cloudflare preview
# Stop the preview after checking the local routes, then validate the upload.
bunx wrangler deploy --dry-run
# Deploy the already verified artifact after any required production approval.
NODE_ENV=production bunx opennextjs-cloudflare deploy
```

For Cloudflare Workers Builds, configure the production trigger for `main` with
the existing `clerk.rayincare.org` publishable key and disable
`ALLOW_CLERK_TEST_KEYS`. The production-branch build checks the Clerk domain
and rejects development keys even if the preview override is set. Do not generate a new Clerk instance to repair a missing build
variable. After deployment, verify `/`, `/sign-in`, and `/api/config` return 200,
and `/api/conversations` without a visitor cookie returns an empty list.
Visitor history requires the HttpOnly visitor cookie; account history uses Clerk.

```bash
python3 scripts/check-cloudflare-auth.py https://rayincare.org --clerk-host clerk.rayincare.org
```

Use the OpenNext preview/deploy commands so the prerendered cache is populated
into Workers Static Assets. A bare `wrangler dev` after a fresh build omits that
step. The homepage and authentication entry pages should report a cache hit
(`x-nextjs-cache` or `x-opennext-cache`) for HTML and RSC requests. Authenticated
APIs and conversation history remain dynamic and must never use a shared page
cache. Do not add ISR or on-demand revalidation without replacing the read-only
static-assets cache.

## 主要路由

| 路径 | 说明 |
|------|------|
| `/` | 落地页（知情同意、支持资源） |
| `/about` | 关于我们与联络方式 |
| `/assistance` | 影像性暴力科普、案例与个案援助 |
| `/support` | 同伴对话 |
| `/resources` | 综合支持资源地图，专项服务见首页 `/#support` |
| `/support/end` / `/guests/leave` | 旧链接保留返回和支持资源入口，聊天不再生成投稿草稿 |
| `/guests` / `/guests/[id]` | AI 主题对话体验，尚未接入授权的完整故事 |
| `/learn` / `/stories` | 科普与案例 |
| `/privacy` | 隐私与对话存储说明 |
| `/sign-in` / `/sign-up` | Clerk 登录与注册 |
| `/conversations` | 登录用户的加密对话记录 |

Clerk 登录、注册和应用内账号管理组件统一使用简体中文。匿名聊天不会写入云端；登录用户默认开启加密云端同步，可在聊天页关闭，并可在记录页删除历史。

## 相关链接

- [Next.js 文档](https://nextjs.org/docs)
- [OpenNext Cloudflare](https://opennext.js.org/cloudflare)

### Visitor history and username authentication

Visitor history uses an HttpOnly cookie and encrypted D1 records. `/conversations`
works for both visitors and accounts. Signing in asks before attaching this
browser's visitor history; it never imports history automatically. Visitor
credentials expire 30 days after their last conversation-page bootstrap.

Apply `migrations/0004_visitor_conversation_owners.sql` only as part of a reviewed,
coordinated database/application cutover. It renames the owner table, so the old
application cannot run against the new schema. The existing development database
also has the story-contribution migration pending. The activation plan, backup
and verification results are in `docs/anonymous-persistence-loop-state.md`.

Clerk's username/password configuration patch is prepared in
`docs/username-auth-config.patch.json`. It enables username sign-up/sign-in and
makes email optional while preserving password protection. Apply and read back
this patch separately for each approved Clerk instance; code changes alone do
not enable the provider settings. Without an email, email-based password
recovery is unavailable.

`bun run test:persistence` covers account and visitor storage with disposable
Miniflare databases. `bun run test:anonymous-history` requires an explicit
`ANONYMOUS_HISTORY_E2E=1`, a disposable preview database and a synthetic upstream.
`CONVERSATION_TEST_PERSIST_PATH` overrides only the local platform-proxy storage
path; use the `/v3` child of the Wrangler CLI `--persist-to` directory. Leave this
variable unset for ordinary development.
