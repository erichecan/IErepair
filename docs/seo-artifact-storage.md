# SEO 审核产物存储

目标桶固定为 Cloudflare R2 的 `ierepair-products`，SEO 产物使用 `seo/` 前缀。上传脚本 `scripts/seo/upload-r2.ts` 通过现有 S3 兼容客户端上传，默认不设置公开读取权限，缓存策略为 `private, no-store`。

## 凭证

脚本只从运行环境读取以下值，不把值写入仓库：

- `CLOUDFLARE_R2_ACCOUNT_ID`
- `CLOUDFLARE_R2_ACCESS_KEY_ID`
- `CLOUDFLARE_R2_SECRET_ACCESS_KEY`
- `CLOUDFLARE_R2_BUCKET_NAME=ierepair-products`

本机放在被 Git 忽略的 `.env.local`，CI 使用仓库环境密钥，Cloud Run 使用 Secret Manager 引用。密钥只授权目标桶所需对象读写，禁止公开列表和无关桶访问。

## 上传与读取

```sh
npm run seo:upload-r2 -- artifacts/seo/r03-first-batch/review.csv artifacts/seo/r03-first-batch/selection.json
```

对象地址为 `s3://ierepair-products/seo/<filename>`。默认私有。审核人员使用有权限的 Cloudflare 控制台或内部下载服务取回。若设 `CLOUDFLARE_R2_SIGNED_READS=true`，上传后生成 15 分钟签名 GET 地址。禁止把签名地址提交进 Git、公开日志或长期审核记录。

## 当前状态

应用代码和权限约定已就绪。当前本机环境没有 R2 account ID、access key、secret key 或 bucket 配置，所以尚未执行上传。凭证接入后运行上述命令，保存 JSON 输出作为上传回执。
