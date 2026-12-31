import { useRef } from "react";
import type { FormState } from "@/lib/form-state";
import { createRequestId } from "@/lib/request-id";

type FormAction = (
  prevState: FormState,
  formData: FormData,
) => Promise<FormState>;

// Запис міг зберегтися, а відповідь не дійти. Тоді ті самі дані йдуть
// із тим самим номером, і сервер не створить другого запису
export function useSafeRetry(action: FormAction): FormAction {
  const unanswered = useRef<{ data: string; requestId: string } | null>(null);

  return async (prevState, formData) => {
    const data = JSON.stringify([...formData]);
    const requestId =
      unanswered.current?.data === data
        ? unanswered.current.requestId
        : createRequestId();

    unanswered.current = { data, requestId };
    formData.set("requestId", requestId);

    const state = await action(prevState, formData);
    unanswered.current = null;

    return state;
  };
}
