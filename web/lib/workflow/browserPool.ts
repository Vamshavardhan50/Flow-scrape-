import puppeteer, { Browser } from "puppeteer";

const POOL_MAX = Number(process.env.SCRAPER_BROWSER_POOL_MAX ?? "2");

type BrowserHolder = {
  browser: Browser;
  createdAt: number;
  useCount: number;
};

class BrowserPool {
  private readonly available: BrowserHolder[] = [];
  private readonly inUse = new Set<Browser>();

  async acquire() {
    while (this.available.length > 0) {
      const holder = this.available.pop();
      if (!holder) {
        continue;
      }

      if (!holder.browser.connected) {
        continue;
      }

      this.inUse.add(holder.browser);
      holder.useCount += 1;
      return holder.browser;
    }

    const browser = await puppeteer.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-blink-features=AutomationControlled",
        "--disable-infobars",
        "--window-size=1366,768",
        "--disable-extensions",
        "--disable-gpu",
        "--no-first-run",
        "--no-default-browser-check",
      ],
      ignoreDefaultArgs: ["--enable-automation"],
    });

    this.inUse.add(browser);
    return browser;
  }

  async release(browser?: Browser) {
    if (!browser) {
      return;
    }

    this.inUse.delete(browser);

    if (!browser.connected) {
      return;
    }

    if (this.available.length >= POOL_MAX) {
      await browser.close().catch(() => undefined);
      return;
    }

    this.available.push({
      browser,
      createdAt: Date.now(),
      useCount: 0,
    });
  }

  async closeAll() {
    const toClose = [
      ...this.available.map((item) => item.browser),
      ...Array.from(this.inUse),
    ];
    this.available.length = 0;
    this.inUse.clear();

    await Promise.all(
      toClose.map(async (browser) => {
        await browser.close().catch(() => undefined);
      }),
    );
  }
}

const globalForPool = globalThis as unknown as {
  __flowScrapeBrowserPool?: BrowserPool;
};

export const browserPool =
  globalForPool.__flowScrapeBrowserPool ?? new BrowserPool();

if (!globalForPool.__flowScrapeBrowserPool) {
  globalForPool.__flowScrapeBrowserPool = browserPool;
}
