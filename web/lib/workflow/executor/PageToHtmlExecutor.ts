import { ExecutionEnviornment } from "@/lib/types";
import { PageToHtmlTask } from "../task/PageToHtml";

export async function PageToHtmlExecutor(
  enviornment: ExecutionEnviornment<typeof PageToHtmlTask>,
): Promise<boolean> {
  try {
    const page = enviornment.getPage();
    if (!page) {
      enviornment.log.error("Page instance is not initialized");
      return false;
    }

    await page
      .waitForNetworkIdle({
        idleTime: 250,
        timeout: Number(process.env.SCRAPER_PAGE_TIMEOUT_MS ?? "20000"),
      })
      .catch(() => undefined);

    const html = await page.content();
    enviornment.setOutput("HTML", html);
    return true;
  } catch (error: any) {
    enviornment.log.error(error.message);
    return false;
  }
}
