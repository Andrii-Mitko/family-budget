"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button/Button";
import styles from "./InstallButton.module.css";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function InstallButton() {
  const t = useTranslations("install");
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(
    null,
  );
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)");

    const checkInstalled = () => {
      const isStandalone =
        standalone.matches ||
        ("standalone" in navigator &&
          (navigator as Navigator & { standalone?: boolean }).standalone ===
            true);

      setIsInstalled(isStandalone);
    };

    const checkPlatform = () => {
      setIsIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    };

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };

    const onInstalled = () => {
      setIsInstalled(true);
      setPromptEvent(null);
    };

    checkInstalled();
    checkPlatform();

    standalone.addEventListener("change", checkInstalled);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      standalone.removeEventListener("change", checkInstalled);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!promptEvent) return;

    await promptEvent.prompt();

    const choice = await promptEvent.userChoice;

    if (choice.outcome === "accepted") {
      setPromptEvent(null);
    }
  };

  if (isInstalled) {
    return <p className={styles.text}>{t("installed")}</p>;
  }

  if (promptEvent) {
    return (
      <Button type="button" onClick={handleInstall}>
        {t("button")}
      </Button>
    );
  }

  if (isIos) {
    return <p className={styles.text}>{t("iosHint")}</p>;
  }

  return <p className={styles.text}>{t("browserHint")}</p>;
}
