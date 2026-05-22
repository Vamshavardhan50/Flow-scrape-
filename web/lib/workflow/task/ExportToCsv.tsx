import { TaskParamType, TaskType, WorkflowTask } from "@/lib/types";
import { DownloadIcon, LucideProps } from "lucide-react";

export const ExportToCsvTask = {
  type: TaskType.EXPORT_TO_CSV,
  label: "Export to CSV",
  icon: (props: LucideProps) => (
    <DownloadIcon className="stroke-green-400" {...props} />
  ),
  isEntryPoint: false,
  credits: 1,
  inputs: [
    {
      name: "Data",
      type: TaskParamType.STRING,
      required: true,
      helperText: "JSON array to convert to CSV",
    },
  ] as const,
  outputs: [
    {
      name: "CSV",
      type: TaskParamType.STRING,
    },
  ] as const,
} satisfies WorkflowTask;
