import { ExecutionEnviornment } from "@/lib/types";
import { SelfHealingExtractorTask } from "../task/SelfHealingExtractor";
import prisma from "@/lib/prisma";
import { symmetricDecrypt } from "@/lib/credential";
import OpenAi from "openai";

export async function SelfHealingExtractorExecutor(
  environment: ExecutionEnviornment<typeof SelfHealingExtractorTask>,
): Promise<boolean> {
  try {
    const html = environment.getInput("Html");
    const primarySelector = environment.getInput("Primary Selector");
    const fallbackSelectorsStr =
      environment.getInput("Fallback Selectors") ?? "";
    const credentialId = environment.getInput("Credentials");
    const dataDescription = environment.getInput("Data Description");

    if (!html) {
      environment.log.error("No HTML provided");
      return false;
    }

    environment.log.info(`Trying primary selector: ${primarySelector}`);

    // Try primary selector
    const primaryResult = extractFromHtml(html, primarySelector);
    if (primaryResult !== null) {
      environment.setOutput("Extracted Text", primaryResult);
      environment.setOutput("Selector Used", primarySelector);
      environment.log.info("Primary selector succeeded");
      return true;
    }

    environment.log.info("Primary selector failed, trying fallbacks...");

    // Try fallback selectors
    const fallbacks = fallbackSelectorsStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    for (const selector of fallbacks) {
      const result = extractFromHtml(html, selector);
      if (result !== null) {
        environment.setOutput("Extracted Text", result);
        environment.setOutput("Selector Used", selector);
        environment.log.info(`Fallback selector succeeded: ${selector}`);
        return true;
      }
    }

    // Try AI-based extraction as last resort
    if (credentialId && dataDescription) {
      environment.log.info("All selectors failed, attempting AI extraction...");

      const credential = await prisma.credential.findUnique({
        where: { id: credentialId },
      });

      if (credential) {
        const apiKey = symmetricDecrypt(credential.value);
        const openai = new OpenAi({ apiKey });

        const response = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "Extract the requested data from the HTML. Return only the extracted text value, nothing else.",
            },
            {
              role: "user",
              content: `Extract: ${dataDescription}\n\nHTML:\n${html.slice(0, 8000)}`,
            },
          ],
          temperature: 0,
          max_tokens: 500,
        });

        const aiResult = response.choices[0].message.content?.trim();
        if (aiResult) {
          environment.setOutput("Extracted Text", aiResult);
          environment.setOutput("Selector Used", "AI fallback");
          environment.log.info("AI fallback extraction succeeded");
          return true;
        }
      }
    }

    environment.log.error("All extraction strategies failed");
    return false;
  } catch (error: any) {
    environment.log.error(`Self-healing extraction failed: ${error.message}`);
    return false;
  }
}

function extractFromHtml(html: string, selector: string): string | null {
  // Lightweight regex-based extraction (no jsdom dependency)
  const classMatch = selector.match(/^\.([a-zA-Z0-9_-]+)$/);
  const idMatch = selector.match(/^#([a-zA-Z0-9_-]+)$/);
  const tagMatch = selector.match(/^([a-zA-Z][a-zA-Z0-9]*)$/);

  let pattern: RegExp | null = null;

  if (idMatch) {
    pattern = new RegExp(`id=["']${idMatch[1]}["'][^>]*>([\\s\\S]*?)<\\/`, "i");
  } else if (classMatch) {
    pattern = new RegExp(
      `class=["'][^"']*${classMatch[1]}[^"']*["'][^>]*>([\\s\\S]*?)<\\/`,
      "i",
    );
  } else if (tagMatch) {
    pattern = new RegExp(
      `<${tagMatch[1]}[^>]*>([\\s\\S]*?)<\\/${tagMatch[1]}>`,
      "i",
    );
  }

  if (!pattern) return null;

  const match = pattern.exec(html);
  if (!match) return null;

  return match[1].replace(/<[^>]+>/g, "").trim() || null;
}
