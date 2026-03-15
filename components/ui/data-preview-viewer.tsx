"use client";

import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CodeIcon,
  TableIcon,
  CopyIcon,
  DownloadIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "lucide-react";
import { toast } from "sonner";

function tryParseJson(raw: string): unknown | null {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function detectFormat(raw: string): "json" | "csv" | "text" {
  const trimmed = raw.trimStart();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return "json";
  if (trimmed.includes(",") && trimmed.split("\n").length > 1) return "csv";
  return "text";
}

function parseCsv(csv: string): { headers: string[]; rows: string[][] } {
  const lines = csv.trim().split("\n");
  if (lines.length === 0) return { headers: [], rows: [] };
  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  const rows = lines.slice(1).map((line) =>
    line.split(",").map((c) => c.trim().replace(/^"|"$/g, "")),
  );
  return { headers, rows };
}

interface DataPreviewViewerProps {
  data: string;
  label?: string;
  maxHeight?: number;
  className?: string;
}

function JsonViewer({
  data,
  maxHeight,
}: {
  data: unknown;
  maxHeight: number;
}) {
  const [collapsed, setCollapsed] = useState(false);

  const formatted = useMemo(
    () => JSON.stringify(data, null, 2),
    [data],
  );

  return (
    <div>
      <Button
        variant="ghost"
        size="sm"
        className="h-6 text-xs mb-1 gap-1"
        onClick={() => setCollapsed((c) => !c)}
      >
        {collapsed ? (
          <ChevronDownIcon className="w-3 h-3" />
        ) : (
          <ChevronUpIcon className="w-3 h-3" />
        )}
        {collapsed ? "Expand" : "Collapse"}
      </Button>
      {!collapsed && (
        <ScrollArea style={{ maxHeight }} className="w-full">
          <pre className="text-xs font-mono leading-relaxed whitespace-pre-wrap break-all p-3 rounded-md bg-muted/60">
            {formatted}
          </pre>
        </ScrollArea>
      )}
    </div>
  );
}

function CsvTableViewer({
  headers,
  rows,
  maxHeight,
}: {
  headers: string[];
  rows: string[][];
  maxHeight: number;
}) {
  return (
    <ScrollArea style={{ maxHeight }} className="w-full rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            {headers.map((h, i) => (
              <TableHead key={i} className="text-xs font-semibold whitespace-nowrap">
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, ri) => (
            <TableRow key={ri}>
              {row.map((cell, ci) => (
                <TableCell key={ci} className="text-xs">
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ScrollArea>
  );
}

export function DataPreviewViewer({
  data,
  label,
  maxHeight = 320,
  className,
}: DataPreviewViewerProps) {
  const format = useMemo(() => detectFormat(data), [data]);
  const parsed = useMemo(() => tryParseJson(data), [data]);
  const csvData = useMemo(
    () => (format === "csv" ? parseCsv(data) : null),
    [data, format],
  );

  const isArray = Array.isArray(parsed);
  const rowCount = isArray ? (parsed as unknown[]).length : null;

  function copyToClipboard() {
    navigator.clipboard.writeText(data);
    toast.success("Copied to clipboard");
  }

  function downloadAsFile() {
    const ext = format === "json" ? "json" : format === "csv" ? "csv" : "txt";
    const blob = new Blob([data], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `data.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className={cn("space-y-2", className)}>
      {/* Header row */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          {label && (
            <span className="text-xs font-semibold text-muted-foreground">
              {label}
            </span>
          )}
          <Badge variant="outline" className="text-[10px] font-mono uppercase">
            {format}
          </Badge>
          {rowCount !== null && (
            <Badge variant="secondary" className="text-[10px]">
              {rowCount} rows
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="w-6 h-6"
            title="Copy"
            onClick={copyToClipboard}
          >
            <CopyIcon className="w-3 h-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="w-6 h-6"
            title="Download"
            onClick={downloadAsFile}
          >
            <DownloadIcon className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {/* Content */}
      {format === "json" && parsed !== null ? (
        isArray && csvData === null ? (
          /* JSON array → offer table + raw tabs */
          <Tabs defaultValue="table">
            <TabsList className="h-7">
              <TabsTrigger value="table" className="text-xs gap-1 h-6">
                <TableIcon className="w-3 h-3" />
                Table
              </TabsTrigger>
              <TabsTrigger value="raw" className="text-xs gap-1 h-6">
                <CodeIcon className="w-3 h-3" />
                Raw
              </TabsTrigger>
            </TabsList>
            <TabsContent value="table" className="mt-2">
              {isArray && (parsed as unknown[]).length > 0 ? (
                <CsvTableViewer
                  headers={Object.keys(
                    (parsed as Record<string, unknown>[])[0],
                  )}
                  rows={(parsed as Record<string, unknown>[]).map((row) =>
                    Object.values(row).map(String),
                  )}
                  maxHeight={maxHeight}
                />
              ) : (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  Empty array
                </p>
              )}
            </TabsContent>
            <TabsContent value="raw" className="mt-2">
              <JsonViewer data={parsed} maxHeight={maxHeight} />
            </TabsContent>
          </Tabs>
        ) : (
          <JsonViewer data={parsed} maxHeight={maxHeight} />
        )
      ) : format === "csv" && csvData ? (
        <Tabs defaultValue="table">
          <TabsList className="h-7">
            <TabsTrigger value="table" className="text-xs gap-1 h-6">
              <TableIcon className="w-3 h-3" />
              Table
            </TabsTrigger>
            <TabsTrigger value="raw" className="text-xs gap-1 h-6">
              <CodeIcon className="w-3 h-3" />
              Raw CSV
            </TabsTrigger>
          </TabsList>
          <TabsContent value="table" className="mt-2">
            <CsvTableViewer
              headers={csvData.headers}
              rows={csvData.rows}
              maxHeight={maxHeight}
            />
          </TabsContent>
          <TabsContent value="raw" className="mt-2">
            <ScrollArea style={{ maxHeight }} className="w-full">
              <pre className="text-xs font-mono p-3 rounded-md bg-muted/60 whitespace-pre-wrap break-all">
                {data}
              </pre>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      ) : (
        /* Plain text */
        <ScrollArea style={{ maxHeight }} className="w-full">
          <pre className="text-xs font-mono p-3 rounded-md bg-muted/60 whitespace-pre-wrap break-all">
            {data}
          </pre>
        </ScrollArea>
      )}
    </div>
  );
}
