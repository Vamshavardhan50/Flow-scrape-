import { ExecutionEnviornment } from "@/lib/types";
import { DeliverViaWebHookTask } from "../task/DeliverViaWebHook";

export async function DeviverViaWebHookExecutor(
  enviornment: ExecutionEnviornment<typeof DeliverViaWebHookTask>,
): Promise<boolean> {
  try {
    const targetUrl = enviornment.getInput("Target url");
    if (!targetUrl) {
      enviornment.log.error("input -> targetUrl is not defined");
      return false;
    }
    const body = enviornment.getInput("Body");
    if (!body) {
      enviornment.log.error("input -> Body is not defined");
      return false;
    }

    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(body);
    } catch {
      parsedBody = body;
    }

    const res = await fetch(targetUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(parsedBody),
    });

    const resStatus = res.status;

    if (resStatus < 200 || resStatus >= 300) {
      enviornment.log.error(`Status Code ${resStatus}`);
      return false;
    }

    const text = await res.text();
    enviornment.log.info(text);

    return true;
  } catch (error: any) {
    enviornment.log.error(error.message);
    return false;
  }
}
