import { PlannerStep, WorkflowIntent } from "./types";

export class WorkflowPlanner {
  createPlan(intent: WorkflowIntent): PlannerStep[] {
    const steps: PlannerStep[] = [];

    const launchId = this.id("launch", steps.length + 1);
    steps.push({
      id: launchId,
      type: "launch",
      payload: {
        url: intent.targetUrl ?? "https://example.com",
      },
      dependsOn: [],
    });

    if (!intent.targetUrl) {
      const navigateId = this.id("navigate", steps.length + 1);
      steps.push({
        id: navigateId,
        type: "navigate",
        payload: {
          url: "https://example.com",
        },
        dependsOn: [launchId],
      });
    }

    const selectors =
      intent.selectors.length > 0 ? intent.selectors.slice(0, 4) : ["body"];

    for (const selector of selectors) {
      const waitId = this.id("wait", steps.length + 1);
      steps.push({
        id: waitId,
        type: "wait",
        payload: {
          selector,
          visibility: "visible",
        },
        dependsOn: [steps.at(-1)?.id ?? launchId],
      });

      const extractId = this.id("extract", steps.length + 1);
      steps.push({
        id: extractId,
        type: "extract",
        payload: {
          selector,
        },
        dependsOn: [waitId],
      });
    }

    if (intent.wantsLoop) {
      const loopId = this.id("loop", steps.length + 1);
      steps.push({
        id: loopId,
        type: "loop",
        payload: {
          property: "items",
        },
        dependsOn: [steps.at(-1)?.id ?? launchId],
      });
    }

    if (intent.wantsAi) {
      const aiId = this.id("ai", steps.length + 1);
      steps.push({
        id: aiId,
        type: "ai",
        payload: {
          prompt: intent.objective,
          credentials: "",
        },
        dependsOn: [steps.at(-1)?.id ?? launchId],
      });
    }

    if (intent.wantsExport) {
      const exportId = this.id("export", steps.length + 1);
      steps.push({
        id: exportId,
        type: "export",
        payload: {},
        dependsOn: [steps.at(-1)?.id ?? launchId],
      });
    }

    return steps;
  }

  private id(prefix: string, index: number) {
    return `${prefix}-${index}`;
  }
}
