import Link from "next/link";
import type { StatisticsZone } from "@/lib/statistics-view";
import styles from "./ZoneSwitch.module.css";

type ZoneSwitchProps = {
  zone: StatisticsZone;
  items: { zone: StatisticsZone; label: string; href: string }[];
};

// Перемикач "Витрати / Доходи" вгорі екрана, як у застосунку
export default function ZoneSwitch({ zone, items }: ZoneSwitchProps) {
  return (
    <nav className={styles.segment}>
      {items.map((item) => (
        <Link
          key={item.zone}
          href={item.href}
          className={styles.item}
          aria-current={item.zone === zone ? "page" : undefined}
          scroll={false}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
