import { useActionState } from "react";
import { unstable_rethrow } from "next/navigation";
import { useTranslations } from "next-intl";
import { getActionErrorKey } from "@/lib/action-error";
import { getFormValues, type FormState } from "@/lib/form-state";

type FormAction = (
  prevState: FormState,
  formData: FormData,
) => Promise<FormState>;

// Як useActionState, але збій бази чи інтернету не ламає сторінку: форма
// показує повідомлення й зберігає введене. Помилку сервера Sentry отримує
// сам через onRequestError, redirect() і notFound() пропускаємо далі
export function useFormAction(
  action: FormAction,
  initialState: FormState,
  message: "saveFailed" | "unknown" = "saveFailed",
) {
  const t = useTranslations("errors");

  return useActionState(
    async (prevState: FormState, formData: FormData): Promise<FormState> => {
      try {
        return await action(prevState, formData);
      } catch (error) {
        unstable_rethrow(error);

        return {
          error: t(getActionErrorKey(error, message)),
          values: getFormValues(formData),
        };
      }
    },
    initialState,
  );
}
