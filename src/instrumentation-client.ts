import * as Sentry from "@sentry/nextjs";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
const isProduction = process.env.NODE_ENV === "production";

Sentry.init({
  dsn,
  // Помилки під час розробки на комп'ютері не надсилаємо
  enabled: Boolean(dsn) && isProduction,
  environment: process.env.NODE_ENV,
  tracesSampleRate: isProduction ? 0.1 : 1.0,

  // Ограничиваем автоматический сбор персональных данных
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: {
      request: {
        deny: ["forwarded", "-ip", "remote-", "via", "-user"],
      },
      response: {
        deny: ["forwarded", "-ip", "remote-", "via", "-user"],
      },
    },
    httpBodies: [],
    urlQueryParams: {
      deny: ["forwarded", "-ip", "remote-", "via", "-user", "token"],
    },
    genAI: {
      inputs: false,
      outputs: false,
    },
    databaseQueryData: false,
    queues: false,
    graphQL: {
      document: false,
      variables: false,
    },
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
