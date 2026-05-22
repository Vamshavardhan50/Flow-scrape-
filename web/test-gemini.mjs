/**
 * Quick Gemini API test — run with:
 *   node test-gemini.mjs
 *
 * Tests: API key validity, model access, response parsing, JSON output.
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import { readFileSync } from "fs";
import { resolve } from "path";

// ── Load GEMINI_API_KEY from .env.local ──────────────────────────────────────
let apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  try {
    const envPath = resolve(process.cwd(), ".env.local");
    const envContent = readFileSync(envPath, "utf-8");
    for (const line of envContent.split("\n")) {
      const [key, ...rest] = line.split("=");
      if (key?.trim() === "GEMINI_API_KEY") {
        apiKey = rest
          .join("=")
          .trim()
          .replace(/^["']|["']$/g, "");
        break;
      }
    }
  } catch {
    console.error("❌ Could not read .env.local");
  }
}

if (!apiKey) {
  console.error("❌ GEMINI_API_KEY not found in .env.local or environment");
  process.exit(1);
}

console.log("✅ API key loaded:", apiKey.slice(0, 10) + "...");

// ── Tests ─────────────────────────────────────────────────────────────────────
const client = new GoogleGenerativeAI(apiKey);

// Test 1 — Basic ping
async function test1_ping() {
  console.log("\n─── Test 1: Basic ping ───────────────────────────────");
  const model = client.getGenerativeModel({ model: "gemini-2.5-flash" });
  const result = await model.generateContent("Say only the word PONG");
  const text = result.response.text().trim();
  console.log("Response:", text);
  if (text.toLowerCase().includes("pong")) {
    console.log("✅ PASSED");
  } else {
    console.warn("⚠️  Unexpected response (but API is working):", text);
  }
}

// Test 2 — JSON output (same as workflow generator)
async function test2_json() {
  console.log("\n─── Test 2: JSON workflow output ─────────────────────");
  const model = client.getGenerativeModel({ model: "gemini-2.5-flash" });

  const prompt = `Return ONLY valid JSON (no markdown):
{
  "nodes": [{"id":"node-1","type":"FlowScrapeNode","position":{"x":0,"y":0},"dragHandle":".drag-handle","data":{"type":"LAUNCH_BROWSER","inputs":{"Website Url":"https://example.com"}}}],
  "edges": [],
  "description": "Test workflow"
}`;

  const start = Date.now();
  const result = await model.generateContent({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.1, maxOutputTokens: 500 },
  });
  const elapsed = Date.now() - start;
  console.log(`Response time: ${elapsed}ms`);

  let raw = result.response.text();
  console.log("Raw response (first 200 chars):", raw.slice(0, 200));

  // Strip markdown fences if present
  const jsonMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    raw = jsonMatch[1].trim();
    console.log("⚠️  Had to strip markdown code block");
  }

  const parsed = JSON.parse(raw);
  console.log(
    "Parsed successfully — nodes:",
    parsed.nodes?.length,
    "edges:",
    parsed.edges?.length,
  );
  console.log("✅ PASSED");
}

// Test 3 — Real workflow prompt (the actual generator prompt)
async function test3_realWorkflow() {
  console.log("\n─── Test 3: Real workflow generation prompt ──────────");
  const model = client.getGenerativeModel({ model: "gemini-2.5-flash" });

  const systemPrompt = `You are an expert web scraping workflow architect.
Return ONLY valid JSON with this shape:
{
  "nodes": [AppNode array],
  "edges": [Edge array],
  "description": "string"
}
AppNode: { "id": "node-N", "type": "FlowScrapeNode", "position": {"x":0,"y":0}, "dragHandle": ".drag-handle", "data": { "type": "LAUNCH_BROWSER", "inputs": {} } }
Use only these task types: LAUNCH_BROWSER, PAGE_TO_HTML, EXTRACT_TEXT_FROM_ELEMENT, DELIVER_VIA_WEBHOOK`;

  const userPrompt = `Create a workflow: Go to https://example.com and extract the page title.`;

  const start = Date.now();
  const result = await model.generateContent({
    contents: [
      { role: "user", parts: [{ text: systemPrompt }, { text: userPrompt }] },
    ],
    generationConfig: { temperature: 0.2, maxOutputTokens: 2000 },
  });
  const elapsed = Date.now() - start;
  console.log(`Response time: ${elapsed}ms`);

  let raw = result.response.text();
  const jsonMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    raw = jsonMatch[1].trim();
    console.log("⚠️  Had to strip markdown code block");
  }

  const parsed = JSON.parse(raw);
  console.log("Nodes generated:", parsed.nodes?.length);
  console.log("Edges generated:", parsed.edges?.length);
  console.log("Description:", parsed.description);
  console.log("✅ PASSED");
}

// ── Run all tests ─────────────────────────────────────────────────────────────
(async () => {
  const t = Date.now();
  let passed = 0;
  let failed = 0;

  for (const [name, fn] of [
    ["ping", test1_ping],
    ["json", test2_json],
    ["realWorkflow", test3_realWorkflow],
  ]) {
    try {
      await fn();
      passed++;
    } catch (err) {
      console.error(`\n❌ FAILED [${name}]:`, err?.message ?? err);
      if (err?.message?.includes("API_KEY")) {
        console.error("   → API key is invalid or expired");
      } else if (err?.message?.includes("quota") || err?.status === 429) {
        console.error("   → Quota exceeded — try a different API key or wait");
      } else if (err?.message?.includes("SAFETY")) {
        console.error("   → Response blocked by safety filters");
      }
      failed++;
    }
  }

  console.log(`\n═══════════════════════════════`);
  console.log(
    `Results: ${passed} passed, ${failed} failed  (${Date.now() - t}ms total)`,
  );
  console.log(`═══════════════════════════════`);
  process.exit(failed > 0 ? 1 : 0);
})();
