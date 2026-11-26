import type { Metadata } from "next";
import Link from "next/link";
import { updateDisplayNameAction } from "@/actions/settings";
import ActionForm from "@/components/forms/ActionForm/ActionForm";
import LogoutButton from "@/components/forms/LogoutButton/LogoutButton";
import Header from "@/components/layout/Header/Header";
import Section from "@/components/ui/Section/Section";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";
import AvatarPicker from "@/components/forms/AvatarPicker/AvatarPicker";

export const metadata: Metadata = { title: "Профіль — Family Budget" };

export default async function ProfilePage() {
  const user = await requireUser();

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <Link href="/" className={styles.back}>
          ← На головну
        </Link>

        <h1 className={styles.title}>Профіль</h1>

        <Section title="Аватар" wide>
          <AvatarPicker name={user.displayName} avatar={user.avatar} />
        </Section>

        <div className={styles.grid}>
          <Section title="Ім’я">
            <ActionForm
              action={updateDisplayNameAction}
              fields={[
                {
                  name: "displayName",
                  label: "Ваше ім’я",
                  defaultValue: user.displayName,
                  autoComplete: "name",
                  maxLength: 50,
                },
              ]}
              submitLabel="Зберегти ім’я"
              variant="primary"
            />
          </Section>

          <Section title="Акаунт">
            <LogoutButton />
          </Section>
        </div>
      </div>
    </main>
  );
}
