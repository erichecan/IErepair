import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import { readFile } from "node:fs/promises";
import { basename } from "node:path";

async function main() {
  const paths = process.argv.slice(2);
  const bucket = process.env.CLOUDFLARE_R2_BUCKET_NAME;
  const account = process.env.CLOUDFLARE_R2_ACCOUNT_ID;
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY;
  if (!paths.length) throw new Error("Pass one or more local artifact paths");
  if (bucket !== "ierepair-products") throw new Error("Set CLOUDFLARE_R2_BUCKET_NAME=ierepair-products");
  if (!account || !accessKeyId || !secretAccessKey) throw new Error("R2 credentials must be supplied through deployment secrets or an ignored local environment file");
  const [{ S3Client, PutObjectCommand }, { getSignedUrl }] = await Promise.all([
    import("@aws-sdk/client-s3"), import("@aws-sdk/s3-request-presigner"),
  ]);
  const client = new S3Client({ region: "auto", endpoint: `https://${account}.r2.cloudflarestorage.com`, credentials: { accessKeyId, secretAccessKey } });
  const uploads: Array<{ key: string; bytes: number; access: "private"; signedReadUrl?: string }> = [];
  for (const path of paths) {
    const body = await readFile(path);
    const key = `seo/${basename(path)}`;
    const contentType = path.endsWith(".csv") ? "text/csv; charset=utf-8" : path.endsWith(".json") ? "application/json" : path.endsWith(".md") ? "text/markdown; charset=utf-8" : "application/octet-stream";
    await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType, CacheControl: "private, no-store", Metadata: { source: "ierepair-seo-review" } }));
    uploads.push({ key, bytes: body.byteLength, access: "private" });
  }
  if (process.env.CLOUDFLARE_R2_SIGNED_READS === "true") {
    for (const item of uploads) {
      const url = await getSignedUrl(client, new (await import("@aws-sdk/client-s3")).GetObjectCommand({ Bucket: bucket, Key: item.key }), { expiresIn: 900 });
      item.signedReadUrl = url;
    }
  }
  console.log(JSON.stringify({ bucket, prefix: "seo/", uploads }, null, 2));
  await client.destroy();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "R2 upload failed");
  process.exitCode = 1;
});
