import { ExecutionEnviornment } from "@/lib/types";
import { ExportToCsvTask } from "../task/ExportToCsv";

export async function ExportToCsvExecutor(
  environment: ExecutionEnviornment<typeof ExportToCsvTask>,
): Promise<boolean> {
  try {
    const dataStr = environment.getInput("Data");
    if (!dataStr) {
      environment.log.error("No data provided");
      return false;
    }

    let data: unknown[];
    try {
      const parsed = JSON.parse(dataStr);
      data = Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      environment.log.error("Data is not valid JSON");
      return false;
    }

    if (data.length === 0) {
      environment.log.info("Empty data array, returning empty CSV");
      environment.setOutput("CSV", "");
      return true;
    }

    // Extract headers from the first object
    const firstItem = data[0] as Record<string, unknown>;
    const headers = Object.keys(firstItem);

    const csvLines: string[] = [
      headers.map(escapeCSVField).join(","),
      ...data.map((row) => {
        const r = row as Record<string, unknown>;
        return headers.map((h) => escapeCSVField(String(r[h] ?? ""))).join(",");
      }),
    ];

    const csv = csvLines.join("\n");
    environment.setOutput("CSV", csv);
    environment.log.info(
      `Exported ${data.length} rows, ${headers.length} columns to CSV`,
    );
    return true;
  } catch (error: any) {
    environment.log.error(`CSV export failed: ${error.message}`);
    return false;
  }
}

function escapeCSVField(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
