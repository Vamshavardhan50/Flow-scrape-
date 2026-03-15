import { TaskParamType, TaskType, WorkflowTask } from "@/lib/types";
import { DatabaseIcon, LucideProps } from "lucide-react";

export const DatasetGeneratorTask = {
  type: TaskType.DATASET_GENERATOR,
  label: "Dataset Generator",
  icon: (props: LucideProps) => (
    <DatabaseIcon className="stroke-cyan-400" {...props} />
  ),
  isEntryPoint: false,
  credits: 2,
  inputs: [
    {
      name: "Data",
      type: TaskParamType.STRING,
      required: true,
      helperText: "JSON array of scraped items",
    },
    {
      name: "Split Ratio",
      type: TaskParamType.STRING,
      required: false,
      helperText: "Train/test split ratio (default: 0.8)",
    },
    {
      name: "Label Field",
      type: TaskParamType.STRING,
      required: false,
      helperText: "Field to use as label/target column",
    },
  ] as const,
  outputs: [
    {
      name: "Dataset JSON",
      type: TaskParamType.STRING,
    },
    {
      name: "Train CSV",
      type: TaskParamType.STRING,
    },
    {
      name: "Test CSV",
      type: TaskParamType.STRING,
    },
    {
      name: "Statistics",
      type: TaskParamType.STRING,
    },
  ] as const,
} satisfies WorkflowTask;
