import { GROUP_ICONS } from "@/lib/group-icons";
import styles from "./IconPicker.module.css";

type IconPickerProps = {
  defaultValue?: string;
  // Підпис набору й назва варіанта без іконки
  legend: string;
  noIconLabel: string;
};

const options = ["", ...GROUP_ICONS];

export default function IconPicker({
  defaultValue = "",
  legend,
  noIconLabel,
}: IconPickerProps) {
  return (
    <fieldset className={styles.picker}>
      <legend className={styles.legend}>{legend}</legend>

      {options.map((icon) => (
        <label key={icon || "none"} className={styles.option}>
          <input
            type="radio"
            name="icon"
            value={icon}
            defaultChecked={icon === defaultValue}
            aria-label={icon || noIconLabel}
            className="visually-hidden"
          />
          <span className={styles.face}>{icon || "—"}</span>
        </label>
      ))}
    </fieldset>
  );
}
