// 11000 — порушення унікального індексу
export const isDuplicateError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === 11000;
