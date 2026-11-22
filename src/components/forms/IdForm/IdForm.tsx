import Button from "@/components/ui/Button/Button";

type IdFormProps = {
  action: (formData: FormData) => Promise<void>;
  id: string;
  label: string;
  variant?: "primary" | "secondary" | "danger";
  hidden?: Record<string, string>;
};

// Проста форма «одна кнопка + id» для видалення, відновлення, підтвердження
export default function IdForm({
  action,
  id,
  label,
  variant = "secondary",
  hidden,
}: IdFormProps) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />

      {hidden &&
        Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}

      <Button type="submit" variant={variant} size="sm">
        {label}
      </Button>
    </form>
  );
}
