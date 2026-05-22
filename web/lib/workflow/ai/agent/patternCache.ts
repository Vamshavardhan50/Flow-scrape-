import { TTLCache } from "@/lib/backend/cache";
import { GenerationGraph } from "./types";

const graphCache = new TTLCache<GenerationGraph>(1500, 10 * 60 * 1000);

function keyFor(userPrompt: string) {
  const normalized = userPrompt.trim().toLowerCase();
  let hashValue = 2166136261;

  for (let i = 0; i < normalized.length; i += 1) {
    hashValue ^= normalized.charCodeAt(i);
    hashValue = Math.imul(hashValue, 16777619);
  }

  return `prompt:${(hashValue >>> 0).toString(16)}`;
}

export class PatternCache {
  get(prompt: string) {
    return graphCache.get(keyFor(prompt));
  }

  set(prompt: string, graph: GenerationGraph) {
    graphCache.set(keyFor(prompt), graph);
  }
}
