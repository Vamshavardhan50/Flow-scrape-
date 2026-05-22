import { ExecutionEnviornment } from "@/lib/types";
import { LaunchBrowserTask } from "../task/LaunchBrowser";
import { browserPool } from "../browserPool";

// Realistic desktop user agents — rotated randomly to reduce fingerprinting
const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
];

function pickUserAgent() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

export async function LaunchBrowserExecutor(
  enviornment: ExecutionEnviornment<typeof LaunchBrowserTask>,
): Promise<boolean> {
  try {
    const websiteUrl = enviornment.getInput("Website Url");

    if (!websiteUrl) {
      enviornment.log.error("input -> Website Url is not defined");
      return false;
    }

    const browser = enviornment.getBrowser() ?? (await browserPool.acquire());

    enviornment.log.info("Browser started successfully");
    enviornment.setBrowser(browser);

    const page = await browser.newPage();

    // Stealth: hide webdriver flag
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, "webdriver", { get: () => undefined });
      Object.defineProperty(navigator, "plugins", {
        get: () => [1, 2, 3, 4, 5],
      });
      Object.defineProperty(navigator, "languages", {
        get: () => ["en-US", "en"],
      });
      // @ts-expect-error intentional override
      window.chrome = { runtime: {} };
    });

    const userAgent = pickUserAgent();
    await page.setUserAgent(userAgent);
    await page.setViewport({ width: 1366, height: 768 });
    page.setDefaultNavigationTimeout(
      Number(process.env.SCRAPER_NAVIGATION_TIMEOUT_MS ?? "30000"),
    );
    page.setDefaultTimeout(
      Number(process.env.SCRAPER_PAGE_TIMEOUT_MS ?? "20000"),
    );

    await page.setRequestInterception(true);
    page.on("request", (request) => {
      const resourceType = request.resourceType();
      if (["font", "media"].includes(resourceType)) {
        request.abort().catch(() => undefined);
      } else {
        request.continue().catch(() => undefined);
      }
    });

    // Set realistic headers
    await page.setExtraHTTPHeaders({
      "Accept-Language": "en-US,en;q=0.9",
      "Accept-Encoding": "gzip, deflate, br",
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    });

    await page.goto(websiteUrl, {
      waitUntil: "domcontentloaded",
      timeout: Number(process.env.SCRAPER_NAVIGATION_TIMEOUT_MS ?? "30000"),
    });

    enviornment.setPage(page);
    enviornment.log.info(`Opened page at: ${websiteUrl}`);
    return true;
  } catch (error: any) {
    enviornment.log.error(error.message);
    return false;
  }
}
