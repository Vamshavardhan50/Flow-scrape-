import { ExecutionEnviornment } from "@/lib/types";
import { WaitForElementTask } from "../task/WaitForElement";

export async function WaitForElementExecutor(
  enviornment: ExecutionEnviornment<typeof WaitForElementTask>,
): Promise<boolean> {
  try {
    const selector = enviornment.getInput("Selector");
    if (!selector) {
      enviornment.log.error("input -> selector is not defined");
      return false;
    }
    const visibility = enviornment.getInput("Visiblity");
    if (!visibility) {
      enviornment.log.error("input -> visibility is not defined");
      return false;
    }

    const page = enviornment.getPage();
    if (!page) {
      enviornment.log.error("Page instance is not initialized");
      return false;
    }

    const normalizedVisibility =
      visibility.toLowerCase() === "hidden" ? "hidden" : "visible";

    await page.waitForSelector(selector, {
      visible: normalizedVisibility === "visible",
      hidden: normalizedVisibility === "hidden",
      timeout: Number(process.env.SCRAPER_PAGE_TIMEOUT_MS ?? "20000"),
    });

    enviornment.log.info(`Element ${selector} became: ${normalizedVisibility}`);

    return true;
  } catch (error: any) {
    enviornment.log.error(error.message);
    return false;
  }
}
