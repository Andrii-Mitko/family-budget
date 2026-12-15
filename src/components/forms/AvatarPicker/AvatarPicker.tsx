import { getTranslations } from "next-intl/server";
import { removeAvatarAction, setPresetAvatarAction } from "@/actions/profile";
import Avatar from "@/components/ui/Avatar/Avatar";
import {
  avatarPresets,
  toPresetValue,
  type AvatarPresetKey,
} from "@/lib/avatar-presets";
import AvatarUploadForm from "./AvatarUploadForm";
import styles from "./AvatarPicker.module.css";

type AvatarPickerProps = {
  name: string;
  avatar?: string | null;
};

// Як картка "Аватар" у застосунку: готові картинки, своє фото, "Прибрати"
export default async function AvatarPicker({
  name,
  avatar,
}: AvatarPickerProps) {
  const t = await getTranslations("profile");
  const keys = Object.keys(avatarPresets) as AvatarPresetKey[];

  return (
    <div className={styles.picker}>
      <form action={setPresetAvatarAction} className={styles.presets}>
        {keys.map((key) => (
          <button
            key={key}
            type="submit"
            name="preset"
            value={key}
            className={styles.preset}
            aria-label={t(`avatars.${key}`)}
            aria-pressed={avatar === toPresetValue(key)}
          >
            <Avatar name={name} src={toPresetValue(key)} size={44} />
          </button>
        ))}
      </form>

      <AvatarUploadForm />

      {avatar && (
        <form action={removeAvatarAction} className={styles.remove}>
          <button type="submit" className={styles.link}>
            {t("removeAvatar")}
          </button>
        </form>
      )}
    </div>
  );
}
