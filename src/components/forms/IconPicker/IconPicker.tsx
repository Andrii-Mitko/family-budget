import { GROUP_ICONS } from "@/lib/group-icons";
import styles from "./IconPicker.module.css";

type IconPickerProps = {
  defaultValue?: string;
};

const options = ["", ...GROUP_ICONS];

export default function IconPicker({ defaultValue = "" }: IconPickerProps) {
  return (
    <fieldset className={styles.picker}>
      <legend className="visually-hidden">Іконка розділу</legend>

      {options.map((icon) => (
        <label key={icon || "none"} className={styles.option}>
          <input
            type="radio"
            name="icon"
            value={icon}
            defaultChecked={icon === defaultValue}
            aria-label={icon ? `Іконка ${icon}` : "Без іконки"}
            className="visually-hidden"
          />
          <span className={styles.face}>{icon || "—"}</span>
        </label>
      ))}
    </fieldset>
  );
}
