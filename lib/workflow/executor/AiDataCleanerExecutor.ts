import { ExecutionEnviornment } from "@/lib/types";
import { AiDataCleanerTask } from "../task/AiDataCleaner";
import prisma from "@/lib/prisma";
import OpenAI from "openai";
import { symmetricDecrypt } from "@/lib/credential";

export async function AiDataCleanerExecutor(
  environment: ExecutionEnviornment<typeof AiDataCleanerTask>,
): Promise<boolean> {
  try {
    const data = environment.getInput("Data");
    const credentialId = environment.getInput("Credentials");
    const instructions = environment.getInput("Instructions") || "";

    if (!data) {
      environment.log.error("No data provided to clean");
      return false;
    }

    environment.log.info("Starting AI data cleaning...");

    let apiKey = process.env.OPENAI_API_KEY ?? "";
    if (credentialId) {
      const credential = await prisma.credential.findUnique({
        where: { id: credentialId },
      });
      if (credential) {
        apiKey = symmetricDecrypt(credential.value);
      }
    }

    if (!apiKey) {
      environment.log.error("No OpenAI API key found");
      return false;
    }

    const openai = new OpenAI({ apiKey });

    const systemPrompt = `You are a data cleaning assistant. Given raw scraped data (JSON), clean and normalize it:
- Remove duplicates (exact and near-duplicates by key fields)
- Normalize formats: dates → ISO 8601, prices → number + currency code, text → trim whitespace
- Fix inconsistent casing (e.g. product names: Title Case)
- Remove null/empty values where appropriate
- Infer and fix obvious data type errors

${instructions ? `Additional instructions: ${instructions}` : ""}

Return JSON with two fields:
{"cleaned": [...], "quality_score": <0-100>, "changes_summary": "short description of changes made"}`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: data.slice(0, 15000) }, // limit input size
      ],
      temperature: 0,
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(completion.choices[0].message.content ?? "{}");

    environment.setOutput("Cleaned Data", JSON.stringify(result.cleaned ?? []));
    environment.setOutput(
      "Quality Score",
      String(result.quality_score ?? "N/A"),
    );

    environment.log.info(
      `Data cleaned successfully. Quality score: ${result.quality_score ?? "N/A"}. ${result.changes_summary ?? ""}`,
    );
    return true;
  } catch (error: any) {
    environment.log.error(`AI Data Cleaner failed: ${error.message}`);
    return false;
  }
}
