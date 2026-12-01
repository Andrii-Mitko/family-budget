import { Eye, EyeOff, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button/Button";
import IconButton from "@/components/ui/IconButton/IconButton";
import styles from "./IdForm.module.css";

// trash — видалити, hide — приховати (є витрати), restore — показати знову
const icons = { trash: Trash2, hide: EyeOff, restore: Eye };

type IdFormProps = {
  action: (formData: FormData) => Promise<void>;
  id: string;
  label: string;
  variant?: "primary" | "secondary" | "danger";
  hidden?: Record<string, string>;
  // Якщо задано, замість тексту показується іконка
  icon?: keyof typeof icons;
  size?: "md" | "sm";
  // Іконка без круглої підкладки
  bare?: boolean;
};

export default function IdForm({
  action,
  id,
  label,
  variant = "secondary",
  hidden,
  icon,
  size = "md",
  bare = false,
}: IdFormProps) {
  const Icon = icon ? icons[icon] : null;

  const renderControl = () => {
    if (!Icon) {
      return (
        <Button type="submit" variant={variant} size="sm">
          {label}
        </Button>
      );
    }

    if (bare) {
      return (
        <button
          type="submit"
          className={`${styles.bare} ${variant === "danger" ? styles.danger : ""}`}
          aria-label={label}
          title={label}
        >
          <Icon size={20} aria-hidden="true" />
        </button>
      );
    }

    return (
      <IconButton
        type="submit"
        label={label}
        size={size}
        variant={variant === "danger" ? "danger" : "ghost"}
      >
        <Icon size={18} aria-hidden="true" />
      </IconButton>
    );
  };

  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />

      {hidden &&
        Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}

      {renderControl()}
    </form>
  );
}
