import { ExecutionEnviornment } from "@/lib/types";
import { NavigateUrlTask } from "../task/NavigateUrl";

async function navigateWithRetry(
  url: string,
  go: (target: string) => Promise<unknown>,
) {
  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await go(url);
      return;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
    }
  }

  throw lastError;
}

export async function NavigateUrlExecutor(
  enviornment: ExecutionEnviornment<typeof NavigateUrlTask>,
): Promise<boolean> {
  try {
    const url = enviornment.getInput("Url");
    if (!url) {
      enviornment.log.error("input -> Url is not defined");
      return false;
    }

    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      enviornment.log.error("input -> Url is invalid");
      return false;
    }

    const page = enviornment.getPage();
    if (!page) {
      enviornment.log.error("Page instance is not initialized");
      return false;
    }

    await navigateWithRetry(parsed.toString(), async (targetUrl) => {
      await page.goto(targetUrl, {
        waitUntil: "domcontentloaded",
        timeout: Number(process.env.SCRAPER_NAVIGATION_TIMEOUT_MS ?? "30000"),
      });
    });

    enviornment.log.info(`Visited ${url}`);

    return true;
  } catch (error: any) {
    enviornment.log.error(error.message);
    return false;
  }
}
