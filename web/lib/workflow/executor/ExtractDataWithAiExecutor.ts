import { ExecutionEnviornment } from "@/lib/types";
import { ExtractDataWithAiTask } from "../task/ExtractDataWithAi";
import prisma from "@/lib/prisma";
import { symmetricDecrypt } from "@/lib/credential";
import OpenAi from "openai";

export async function ExtractDataWithAiExecutor(
  enviornment: ExecutionEnviornment<typeof ExtractDataWithAiTask>,
): Promise<boolean> {
  try {
    const credentialId = enviornment.getInput("Credentials");
    if (!credentialId) {
      enviornment.log.error("input -> credentials is not defined");
      return false;
    }
    const content = enviornment.getInput("Content");
    if (!content) {
      enviornment.log.error("input -> content is not defined");
      return false;
    }
    const prompt = enviornment.getInput("Prompt");
    if (!prompt) {
      enviornment.log.error("input -> prompt is not defined");
      return false;
    }

    const credential = await prisma.credential.findUnique({
      where: {
        id: credentialId,
      },
    });

    if (!credential) {
      enviornment.log.error("Credential no found");
      return false;
    }

    const plainCredentialValue = symmetricDecrypt(credential.value);

    if (!plainCredentialValue) {
      enviornment.log.error("Cannot decrypt credential");
      return false;
    }

    const openAi = new OpenAi({
      apiKey: plainCredentialValue,
    });

    const response = await openAi.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a web-scraping extraction engine. Return only valid JSON (object or array), with no markdown and no prose.",
        },
        {
          role: "user",
          content: content,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.2,
      max_tokens: 1200,
    });

    enviornment.log.info(
      `Prompt tokens used: ${JSON.stringify(response.usage?.prompt_tokens)}`,
    );

    enviornment.log.info(
      `Completition tokens used: ${JSON.stringify(
        response.usage?.completion_tokens,
      )}`,
    );

    let result = response.choices[0].message?.content;

    if (!result) {
      enviornment.log.error("Empty response from AI");
      return false;
    }

    result = result.trim();
    if (result.startsWith("```")) {
      result = result
        .replace(/^```(?:\w+)?\s*\n?/, "")
        .replace(/\n?```\s*$/, "")
        .trim();
    }

    try {
      const parsed = JSON.parse(result);
      enviornment.setOutput("Extracted Data", JSON.stringify(parsed));
    } catch {
      enviornment.setOutput("Extracted Data", result);
    }

    return true;
  } catch (error: any) {
    enviornment.log.error(error.message);
    return false;
  }
}
