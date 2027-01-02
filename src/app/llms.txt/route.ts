import { llmsResponse } from "@/lib/seo/discovery";

export const dynamic = "force-dynamic";

export function GET() {
  return llmsResponse(false);
}
