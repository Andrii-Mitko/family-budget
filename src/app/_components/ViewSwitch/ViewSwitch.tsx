import { ArrowLeftRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { setHomeViewAction } from "@/actions/home";
import type { HomeView } from "@/lib/home-view";
import styles from "./ViewSwitch.module.css";

type ViewSwitchProps = {
  // Який вигляд увімкнеться після натискання
  next: HomeView;
};

export default async function ViewSwitch({ next }: ViewSwitchProps) {
  const t = await getTranslations("home");

  return (
    <form action={setHomeViewAction}>
      <input type="hidden" name="view" value={next} />

      <button
        type="submit"
        className={styles.button}
        aria-label={t("switchView")}
        title={t("switchView")}
      >
        <ArrowLeftRight size={18} aria-hidden="true" />
      </button>
    </form>
  );
}
