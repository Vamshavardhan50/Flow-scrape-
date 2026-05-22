import { TaskParamType, TaskType, WorkflowTask } from "@/lib/types";
import { SparklesIcon, LucideProps } from "lucide-react";

export const AiDataCleanerTask = {
  type: TaskType.AI_DATA_CLEANER,
  label: "AI Data Cleaner",
  icon: (props: LucideProps) => (
    <SparklesIcon className="stroke-violet-400" {...props} />
  ),
  isEntryPoint: false,
  credits: 3,
  inputs: [
    {
      name: "Data",
      type: TaskParamType.STRING,
      required: true,
      helperText: "JSON data to clean and normalize",
    },
    {
      name: "Credentials",
      type: TaskParamType.CREDENTIAL,
      required: true,
    },
    {
      name: "Instructions",
      type: TaskParamType.STRING,
      required: false,
      helperText: "e.g. normalize prices to USD, deduplicate by name",
      variant: "textarea",
    },
  ] as const,
  outputs: [
    {
      name: "Cleaned Data",
      type: TaskParamType.STRING,
    },
    {
      name: "Quality Score",
      type: TaskParamType.STRING,
    },
  ] as const,
} satisfies WorkflowTask;
