export type FormState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  // Введені значення без пароля, щоб форма не очищалась після помилки
  values?: Record<string, string>;
};
