import type { Metadata } from "next";
import ForgotPasswordForm from "@/components/forms/ForgotPasswordForm/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Відновлення пароля — Family Budget",
};

export default function ForgotPasswordPage() {
  return (
    <>
      <h1>Відновлення пароля</h1>
      <p>Вкажіть пошту, з якою ви реєструвались, і ми надішлемо посилання.</p>
      <ForgotPasswordForm />
    </>
  );
}
