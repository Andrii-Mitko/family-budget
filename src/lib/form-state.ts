export type FormState = {
  error?: string;
  success?: boolean;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
};

export function getFormValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};

  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && key !== "password") {
      values[key] = value;
    }
  }

  return values;
}
