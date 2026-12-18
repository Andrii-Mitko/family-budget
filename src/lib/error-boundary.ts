import * as Sentry from "@sentry/nextjs";

export function getErrorDigest(error: unknown): string | undefined {
  if (
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string"
  ) {
    return error.digest;
  }

  return undefined;
}

// Помилки сервера вже надіслав onRequestError, у браузер вони приходять із digest.
// Тут лишаються ті, що сталися під час рендеру в браузері
export function reportBoundaryError(error: unknown): void {
  if (!getErrorDigest(error)) {
    Sentry.captureException(error);
  }
}
