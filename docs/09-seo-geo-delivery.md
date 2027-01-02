# IERepair 搜索、AI 引用与公开目录开发计划

2027-01-01 · 开发基线 v1 · 适用仓库根目录 Next.js App Router + Prisma + Cloud Run

**第一张开发单是 P00。首个可上线版本是三店资料、完整报价查询、首批最多 50 个维修详情及其型号入口。** 先让顾客从搜索结果看清某店报价并进入已选好项目的预约页。商品扩量沿用同一套审核与发布流程。公开 Agent 只查询，并返回网站链接完成操作。

572 个维修组合、37 分类、172 型号、407 件已上线商品、146 张型号图和 Mobigo 6,261 件为业务基线，尚未在生产库逐项复核。保留原报价、库存、R2、导入工具和 Agent API。3000+ 是通过审核的独立商品页目标，导入成功、可购买、可索引、已收录分别计数。下列阈值是项目内部发布规则，不代表搜索引擎的判定标准。

## 1. 排期与交付单

按一名全栈开发估算，另需门店人员核实业务事实和编辑抽检。D 为工作日。观察期按自然日算。每单一个可独立回退的 PR，表中路径为落点，未存在的文件由该单新增。

|单号 / 时间|依赖|实施和交付|合并验收|
|---|---|---|---|
|P00 D1|无|核对 Git 和部署版本。新增 scripts/seo/inventory.ts，导出 §2 基线和旧 URL 清单|只读运行两次，无变更时结果一致。每个差异有实体 ID 和原因|
|P01 D2|P00|在 src/lib/catalog/ 建 repair、product、store 查询和展示模型，接入 src/app/api/public/repair-catalog/route.ts、src/lib/shop.ts。统一品牌和来源域名|§3 价差、缺失、停售用例通过，预约树响应兼容|
|P02 D3|P01|prisma/schema.prisma 和增量迁移，新增 src/lib/seo/registry.ts、路径生成和历史映射。回填只写候选|演练迁移两次，无重复、无旧链接变更|
|P03 D4|P02|src/app/robots.ts、分片 sitemap、llms 文件、src/lib/seo/schema.ts、现有门店页|测试站禁索引，生产模拟抓取无错误链接，五种 Schema 有测试样本|
|P04 D5|P03|.github/workflows/seo.yml、deploy.yml、scripts/seo/check.ts、监控基线、预发审计|§8 全绿，保留上线前快照。第一周只放基础设施，旧详情不批量切换|
|R01 D6–8|P04|维修聚合、型号页、三店互链、预约预选、旧地址兼容，见 §4|用一款设备、两种故障、不同店价跑通从入口到预约的完整路径|
|R02 D9–11|R01|scripts/seo/ 下实现 draft、score、sample、release、revert。复用 admin/(protected)/seo 审核入口|预发做合格、阈值边界和退回三类演练，见 §5|
|R03 D12–15|R02|选首批、核对柜台价、抽检、正式放量、提交 GSC，开 28 天跟踪|每页有入链、价格回读无差异、发布清单可回放。资料不足就缩批|
|A01 D16–18|R03|§7 公开 API、Markdown、OpenAPI、目录与一致性测试|无需密钥可查真实公开供给，字段白名单测试通过|
|C01 D19–22|R02|§6 商品规格、兼容表、模板和 407 件资格报告|不改变原 SKU、定价、库存及购买流程，首批待审清单可导出|
|A02 D23–25|A01|只读 MCP、IndexNow 队列、AI 样本记录|外部客户端三工具调用通过，模拟失败可重试|
|C02 D26–28|C01|Mobigo 首个 250 件草稿批、规格缺口和覆盖率报告|导入复跑无重复，零自动发布，产出达成 3000 页所需补料清单|
|M01 D29–30|R03、A02|§9 首月报告、修剪队列、下一批决策|未满 28 天的批次标记观察中，达到观察期后再签发|

工期覆盖系统开发和试点。以首批 50、以后每批最多 100 估算，572 条即使全合格也要 7 批。商品从 407 件全部合格算起，新增 2593 页至少 26 批。两条线首批各观察 28 天，后续各自间隔至少 14 天，同一天全站新增可索引 URL 最多 100 个，型号、分类、指南和门店新页也占配额。不能用导入批次绕过发布限制。

## 2. P00 开工清单

1. 记录 HEAD、工作树差异、部署 revision、生产域名、数据库迁移状态。当前根目录下 src/app/api/agent/、docs/agent-api.md 与两组近期迁移在工作树中未跟踪，schema 也有修改。先将所需既有改动单独核对归档，干净检出验证构建。不覆盖本地改动，不把嵌套 ierepair/、缓存、图片全集或密钥混入 PR。main 推送会触发部署。
2. 用只读连接在同一快照统计分类、品牌、型号、RepairService 去重组合、MerchantService 分店行数、有效报价、无报价型号、三店缺失矩阵。对照 Agent 目录分页读回。按 Product.id、SKU、类目、店、图、规格、库存统计。分开列出无 SKU、重复名称、异常价格、默认时长、图片不可达及无来源事实。禁止为补齐三店做笛卡尔积。
3. 用当前 src/lib/published-repairs.ts 的真实 slug、商品实际 SKU 或 item-ID、sitemap、已有站点链接与 GSC 历史着陆页做并集。输出 artifacts/seo/<run>/inventory.json、urls.csv、gaps.csv、links.csv。列含 kind、sourceId、oldPath、targetPath、reason、action、inlinks、lastModified。保留 28/90 天曝光点击基线。无权限记录 unavailable，不能填 0。
4. 生产来源取已验证的 SITE_URL，校验 HTTPS、根路径、非预览域名。未核实时仅预发。项目站名采用 IERepair，分店名称按核实后的真实招牌。检查 layout.tsx 当前 Fonfix、商品和预约的 TICTECH、导航、页脚、图标、OG、SiteContent 覆盖值、店名及政策主体。统一消费者端身份，保留真实第三方商品品牌和法定主体。不得从图片来源推断授权关系。

## 3. 共用数据与持久化

### 查询契约

- repairServiceId 是维修页主键，数据库已约束 deviceModelId + repairTypeId 唯一。只取有效服务、型号、品牌、分类、营业店及启用且大于零的 MerchantService.price。basePriceMin/Max 不补门店价。每店只一行。未报价显示“Ask in store”，不生成该店 Offer 或预选按钮。价格相同显示单价，不同显示最低至最高和逐店金额。
- durationMinutes 有默认值 60，只有已核实来源时才展示。保修按项目和店取已核实条款，分店不同就逐店列。未知返回 null，文案写 “Ask in store”。不推断当天完修、原厂件、防水恢复或数据保证。型号图只复用 DeviceModel.imageUrl，缺图留空。
- 商品沿用 active、isActive、可见类目、有效 MerchantProduct 与营业店条件。价格取 MerchantProduct.price，起价仅从 available > 0 的行计算。库存按店，禁止把初始化的 20 解释为实时盘点。标记库存来源和核实时间，未盘点显示待确认，公开数量为 null，不声明 InStock。购物车提交仍以现有服务端复核为准。
- 金额用 Decimal 转 EUR 整数分 priceCents，展示和 Schema 统一渲染两位小数。所有出口共享同一次请求的读模型，按 ID 定点查询、关联批量读取。替换详情页 shopItems().find 和 publishedRepairs().find 全表加载。首版价格动态读，禁用共享价格缓存。updatedAt 为影响输出的最新事实变更时间，priceVerifiedAt 为柜台核对时间，禁止用请求时间代替。
- 价格写入统一走现有 Agent 流程，见 [接口说明](./agent-api.md)。维修 PATCH /api/agent/repairs/prices，商品 PATCH /api/agent/catalog/products/:sku。先 dryRun 再带 reason 提交。盘点旧后台、导入和批调价入口，统一调用同一业务写服务和审计，禁止页面 SEO 字段覆盖金额。每次写后读取预约、详情、JSON-LD、公开 API、Markdown、llms-full 比对受影响行。尚未启用的出口在启用前补测。

### 增量迁移设计

|新增 Prisma 模型|关键字段和约束|
|---|---|
|SeoPage|id、kind、sourceId 字符串，联合唯一。path 全局唯一，state、liveRevisionId、candidateRevisionId、publishedAt、updatedAt。索引 state + kind|
|SeoRevision|pageId + version 唯一，factsHash、templateVersion、promptVersion、blocksJson、faqJson、metricsJson、checksJson、reviewer、reviewedAt、createdAt。已审内容不可变|
|SeoAlias|oldPath 唯一，pageId、legacyMerchantId 可空、enabledAt。禁止与正式 path 冲突，禁止跳转链|
|CatalogFact|entityType、entityId、key、scope 唯一组合，scope 为 global 或 store-ID，valueJson、unit、sourceRef、verifiedAt、verifiedBy、expiresAt。保存规格、时长确认、条款引用和库存可信度，不复制价格|
|ProductCompatibility|productId + deviceModelId 唯一，sourceRef、verifiedAt。无证据不连边|
|SeoBatch / SeoBatchItem|批次含 kind、状态、抽样种子、审批人、发布时间。明细 batchId + pageId 唯一，保存前后版本、原状态、目标路径、检查结果|
|SeoOutbox|eventKey 唯一，path、action、sourceVersion、attempts、nextAttemptAt、sentAt、lastError。与变更同事务写入|

SeoPage 的 repair 类型与实时查询共同实现 repair_pages 需求。动态价格、可做门店和库存不写进文案表。内容事实变化使候选审批失效，纯改价实时重算所有价格占位符，不重写说明。失效事实立即隐藏，重新检查发布条件。扩展 src/lib/site-content.ts 的路径依赖及 src/lib/agent-api.ts 审计，回滚也触发相同事件。

状态为 draft → checked → sampled → live，另有 held、noindex、retired。sampled 表示所在批次已通过抽检。候选与线上版隔离，草稿仅鉴权预览。只有 live 且运行时仍合格的页面进入索引清单。历史页面单列 legacy 保持原访问和索引行为，逐批审查，禁止一次性把 407 页撤出索引。

## 4. URL、页面与内链

|入口|落地决定|
|---|---|
|/repairs|按品牌和型号分组，服务端输出可抓取链接。未发布组合继续通过预约树查价|
|/repairs/{brand}/{model}|型号 hub 展示全部有效报价和可验证兼容商品。未发详情直达预约。内容不足的 hub 允许导航、noindex，不进 sitemap|
|/repairs/{brand}/{model}/{fault}|每组合一页。目录使用 src/app/repairs/[slug]/[model]/[fault]/page.tsx，首段沿用现有 [slug] 名以避免同级动态参数冲突。两段为 hub，一段保留历史解析|
|/products/{category}/{slug}|新商品和通过迁移审核的旧 SKU 使用该路径。原 /accessories/[sku] 仅在目标上线后永久跳转。保留 /collections/[category] 和 /accessories|
|/stores/[id]|沿用原地址。Sundrive、Cabra、Crumlin 各一页，不扩展为每店每故障一个副本|
|/guides/[slug]、/blog/[slug]|常青决策内容归 guides，动态消息归 blog，同一主题只保留一个来源|

统一小写连字符、无尾斜杠，维修路径小于 100 字符。先规范化 + 为 plus，区分 Pro、Max、代际和尺寸，碰撞追加稳定实体 ID，超长先截断再保留后缀。首发锁定路径，改名不漂移。旧维修地址按历史映射指向组合页，保留 #store-ID 锚点。先用临时跳转观察 7 天，确认后改 308。老地址无等价目标继续原页，永久撤销且无替代的返回 404/410。全站内链直接指向最终地址。

**维修详情顺序**

1. 面包屑、H1 型号 + 故障 + EUR 价格、自包含答句。例稿占位形式为 “IERepair quotes {priceRange} for {model} {fault} in Dublin. {storeSummary}. Estimated time: {verifiedTimeOrAsk}. Warranty: {verifiedWarrantyOrAsk}.” 输出时按资料合并未知项。
2. 三店表列店名、报价、时长、保修、更新日期和按钮。按钮指向 /repair/booking?repairServiceId={id}&merchantId={id}。核对 repair-booking-wizard.tsx 的预选与真实提交，店失效时要求重新选择。明确最终报价确认步骤。
3. 至少三个有事实依据的独特块，覆盖型号识别、该故障的判断与维修范围、该型号的备件或服务限制。缺资料进入补料队列。4–6 条 FAQ 从报价、耗时、保修、预约、备份中选取，答案和页面共用事实。
4. 列同型号其他故障、同故障其他型号最多 6 个、兼容配件最多 4 个、门店和返回型号入口。按已发布状态、相关性和稳定 ID 排序，有转化样本后再按真实热度排序。禁止用 fillShopItems 填重复卡。

门店页复用 isStoreListingReady 再检查每天开闭店逻辑、节假日说明、Eircode、电话、地图目标。核实 Google 商家资料后记录核验日期和差异，不代改商家页。只展示获准公开的真实评价。每店链接已确认可做的维修和可取商品。首月四篇指南分别讲维修与换新成本比较、电池服务选择、进水后送检准备、维修前备份与交接。每篇至少链接一个相关型号或项目和一个门店，技术事实由门店审核。

## 5. 从事实到发布

**拟新增命令契约**。在 package.json 注册 npm run seo -- <命令>，开发依赖锁定 TypeScript 运行器。所有读操作写本地报告，变更默认 dry-run。写操作要求受限角色、明确环境、批次、原因、清单哈希及 --apply。以下为开发目标，当前仓库没有这些命令。

|命令|输入和产物|
|---|---|
|inventory --env staging|§2 四个文件和运行清单，附版本及时间|
|draft --kind repair --limit 50|优先有效店价完整、有真实规格、有历史需求的组合，覆盖多品牌、不同故障和三店。先查事实缺口，再调用模型。保存可重跑的候选版本|
|score --batch B|输出每页词数、独特比、最近重复页、事实引用、链接、Schema、拒绝码和待补字段|
|sample --batch B|冻结合格清单，按品牌、故障、价差、门店分层抽样。生成审核 URL 和 review.csv|
|release --batch B|重取实时数据、重跑检查、比对审批哈希、检查批次间隔、锁定配额。事务切换版本和别名并写事件。失败不部分发布|
|verify --batch B|逐页 GET 原始 HTML 和各出口，输出 parity.csv、redirects.csv、crawl.json，失败退出非零|
|revert --batch B|按明细恢复先前版本、路径与索引状态，不覆盖后续批次修改，冲突单列。重建清单并重发事件|
|report --month YYYY-MM|生成 §9 月报和下批可放量数量|

**生成器固定指令**，存放在 prompts/seo/repair-v1.md，商品另建 product-v1.md 共用事实约束。

> Write concise en-IE copy as a Dublin repair shop staff member. Start with a self-contained answer. Use only the supplied facts. Reference prices, times, warranty, stock and specifications through the supplied tokens. Never estimate, infer compatibility or promise availability. Use “Ask in store” for missing service terms. Return structured blocks and genuine customer questions with fact IDs for every claim. No filler, invented comparisons or keyword repetition. If evidence is insufficient, return missingFactKeys.

模型仅接收公开事实，输出结构为 answer、blocks[{heading,body,factIds}]、faq[{question,answer,factIds}]、missingFactKeys。禁止任意 HTML、外链和自由数字。型号、货币、数值、单位、日期和英文数量承诺由白名单 token 渲染。检查事实所属实体、店、单位、有效期和引用位置。防止把 A 店真价写给 B 店。不可验证的非数字断言进入人工复核。失败最多重生成一次，仍失败转 held。以事实摘要、提示词版本、模板版本去重，记录调用费用。

**阈值和失败处理**

- 新维修和商品详情正文至少 350 英文词，目标 500。计入答案、说明、FAQ，去除导航、页脚、重复 CTA、清单、表格和隐藏文本。至少 3 个独特块，每块有不同的可核实差异事实，合计至少 3 个非通用差异字段。不能靠换 SKU、店名或金额过关。入口、门店、政策和 API 按各自完整性验收，不强行扩写。
- 归一化大小写、空白和标点，替换型号、数字、SKU、店名和动态 token 为通用标记。以连续 5 词片段建倒排索引。独特比 = 仅当前页出现的不同片段数 / 当前页全部不同片段数。对同类已发布页和本批候选同时计算，排除自己的旧版，分母为零即失败。低于 35% 拦截。记录语料版本和最近邻。每批回算受影响旧页并列入复审。
- 同类字段按规范化 key=value 集合计算交集 / 并集，忽略 ID、审计字段和占位值。超过 80% 暂停，检查变体合并或补足事实。空集失败。重复检测独立于词数。测试覆盖 349/350、34.99%/35%、80%/超过 80%、三店不同价、无报价、错误单位和未核实的 60 分钟。
- 自动检查覆盖全批。人工至少向上取整 10%，50 页至少 5 页，100 页至少 10 页。另加全部异常项。审核人核对柜台价、型号图、规格、服务限制、预约路径与可读性。任何错价、虚构、错误兼容或跳错店均冻结全批，修复后重新抽样。未签名不发布。若没有足够资料，保留目录查询和预约，报告真实缺口。

## 6. 商品扩量

1. 先对 407 件只读分级。A 有真实唯一 SKU、完整英文名、可见分类、可访问真实商品图、核实规格、有效门店报价和库存证据。B 缺规格或兼容依据。C 缺图、关键身份或报价。A 仍需 §5，B/C 给出逐项补料列表。旧页先保留可购买入口，确认薄页后分批 noindex，未迁移前不跳转。新商品缺资格仅在允许销售的类目中展示，未批准销售保持草稿。
2. specs 按品类配置必填键和单位。例如充电器有接口、功率、协议，线材有两端接口和长度，保护壳有具体兼容型号、材质与款式，手机有型号、容量及成色。其他类目先配置再入选。商品页先给价格和取货选项，再给规格、兼容、门店库存、相关维修、购买按钮和更新时间。通用配件仅按核实接口匹配，禁止杜撰型号。纯颜色差异优先同页变体，保留 SKU 独立选购。
3. 复用 scripts/import-mobigo-selection.py、mobigo-r2-sku-reconciliation.csv、docs/muse-product-import-api.md。以供应商 SKU 字符串保留前导零，先对现网和批内去重。每批 250，末批可少于 200。清单包含源文件摘要、行号和 SKU；只新增草稿，预览 diff，拒绝覆盖现有手调价、图片和库存。新商品批发价 × 4，按分舍入，币种异常转人工。保留初始库存规则并分开记录盘点状态。
4. 分开记录导入、可售和可索引审批。逐项回读成功结果，仅重试失败 SKU。回退仅归档本批新增且无后续业务变更的记录。每批计算合格率、去重后剩余量和预计可达页数。若预计不足 3000，按缺口数排序补供应商规格与图片，禁止拆变体凑数。

## 7. 搜索发现与 Agent 接口

**发现文件**

- src/app/robots.ts 保留缺域名时全禁，新增明确生产开关。生产通配组和 OAI-SearchBot、PerplexityBot、Claude-SearchBot 组共享相同私有路径限制，允许公开页面与公开目录。训练默认关闭，GPTBot、ClaudeBot、Google-Extended 单列禁止，配置可单独修改。覆盖 /api/agent/、后台、账户、订单、支付、预约记录等路径。敏感数据靠鉴权。需要搜索端读到 noindex 的普通页面允许抓取。
- 同一变更移除 src/app/sitemap.ts 的原路由，改 src/app/sitemap.xml/route.ts 输出索引，src/app/sitemaps/[file]/route.ts 输出 repairs.xml、products.xml、stores.xml、pages.xml。仅允许已知文件名。共用 listIndexablePages，排除搜索结果、预约跳转 /repair/book、参数页、无效本地页、别名和草稿。保留合格的原指南、分类、政策与内容页。绝对 URL、XML 转义、按真实变更写 lastmod。首发后向已验证 GSC 属性提交根索引并留回执。
- /llms.txt 由已发布入口和政策、门店、报价、API 文档生成。/llms-full.txt 按稳定 ID 流式输出公开报价、商品、店铺、政策摘要、更新时间、来源链接和缺失状态，不输出草稿。每个公开内容页对应 /markdown/{原路径}.md，首页 /markdown/index.md。仅从注册读模型生成，禁止传入任意 URL 请求。返回 text/markdown、canonical Link 和 X-Robots-Tag: noindex。HTML、Markdown、清单共用事实与价格格式化器。
- schema.ts 输出 JSON-LD 图，门店 LocalBusiness、维修 Service 及分店 Offer、商品 Product 及分店 Offer、可见 FAQPage、BreadcrumbList。用绝对 @id 复用店铺实体，Offer 指向相应店和 EUR 价格。只标记正文可见内容，空值省略，不生成虚假评分。转义嵌入 JSON 的特殊字符。
- IndexNow 使用域名校验文件及 SeoOutbox，监听上线、撤销、改价、库存状态和内容变更。只发本站正式 URL，按路径合并连续事件，失败指数退避、最多 5 次后告警。预发禁外发。队列用独立 Cloud Run Job 消费，避免依赖请求结束后的进程。

**只读 API v1**

|GET 路径|查询与返回|
|---|---|
|/api/public/repairs|model、fault、brand、storeId。规范 slug 或标准名称精确匹配。返回 serviceId、modelId、brand、model、fault、offers[]、bookingUrl|
|/api/public/products|sku、category、storeId。返回 sku、name、category、images、specs、compatibleModels、offers[]|
|/api/public/stores|storeId 或 area。返回 id、name、address、eircode、phone、hours、timezone、mapUrl|

成功体沿用 ok=true，增加 version、items、nextCursor、updatedAt。每项含 updatedAt、url，未发布详情使用真实目录或预约链接。每个 offer 含 storeId、currency=EUR、priceCents、updatedAt。维修另含 durationMinutes、warranty、bookingUrl，商品另含 availability、available、stockVerifiedAt。未知用 null。时间 ISO 8601，门店时区 Europe/Dublin。分页按稳定 ID 游标，默认 20、最大 100。空结果 200 空数组，歧义返回候选不擅选。未知参数或错误游标 400，限流 429 含 Retry-After，依赖不可用 503，禁止回退到伪造数据。

公开 DTO 显式 select，禁止透传 Agent 返回值、成本、内部备注、顾客或订单字段。边缘共享限流初值每 IP 每分钟 60 次，按日志调整。仅支持只读查询，不把写密钥交给客户端。原 /api/public/repair-catalog 继续服务预约。

/openapi.json 描述三端点、枚举、空值、分页和错误样例。/.well-known/api-catalog、/.well-known/mcp/server-card.json、/agent-skills/index.json 与 llms.txt 互链。/mcp 提供无状态 Streamable HTTP，工具 search_repairs、lookup_products、list_stores 直接复用查询服务，校验 Origin 和参数，禁止任意 URL、SQL 和写操作。发现文件仅在对应服务可用后暴露。

**外部验收脚本**用独立 MCP 客户端初始化、列工具、按 inventory 中首个合格型号查故障、取返回店 ID 查营业时间、取已核实 SKU 查库存。逐字段对比网页和 JSON，打开预约链接验证型号与分店。测试不存在 SKU、无货、未知保修、限流及写操作拒绝。输出脱敏调用记录。交易型 MCP 另立项目，需身份、授权、幂等和防滥用。

## 8. CI、上线与回滚

|阶段|必须通过的检查|
|---|---|
|PR|干净安装，临时 PostgreSQL 从基线迁移，注入三店异价、单店停业、缺规格、SKU 前导零、零库存、无默认域名等固定样本。运行 npm run build、改动范围 ESLint、单元测试、路由和浏览器测试。构建不访问生产库|
|预发|启动 standalone 镜像，内部模拟生产索引配置。遍历 sitemap 全量验证 200、唯一自指 canonical、无 noindex、无环、孤儿页为零。从首页按 HTML 链接爬取，不靠 sitemap 证明有入链。JSON-LD 解析、类型必填字段、可见事实逐项对照，错误数为零。抽样用外部 Schema 验证器复查公开页面|
|审计|先核实 open-geo 包来源、版本及 CLI 参数，锁定依赖后跑 open-geo audit，归档原始报告。正式公开站红项清零才放下一批。工具不可用标记未通过，保留自有抓取结果，不伪报成功|
|性能|以 3000 商品和 572 组合的测试数据压测。详情查询次数不随全表行数增长。图片有尺寸和响应式 sizes。移动端实验室对比基线，线上第 75 百分位目标 LCP ≤2.5s、INP ≤200ms、CLS ≤0.1。样本不足单列|
|部署|deploy.yml 依赖检查成功。先备份和验证增量迁移，再部署兼容旧版本的 Cloud Run revision，先小流量验证，再开批次。Dockerfile 当前只复制 standalone、静态文件和 public，迁移与定时任务独立打包，不在 Web 容器启动时执行|
|发布后|即时、1 小时、24 小时跑 verify。核对三店柜台、预约、网页、API，订单和预约烟测仅在隔离环境提交。记录版本、批次、审核人、跳转前后 URL、GSC 回执及异常|

**事故操作顺序**

1. 一项错价、错误分店、泄漏内部字段、批量错误 canonical 或预约预选失效即停发。关闭对应功能开关 SEO_RELEASE_ENABLED、PUBLIC_CATALOG_ENABLED 或 INDEXNOW_ENABLED。错价先隐藏受影响报价与 CTA，禁止继续缓存。
2. 内容故障按 batch 回退版本和临时映射。代码故障切回上一兼容 revision。数据故障走 AgentAuditLog 的 dry-run 和回滚入口，禁止用整库恢复覆盖新订单。已发永久跳转的目标继续提供有效页面，避免反向跳转成环。
3. 重新生成 sitemap、llms 和变更通知，回读受影响全部实体，复核通过才恢复。保留失败报告、修复记录与批准人。

## 9. 月报和下一批决策

- 每日用只读 GSC 数据按 canonical、批次、查询、日期、设备记录曝光、点击、CTR、平均位置。分开报告 sitemap 提交量、实际检查数、已收录数和未知数。首批全检，后续按配额轮询。索引率为已收录 / 有明确检查结果的 URL，另报检查覆盖率。曝光页占比为有曝光 URL / 满观察期的已发 URL。
- 站内记录 detail_view、store_select、booking_start、booking_submitted、add_to_cart、purchase。仅记录实体 ID、店 ID、批次和匿名会话标识，遵循现有同意设置。预约转化按有成功提交的详情访问会话 / 详情访问会话计，提交与到店分开。薄页率为未过内容闸门的受检详情 / 受检详情。
- 首批第 7、14、28 天出快照。满 28 天后，要求检查覆盖率 ≥90%、已检查索引率 ≥70%、至少 20% 页面有曝光、无错价、无孤儿、无未解决红项、新批薄页率为零。通过才发下一批。后续每 14 天用最近满 28 天批次复核，最新批次另查抓取与业务错误。未达标暂停同类扩量，按发现、抓取、重复、意图、转化分组排查。缺数据不自动放行。阈值为初始运营决策，调整需留依据和版本。
- 固定 20 个英文价问。首批选 5 个真实型号故障组合，各用 Dublin、Sundrive、Cabra、Crumlin 四个地点，模板为 “How much does {fault} for {model} cost in {area}, and which shop lists a price?” 锁定 questions-v1.json。每月同一地区、语言和搜索设置分别记录 ChatGPT、Perplexity 共 40 条观察。字段为日期、产品及版本、问题 ID、是否提及、是否直接引用、来源 URL、回答金额、当日真实金额、证据、缺测原因。缺授权时脚本导出人工记录表，未测不算零引用。不同渠道分开算引用次数 / 有效观察数。
- 本地跟踪表记录日期、区域、固定观测点、设备、查询、出现门店、地图前三位置、自然结果和证据。每店跟踪 phone repair、screen replacement、battery replacement 与店区组合。每月发布 4 篇合格指南，有审核能力再增至 8 篇。
- 每月筛选已上线满 90 天且同期零曝光的 URL。先排查数据缺失、抓取和入链，再看订单、预约、外链。保留有用户价值的页面，重复意图合并到等价页，薄弱但仍有购买用途的 noindex，永久失效且无替代的退役。人工批准后执行，28 天后复盘。模板调整保存前后样本、全库影响、审批和回滚版本。

**首轮交付包**放在 artifacts/seo/<run>/，包含基线、缺口表、旧新 URL 对照、抽检签字、自动检查、全渠道价格对照、部署及回退记录和 28 天报告。生产明细存受限位置，不提交密钥、顾客信息或原始订单。没有真实凭证、柜台核验或足够观察时间的项目明确标为待验收。
