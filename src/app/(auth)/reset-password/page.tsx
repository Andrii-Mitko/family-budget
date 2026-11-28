import type { Metadata } from "next";
import Link from "next/link";
import ResetPasswordForm from "@/components/forms/ResetPasswordForm/ResetPasswordForm";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string; error?: string }>;
};

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const { token, error } = await searchParams;

  // Better Auth додає error=INVALID_TOKEN, якщо посилання застаріло
  if (!token || error) {
    return (
      <>
        <h1>Посилання недійсне</h1>
        <p>Воно застаріло або вже було використане.</p>
        <Link href="/forgot-password">Запросити нове посилання</Link>
      </>
    );
  }

  return (
    <>
      <h1>Новий пароль</h1>
      <ResetPasswordForm token={token} />
    </>
  );
}
