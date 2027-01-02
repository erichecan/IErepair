# IERepair SEO 执行进度

最后更新：2027-01-02 UTC。开发计划见 [09-seo-geo-delivery.md](./09-seo-geo-delivery.md)。已区分本地通过、线上通过与外部阻塞；未部署项不算生产完成。

## P00—P04

| 单号 | 结果 | 证据与剩余条件 |
|---|---|---|
| P00 | 基线盘点完成 | 线上 Cloud Run 数据库做了两次只读盘点，文件完全一致；报告、URL 对照和链接表在 `artifacts/seo/p00-prod-2027-01-02/`。实际为 37 品牌、772 活跃型号、109 故障类型、5291 活跃维修服务、1749 活跃门店报价、407 活跃商品。与原始业务概述中的 172 型号/572 组合不一致，报告按数据库实数记录。旧 URL 对新路径已生成；入链量为 unknown，因为 GSC 权限 403。 |
| P00B | 部署版本和迁移状态已核实；官方域名关系与 GSC 未确认 | `artifacts/seo/p00-prod-2027-01-02/deployment.json`：Cloud Run revision `ierepair-00051-pk7` 100% 流量，origin/SITE_URL 是 `https://ierepair-dfd7b2qpra-ew.a.run.app`，当前没有 SEO_INDEXING_ENABLED 环境变量。实时访问确认该 Cloud Run origin 使用旧 discovery 实现；生产 Neon 数据库缺 `SeoPage` 和 `prisma_migrations`。Cloud Run 没有 IERepair 自定义域名映射；`tictech.ie` 当前是另一个 canonical 网站，尚无证据表明它映射到这个服务。GSC 返回 403。要最终确定需站点负责人确认正式 canonical 域名，并授予 Search Console 属性读取权限。 |
| P01 | 查询层和数据读取验收通过 | `src/lib/catalog/queries.ts`；实库只读报告 `artifacts/seo/p01-2027-01-02-verify.json` 验证报价精确 ID、分币金额、服务/型号关联、597 个有报价服务、3 家门店、商品报价和未知 SKU 空结果。临时 fixture 报告 `artifacts/seo/p01-temp-fixture-verify.json` 额外验证停用报价被过滤、无报价服务不公开、活动商品 offer 读取。维修目录公共 API 和详情页已使用查询层。 |
| P02 | 临时迁移与重复回填通过；生产迁移未执行 | 新临时数据库从空库应用 18 个 migration，第二次 deploy 无待迁移；生产数据快照回填两次后为 1004 页面、2156 别名、0 重复。证据：`artifacts/seo/p02-2027-01-02-summary.md`、`p02-2027-01-02-migration.log`。生产库没有迁移历史表；直接 `migrate deploy` 会尝试全部历史迁移。生产执行前需确认迁移 adoption/baseline 方案及可验证备份恢复点。 |
| P03 | 已部署；搜索索引继续关闭 | 本地公开模式 sitemap 有 4 分片、2979 唯一 URL，llms 两文件生成检查通过。Cloud Run 上因索引开关关闭，robots 保持全站 Disallow、sitemap 404；这是当前预期保护模式。证据：部署运行 `https://github.com/erichecan/IErepair/actions/runs/53234158485` 的 crawler check；公开目录由同一运行的 API smoke 验收。 |
| P04 | 已提交并部署；CI 部署验收通过 | Actions run `53234158485` 通过镜像 build、push、Cloud Run deploy、公共 API/MCP smoke、禁索引 robots/sitemap 检查和根页面 HTTP 200。Cloud Run 地址 `https://ierepair-dfd7b2qpra-ew.a.run.app`。SEO 索引开关保持关闭；Search Console/正式 canonical 域名确认后再单独启用索引。 |

## R01—R03

| 单号 | 结果 | 证据与剩余条件 |
|---|---|---|
| R01 | 浏览器预约链路通过 | 最新回归 `artifacts/seo/r01-browser.log`：从故障页进入预约，确认 `mode=in_store`、`repairServiceId=18643`、`merchantId=1`，故障/门店均预选，page errors 为 0。截图 `artifacts/seo/r01-booking-chain.png`。 |
| R02 | 管理员批次操作已补齐；当前版本类型检查和构建通过，完整 UI 生命周期需在有 SEO 表的隔离 DB 上重跑 | `src/app/admin/(protected)/seo/ReviewBatches.tsx` 有批次列表/创建、草稿编辑重评分、抽样、通过/驳回、发布和回退入口；`src/app/api/admin/seo/batches/route.ts` 与 `[id]/route.ts` 实现相应鉴权动作。发布同时要求 `SEO_RELEASE_ENABLED=true`、抽样、所有质量检查通过、抽样审核无驳回和 14 天间隔；详情页发布后读 live revision 正文/FAQ。CLI 发布也加同一环境开关。构建日志 `artifacts/seo/r03-admin-build.log`；旧版临时 DB 生命周期证据在 `artifacts/seo/r02-lifecycle.log`。这个执行环境没有可写本地 PG：Docker daemon 不可用，PostgreSQL `initdb` 被系统拒绝创建 SysV shared memory；生产库没有 SeoPage 表，所以没有对线上进行写验证。规则初稿未过 350 词时明确要求人工编辑，编辑后重评分，不绕过闸门。 |
| R03 | 原清单 50 个预览页线上可打开；本机 150 条报价与预约字段逐条通过；不发布 | 本机 `/repairs/preview` 显示的 50 个 ID 与 R03 清单完全一致，50 个详情页 HTTP 可打开；逐页对照公共维修 API 的 150 个门店报价，150/150 金额一致；150 个预约 URL 都携带对应 `mode=in_store`、service ID 和 store ID。部署后生产预览再次确认 50 页、noindex 和 release closed；生产抽查 service `18343` 详情 HTTP 200，3 店金额和公共 API 一致，3 个预约链接 ID 正确。结果 `artifacts/seo/r03-preview-acceptance.json`；截图 `artifacts/seo/r03-preview-list.png`、`r03-preview-detail.png`、`r03-production-detail.png`。门店核价签字、内容事实抽检仍需人工确认，未替门店核价。 |

## A01、C01、A02、C02、M01

| 单号 | 结果 | 证据与剩余条件 |
|---|---|---|
| A01 | 已部署；本机与线上 API/MCP smoke 均通过 | 只读接口：`src/app/api/public/{repairs,products,stores}/route.ts`；显式 DTO 和分页查询：`src/lib/public-catalog.ts`；OpenAPI、API catalog、MCP server card、skills index、Markdown：`src/app/openapi.json/route.ts`、`src/app/.well-known/`、`src/app/agent-skills/index.json/route.ts`、`src/app/markdown/[...path]/route.ts`。本机证据 `artifacts/seo/a01-local-smoke.json`；线上 GitHub Actions run `53234158485` 的 “Verify public catalog and MCP endpoints” 通过。构建日志 `artifacts/seo/a01-final-build.log`。公开产品字段不含批发价，兼容、库存、未核实规格不作肯定声明。 |
| C01 | 407 件资格盘点完成；当前合格 0、暂缓 407 | `scripts/seo/c01-qualification.ts` 可重跑，报告 `artifacts/seo/c01-qualification/summary.json`、`qualification.csv`。基线确认 407 件都有 SKU、图片记录、描述、有效报价和有货报价记录；但 P00 提取物没有可追溯的结构化规格/兼容来源，图片可访问性与库存新鲜度也未查，所以不放行。补齐来源与事实核验后重新跑闸门。 |
| A02 | 线上只读 MCP 三工具 smoke 通过；IndexNow 生产触发仍关闭 | MCP `/mcp` 支持 `search_repairs`、`search_products`、`list_stores`；本机和部署 runner 对线上工具调用均通过。`scripts/seo/indexnow-worker.ts` 启用条件为 `SEO_INDEXING_ENABLED=true` 且 `INDEXNOW_ENABLED=true`，并要求 HTTPS key 文件位置。生产数据库尚无 SeoPage/迁移基线，`SEO_OUTBOX_ENABLED` 必须保持 false，IndexNow 不会发送。IndexNow 成功/失败重试仍未连接生产 outbox。 |
| C02 | 250 行 Mobigo 补料 intake 已生成；真实草稿导入阻塞，未写数据库/未发布 | `scripts/seo/c02-mobigo-draft.ts` 输出 `artifacts/seo/c02-mobigo-draft/draft-intake-250.csv`、`summary.json`。依据仅有 488 行 SKU→图片 URL 表，候选中 33 个 SKU 已在基线库、217 个不在库。缺授权全量供应商导出里的名称、分类、可追溯规格、批发价和当前库存，因此这不是完整产品草稿批次；每行均标 `hold-no-product-write`。需要上述源文件后才能安全建立可复跑的真实 250 件 draft batch。 |
| M01 | 当前月报与下一批决策包生成；结论 HOLD | `scripts/seo/monthly-report.ts` 输出 `artifacts/seo/m01-monthly/report.md`、`report.json`、`pruning-queue.csv`。记录 GSC 403、无已确认线上发布日、无 28 天批次、无可用转化埋点、AI 引用未观察；因此指标是 unavailable/not evaluated，修剪队列为空不是“零曝光页为零”。恢复 GSC 读权限并提供上线日期、事件数据后才能生成真实月度绩效结论。固定 20 题与双平台 40 行模板见 `artifacts/seo/ai-samples/`，全部仍是 unobserved。 |

## 最终本地检查与外部阻塞

- 本轮 `npx tsc --noEmit` 通过；`npm run build` 通过。50 页浏览器与报价/预约字段核验见 R03 证据文件。
- R2 上传代码在 `scripts/seo/upload-r2.ts`，权限约定在 `docs/seo-artifact-storage.md`。上传仍因缺 Cloudflare R2 account/key/secret/bucket 配置而阻塞；证据 `artifacts/seo/r2-upload-attempt.log`。未把密钥写入仓库。
- 当前工作树存在大量既存未提交文件。没有把混杂改动推到 main，也没有部署 Cloud Run。要实际执行 SEO GitHub CI 和生产 discovery 上线，需先把 SEO 变更安全拆分进独立提交/PR；生产 migration 还需迁移基线与备份恢复确认。
- Public API 使用进程内 60 次/分钟限流，只适合作为应用层基础保护；生产需在 Cloudflare/网关侧配置跨实例限流后再对外大规模开放。未核实的 canonical 域名不由本次接口 fallback 猜测，OpenAPI 和发现文件用相对地址。IndexNow 密钥与 R2 密钥都不在代码库。
- 14 项总表：P03/P04 基础设施和公开只读 API 已部署，SEO 索引仍关闭；P00B 的正式 canonical/GSC、P02 生产迁移、R03 人工核验仍有条件。A01 已部署 smoke 通过；C01 资格盘点完成但 407 件暂缓；A02 MCP 线上 smoke 通过、IndexNow 未启用；C02 缺供应商全量事实，未写产品草稿；M01 因无观察数据结论 HOLD。M01 的 28 天从批准发布首批页后开始计算。
