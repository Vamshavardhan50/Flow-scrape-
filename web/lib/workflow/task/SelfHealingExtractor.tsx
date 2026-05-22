import { TaskParamType, TaskType, WorkflowTask } from "@/lib/types";
import { ShieldCheckIcon, LucideProps } from "lucide-react";

export const SelfHealingExtractorTask = {
  type: TaskType.SELF_HEALING_EXTRACTOR,
  label: "Self-Healing Extractor",
  icon: (props: LucideProps) => (
    <ShieldCheckIcon className="stroke-amber-400" {...props} />
  ),
  isEntryPoint: false,
  credits: 4,
  inputs: [
    {
      name: "Html",
      type: TaskParamType.STRING,
      required: true,
    },
    {
      name: "Primary Selector",
      type: TaskParamType.STRING,
      required: true,
      helperText: "CSS selector to try first",
    },
    {
      name: "Fallback Selectors",
      type: TaskParamType.STRING,
      required: false,
      helperText: "Comma-separated fallback CSS selectors",
    },
    {
      name: "Credentials",
      type: TaskParamType.CREDENTIAL,
      required: false,
      helperText: "OpenAI key for AI-based fallback",
    },
    {
      name: "Data Description",
      type: TaskParamType.STRING,
      required: false,
      helperText: "What data to extract (for AI fallback)",
    },
  ] as const,
  outputs: [
    {
      name: "Extracted Text",
      type: TaskParamType.STRING,
    },
    {
      name: "Selector Used",
      type: TaskParamType.STRING,
    },
  ] as const,
} satisfies WorkflowTask;
