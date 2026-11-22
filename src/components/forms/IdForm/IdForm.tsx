import { Eye, EyeOff, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button/Button";
import IconButton from "@/components/ui/IconButton/IconButton";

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
};

export default function IdForm({
  action,
  id,
  label,
  variant = "secondary",
  hidden,
  icon,
  size = "md",
}: IdFormProps) {
  const Icon = icon ? icons[icon] : null;

  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />

      {hidden &&
        Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}

      {Icon ? (
        <IconButton
          type="submit"
          label={label}
          size={size}
          variant={variant === "danger" ? "danger" : "ghost"}
        >
          <Icon size={18} aria-hidden="true" />
        </IconButton>
      ) : (
        <Button type="submit" variant={variant} size="sm">
          {label}
        </Button>
      )}
    </form>
  );
}
