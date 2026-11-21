import { logoutAction } from "@/actions/auth";
import Button from "@/components/ui/Button/Button";

export default function LogoutButton() {
  return (
    <form action={logoutAction}>
      <Button type="submit" variant="secondary">
        Вийти
      </Button>
    </form>
  );
}
