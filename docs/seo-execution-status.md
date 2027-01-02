# IERepair SEO 执行进度

最后更新：2027-01-02 UTC。开发计划见 [09-seo-geo-delivery.md](./09-seo-geo-delivery.md)。已区分本地通过、线上通过与外部阻塞；未部署项不算生产完成。

## P00—P04

| 单号 | 结果 | 证据与剩余条件 |
|---|---|---|
| P00 | 基线盘点完成 | 线上 Cloud Run 数据库做了两次只读盘点，文件完全一致；报告、URL 对照和链接表在 `artifacts/seo/p00-prod-2027-01-02/`。实际为 37 品牌、772 活跃型号、109 故障类型、5291 活跃维修服务、1749 活跃门店报价、407 活跃商品。与原始业务概述中的 172 型号/572 组合不一致，报告按数据库实数记录。旧 URL 对新路径已生成；入链量为 unknown，因为 GSC 权限 403。 |
| P00B | 部署版本和迁移状态已核实；官方域名关系与 GSC 未确认 | `artifacts/seo/p00-prod-2027-01-02/deployment.json`：Cloud Run revision `ierepair-00051-pk7` 100% 流量，origin/SITE_URL 是 `https://ierepair-dfd7b2qpra-ew.a.run.app`，当前没有 SEO_INDEXING_ENABLED 环境变量。实时访问确认该 Cloud Run origin 使用旧 discovery 实现；生产 Neon 数据库缺 `SeoPage` 和 `prisma_migrations`。Cloud Run 没有 IERepair 自定义域名映射；`tictech.ie` 当前是另一个 canonical 网站，尚无证据表明它映射到这个服务。GSC 返回 403。要最终确定需站点负责人确认正式 canonical 域名，并授予 Search Console 属性读取权限。 |
| P01 | 查询层和数据读取验收通过 | `src/lib/catalog/queries.ts`；实库只读报告 `artifacts/seo/p01-2027-01-02-verify.json` 验证报价精确 ID、分币金额、服务/型号关联、597 个有报价服务、3 家门店、商品报价和未知 SKU 空结果。临时 fixture 报告 `artifacts/seo/p01-temp-fixture-verify.json` 额外验证停用报价被过滤、无报价服务不公开、活动商品 offer 读取。维修目录公共 API 和详情页已使用查询层。 |
| P02 | 临时迁移与重复回填通过；生产迁移未执行 | 新临时数据库从空库应用 18 个 migration，第二次 deploy 无待迁移；生产数据快照回填两次后为 1004 页面、2156 别名、0 重复。证据：`artifacts/seo/p02-2027-01-02-summary.md`、`p02-2027-01-02-migration.log`。生产库没有迁移历史表；直接 `migrate deploy` 会尝试全部历史迁移。生产执行前需确认迁移 adoption/baseline 方案及可验证备份恢复点。 |
| P03 | 本地实现验收通过；线上仍是旧版本 | 本地公开模式 sitemap 有 4 分片、2979 唯一 URL，llms 两文件可读；本机 production build 和 `scripts/seo/check.ts` 通过。线上浏览器观察：`/robots.txt`、`/sitemap.xml` 返回旧实现，`/llms.txt` 与 `/llms-full.txt` 均 404。证据：`artifacts/seo/p04-public-check.log`、`p00-prod-2027-01-02/live-discovery.md`。本地变更未部署。 |
| P04 | 本地预览/公开检查通过；GitHub SEO CI 和生产上线未完成 | 公开日志 `{"shards":4,"uniqueUrls":2979,"discoveryFiles":2}`；预览日志 `Preview discovery checks passed`。预览索引开关保持 false；公开检查设 true。开关代码在 `src/lib/seo/origin.ts` 和 `src/app/robots.ts`。远程只注册 Deploy workflow，SEO workflow 尚未推送，故 GitHub SEO CI 无法触发；证据 `artifacts/seo/p04-remote-workflows.log`。最新 main 部署属于旧提交，不含本工作树改动。生产发布前还需确定 canonical 域名并设置 `SEO_INDEXING_ENABLED=true`。 |

## R01—R03

| 单号 | 结果 | 证据与剩余条件 |
|---|---|---|
| R01 | 浏览器预约链路通过 | 最新回归 `artifacts/seo/r01-browser.log`：从故障页进入预约，确认 `mode=in_store`、`repairServiceId=18643`、`merchantId=1`，故障/门店均预选，page errors 为 0。截图 `artifacts/seo/r01-booking-chain.png`。 |
| R02 | 临时 DB 生命周期与管理员编辑界面通过 | 编辑页 `src/app/admin/(protected)/seo/ReviewBatches.tsx`，鉴权 API `src/app/api/admin/seo/batches/[id]/route.ts`。`artifacts/seo/r02-lifecycle.log` 记录 batch→draft→score→编辑→重评分→sample→approve→release→revert。207 词初稿被闸门拦截；531/535 词人工 fixture 全规则通过。`artifacts/seo/r02-admin-ui-check.log` 记录测试专用 JWT 登录后从界面加载并保存重评分，最新 revision 6 通过。发布演练和 UI 编辑只在临时 DB，未用真实管理员账号或线上数据；没有生产发布。 |
| R03 | 50 条候选表已刷新；不发布 | `artifacts/seo/r03-first-batch/review.csv`、`selection.json`、`manual-checklist.md`、`run.log`。当前源数据筛得 574 条三店有价候选，选取 50 条；发布保持关闭。等待 Sundrive/Cabra/Crumlin 核价签字、内容事实抽检、逐店预约核对和旧 URL 核验。上述事项由人工完成，我未替门店核价。 |

## A01、C01、A02、C02、M01

| 单号 | 结果 | 证据与剩余条件 |
|---|---|---|
| A01 | 本地实现与运行时 smoke 通过；尚未部署 | 只读接口：`src/app/api/public/{repairs,products,stores}/route.ts`；显式 DTO 和分页查询：`src/lib/public-catalog.ts`；OpenAPI、API catalog、MCP server card、skills index、Markdown：`src/app/openapi.json/route.ts`、`src/app/.well-known/`、`src/app/agent-skills/index.json/route.ts`、`src/app/markdown/[...path]/route.ts`。回归脚本 `scripts/seo/public-api-smoke.mjs` 运行结果 `artifacts/seo/a01-local-smoke.json`：3 个 API 各返回真实样本，MCP 三工具成功，维修/商品/门店 Markdown 均验证 canonical 和 noindex。构建日志 `artifacts/seo/a01-final-build.log`。该结果来自本机 Next server 与本机配置数据库；未部署，不能当生产外部验收。公开产品字段不含批发价，兼容、库存、未核实规格不作肯定声明。 |
| C01 | 407 件资格盘点完成；当前合格 0、暂缓 407 | `scripts/seo/c01-qualification.ts` 可重跑，报告 `artifacts/seo/c01-qualification/summary.json`、`qualification.csv`。基线确认 407 件都有 SKU、图片记录、描述、有效报价和有货报价记录；但 P00 提取物没有可追溯的结构化规格/兼容来源，图片可访问性与库存新鲜度也未查，所以不放行。补齐来源与事实核验后重新跑闸门。 |
| A02 | 本地 MCP 三只读工具通过；IndexNow 生产触发仍关闭 | MCP `/mcp` 支持 `search_repairs`、`search_products`、`list_stores`，运行证据见 `a01-local-smoke.json`。`src/lib/seo/outbox.ts` 已接入维修报价、商品编辑/导入/批调价写事务；只对已 live 的 SEO 页面入队。`scripts/seo/indexnow-worker.ts` 启用条件为 `SEO_INDEXING_ENABLED=true` 且 `INDEXNOW_ENABLED=true`，并要求 HTTPS key 文件位置。生产数据库尚无 SeoPage/迁移基线，`SEO_OUTBOX_ENABLED` 必须保持 false，IndexNow 不会发送。尚未做外部 MCP 客户端和成功/失败重试的生产端验证。 |
| C02 | 250 行 Mobigo 补料 intake 已生成；真实草稿导入阻塞，未写数据库/未发布 | `scripts/seo/c02-mobigo-draft.ts` 输出 `artifacts/seo/c02-mobigo-draft/draft-intake-250.csv`、`summary.json`。依据仅有 488 行 SKU→图片 URL 表，候选中 33 个 SKU 已在基线库、217 个不在库。缺授权全量供应商导出里的名称、分类、可追溯规格、批发价和当前库存，因此这不是完整产品草稿批次；每行均标 `hold-no-product-write`。需要上述源文件后才能安全建立可复跑的真实 250 件 draft batch。 |
| M01 | 当前月报与下一批决策包生成；结论 HOLD | `scripts/seo/monthly-report.ts` 输出 `artifacts/seo/m01-monthly/report.md`、`report.json`、`pruning-queue.csv`。记录 GSC 403、无已确认线上发布日、无 28 天批次、无可用转化埋点、AI 引用未观察；因此指标是 unavailable/not evaluated，修剪队列为空不是“零曝光页为零”。恢复 GSC 读权限并提供上线日期、事件数据后才能生成真实月度绩效结论。固定 20 题与双平台 40 行模板见 `artifacts/seo/ai-samples/`，全部仍是 unobserved。 |

## 最终本地检查与外部阻塞

- `npx tsc --noEmit --incremental false` 通过；`npm run build` 通过，输出见 `artifacts/seo/latest-build.log`。
- R2 上传代码在 `scripts/seo/upload-r2.ts`，权限约定在 `docs/seo-artifact-storage.md`。上传仍因缺 Cloudflare R2 account/key/secret/bucket 配置而阻塞；证据 `artifacts/seo/r2-upload-attempt.log`。未把密钥写入仓库。
- 当前工作树存在大量既存未提交文件。没有把混杂改动推到 main，也没有部署 Cloud Run。要实际执行 SEO GitHub CI 和生产 discovery 上线，需先把 SEO 变更安全拆分进独立提交/PR；生产 migration 还需迁移基线与备份恢复确认。
- Public API 使用进程内 60 次/分钟限流，只适合作为应用层基础保护；生产需在 Cloudflare/网关侧配置跨实例限流后再对外大规模开放。未核实的 canonical 域名不由本次接口 fallback 猜测，OpenAPI 和发现文件用相对地址。IndexNow 密钥与 R2 密钥都不在代码库。
- 14 项总表：P00、P01、P03、R01、R02 的本地范围完成；P00B 的域名/GSC、P02 生产迁移、P03/P04 生产部署、P04 远程 CI、R03 人工核验仍有条件。A01、C01、A02、C02、M01 未开始；M01 从正式发布日开始计 28 天。
