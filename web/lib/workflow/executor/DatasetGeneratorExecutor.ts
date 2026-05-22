import { ExecutionEnviornment } from "@/lib/types";
import { DatasetGeneratorTask } from "../task/DatasetGenerator";

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const v = String(row[h] ?? "");
          return v.includes(",") ? `"${v.replace(/"/g, '""')}"` : v;
        })
        .join(","),
    ),
  ];
  return lines.join("\n");
}

export async function DatasetGeneratorExecutor(
  environment: ExecutionEnviornment<typeof DatasetGeneratorTask>,
): Promise<boolean> {
  try {
    const dataStr = environment.getInput("Data");
    const splitRatioStr = environment.getInput("Split Ratio") || "0.8";
    const labelField = environment.getInput("Label Field") || "";

    if (!dataStr) {
      environment.log.error("No data provided");
      return false;
    }

    let data: Record<string, unknown>[];
    try {
      const parsed = JSON.parse(dataStr);
      data = Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      environment.log.error("Data is not valid JSON array");
      return false;
    }

    const splitRatio = parseFloat(splitRatioStr);
    if (isNaN(splitRatio) || splitRatio <= 0 || splitRatio >= 1) {
      environment.log.error("Invalid split ratio. Must be between 0 and 1.");
      return false;
    }

    // Shuffle data
    const shuffled = [...data].sort(() => Math.random() - 0.5);
    const splitIdx = Math.floor(shuffled.length * splitRatio);
    const train = shuffled.slice(0, splitIdx);
    const test = shuffled.slice(splitIdx);

    // Generate statistics
    const fields = data.length > 0 ? Object.keys(data[0]) : [];
    const stats: Record<string, unknown> = {
      total: data.length,
      train_size: train.length,
      test_size: test.length,
      split_ratio: splitRatio,
      fields,
      label_field: labelField || null,
    };

    // Compute numeric field stats
    for (const field of fields) {
      const values = data
        .map((row) => row[field])
        .filter((v) => typeof v === "number") as number[];
      if (values.length > 0) {
        const sum = values.reduce((a, b) => a + b, 0);
        const mean = sum / values.length;
        const sorted = [...values].sort((a, b) => a - b);
        stats[`${field}_stats`] = {
          min: sorted[0],
          max: sorted[sorted.length - 1],
          mean: Math.round(mean * 100) / 100,
          median: sorted[Math.floor(sorted.length / 2)],
        };
      }
    }

    // Convert to CSV — toCsv is defined at module level above

    environment.setOutput("Dataset JSON", JSON.stringify({ train, test }));
    environment.setOutput("Train CSV", toCsv(train));
    environment.setOutput("Test CSV", toCsv(test));
    environment.setOutput("Statistics", JSON.stringify(stats));

    environment.log.info(
      `Dataset generated: ${train.length} train samples, ${test.length} test samples, ${fields.length} features`,
    );
    return true;
  } catch (error: any) {
    environment.log.error(`Dataset generation failed: ${error.message}`);
    return false;
  }
}
