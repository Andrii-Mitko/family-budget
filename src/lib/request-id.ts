const random = (): string => Math.random().toString(36).slice(2, 12);

// Не crypto.randomUUID(): його немає в застосунку й на http-адресі в розробці
export const createRequestId = (): string =>
  `${Date.now().toString(36)}-${random()}-${random()}`;
