import { ExecutionEnviornment } from "@/lib/types";
import { ClickElementTask } from "../task/ClickElement";

export async function ClickElementExecutor(
  enviornment: ExecutionEnviornment<typeof ClickElementTask>,
): Promise<boolean> {
  try {
    const selector = enviornment.getInput("Selector");
    if (!selector) {
      enviornment.log.error("input -> selector is not defined");
      return false;
    }

    const page = enviornment.getPage();
    if (!page) {
      enviornment.log.error("Page instance is not initialized");
      return false;
    }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        await page.waitForSelector(selector, {
          visible: true,
          timeout: Number(process.env.SCRAPER_PAGE_TIMEOUT_MS ?? "20000"),
        });

        await page.click(selector, {
          delay: 10,
        });
        return true;
      } catch (error) {
        if (attempt === 2) {
          throw error;
        }
        await new Promise((resolve) =>
          setTimeout(resolve, 120 * (attempt + 1)),
        );
      }
    }

    return false;
  } catch (error: any) {
    enviornment.log.error(error.message);
    return false;
  }
}
