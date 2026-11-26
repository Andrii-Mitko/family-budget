import { removeAvatarAction, setPresetAvatarAction } from "@/actions/profile";
import Avatar from "@/components/ui/Avatar/Avatar";
import Button from "@/components/ui/Button/Button";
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

export default function AvatarPicker({ name, avatar }: AvatarPickerProps) {
  const keys = Object.keys(avatarPresets) as AvatarPresetKey[];

  return (
    <div className={styles.picker}>
      <Avatar name={name} src={avatar} size={88} />

      <form action={setPresetAvatarAction} className={styles.presets}>
        {keys.map((key) => (
          <button
            key={key}
            type="submit"
            name="preset"
            value={key}
            className={styles.preset}
            aria-label={avatarPresets[key].label}
            aria-pressed={avatar === toPresetValue(key)}
          >
            <Avatar name={name} src={toPresetValue(key)} size={48} />
          </button>
        ))}
      </form>

      <AvatarUploadForm />

      {avatar && (
        <form action={removeAvatarAction}>
          <Button type="submit" variant="secondary" size="sm">
            Прибрати аватар
          </Button>
        </form>
      )}
    </div>
  );
}
