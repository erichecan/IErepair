# IERepair

![IERepair local repair discovery](assets/readme/ierepair-hero.svg)

> Find a repair service, compare nearby stores, and book a repair appointment.

IERepair is a local repair marketplace for customers looking for device services. The homepage brings search, nearby stores, popular products, and membership information together; the app also includes store and booking flows.

## Customer journey

1. Search for a repair service or browse nearby stores.
2. Review a store’s services and opening information.
3. Start a repair booking and check an existing booking.

## Run locally

Requires Node.js and the project’s configured database environment.

```bash
npm install
npm run dev
```

Open the local URL printed by Next.js. Build the production app with `npm run build`.

## Stack

Next.js, React, Prisma, and PostgreSQL. Cloud object storage and messaging integrations are configured through server-side environment variables.

## 工程方法

我做复杂系统坚持架构先行：先定边界与契约，再用类型检查、单元测试和 CI 持续验证规则；每一步都可检查，最后由人审阅实际结果。
