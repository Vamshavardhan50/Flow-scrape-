import { WorkflowIntent } from "./types";

const URL_REGEX = /(https?:\/\/[^\s]+)/i;
const CSS_SELECTOR_REGEX = /([.#][a-zA-Z0-9_-]+(?:\s+[.#]?[a-zA-Z0-9_-]+)*)/g;

export class IntentParser {
  parse(prompt: string): WorkflowIntent {
    const trimmed = prompt.trim();
    const lower = trimmed.toLowerCase();

    const urlMatch = trimmed.match(URL_REGEX)?.[1];
    const selectors = Array.from(lower.matchAll(CSS_SELECTOR_REGEX))
      .map((match) => match[1]?.trim() ?? "")
      .filter((value) => value.length > 2)
      .slice(0, 8);

    const wantsExport = /(csv|export|download|dataset)/i.test(lower);
    const wantsAi = /(ai|summarize|normalize|classify|label|structure)/i.test(
      lower,
    );
    const wantsLoop = /(each|every|for each|iterate|loop|list of)/i.test(lower);

    const objective =
      lower
        .replace(URL_REGEX, "")
        .replace(/(please|build|create|make|workflow|scrape|extract)/gi, "")
        .trim() || "Extract structured data from webpage";

    let confidence = 0.45;
    if (urlMatch) confidence += 0.35;
    if (selectors.length > 0) confidence += 0.12;
    if (wantsAi) confidence += 0.08;

    return {
      prompt: trimmed,
      objective,
      targetUrl: urlMatch,
      selectors,
      wantsExport,
      wantsAi,
      wantsLoop,
      confidence: Number(Math.min(confidence, 0.99).toFixed(2)),
    };
  }
}
