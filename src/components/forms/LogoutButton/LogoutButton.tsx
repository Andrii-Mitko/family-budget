import { getTranslations } from "next-intl/server";
import { logoutAction } from "@/actions/auth";
import Button from "@/components/ui/Button/Button";

export default async function LogoutButton() {
  const t = await getTranslations("account");

  return (
    <form action={logoutAction}>
      <Button type="submit" variant="secondary">
        {t("logout")}
      </Button>
    </form>
  );
}
