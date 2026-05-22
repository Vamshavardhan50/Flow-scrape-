import { NextResponse } from "next/server";

export type ApiSuccess<T> = {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
};

export type ApiFailure = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export function jsonOk<T>(
  data: T,
  init?: ResponseInit,
  meta?: Record<string, unknown>,
) {
  return NextResponse.json<ApiSuccess<T>>(
    {
      success: true,
      data,
      ...(meta ? { meta } : {}),
    },
    init,
  );
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  details?: unknown,
) {
  return NextResponse.json<ApiFailure>(
    {
      success: false,
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status },
  );
}
