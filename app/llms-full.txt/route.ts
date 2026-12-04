import { llmsFullTxt } from "@/lib/llms";

// rebuilt with the site, so it always matches the pages and the CMS content
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsFullTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" },
  });
}
