import { backendEventBus } from "./event-bus";

type Job = {
  executionId: string;
  nextRunAt?: Date;
  enqueuedAt: number;
  retries: number;
};

type QueueStats = {
  queued: number;
  running: number;
  concurrency: number;
};

class ExecutionQueue {
  private readonly queue: Job[] = [];
  private readonly active = new Set<string>();
  private readonly concurrency: number;
  private readonly maxRetries = 2;

  constructor(
    concurrency = Number(process.env.WORKFLOW_QUEUE_CONCURRENCY ?? "3"),
  ) {
    this.concurrency = Math.max(
      1,
      Number.isFinite(concurrency) ? concurrency : 3,
    );
  }

  enqueue(executionId: string, nextRunAt?: Date) {
    this.queue.push({
      executionId,
      nextRunAt,
      enqueuedAt: Date.now(),
      retries: 0,
    });

    backendEventBus.emit("execution-queued", {
      executionId,
      timestamp: new Date().toISOString(),
      queueDepth: this.queue.length,
    });

    this.pump();
  }

  stats(): QueueStats {
    return {
      queued: this.queue.length,
      running: this.active.size,
      concurrency: this.concurrency,
    };
  }

  private pump() {
    while (this.active.size < this.concurrency && this.queue.length > 0) {
      const next = this.queue.shift();
      if (!next) {
        return;
      }
      this.run(next);
    }
  }

  private async run(job: Job) {
    this.active.add(job.executionId);

    try {
      const { executeWorkflow } =
        await import("@/lib/workflow/executeWorkflow");
      await executeWorkflow(job.executionId, job.nextRunAt);
    } catch (error) {
      if (job.retries < this.maxRetries) {
        this.queue.push({
          ...job,
          retries: job.retries + 1,
        });
      } else {
        backendEventBus.emit("execution-failed", {
          executionId: job.executionId,
          timestamp: new Date().toISOString(),
          error: error instanceof Error ? error.message : "Execution failed",
        });
      }
    } finally {
      this.active.delete(job.executionId);
      this.pump();
    }
  }
}

const globalForQueue = globalThis as unknown as {
  __flowScrapeExecutionQueue?: ExecutionQueue;
};

export const executionQueue =
  globalForQueue.__flowScrapeExecutionQueue ?? new ExecutionQueue();

if (!globalForQueue.__flowScrapeExecutionQueue) {
  globalForQueue.__flowScrapeExecutionQueue = executionQueue;
}
