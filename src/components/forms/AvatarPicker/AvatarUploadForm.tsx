"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { uploadAvatarAction } from "@/actions/profile";
import Button from "@/components/ui/Button/Button";
import type { FormState } from "@/lib/form-state";
import { MAX_AVATAR_SIZE } from "@/lib/validations/avatar";
import { useFormAction } from "@/hooks/useFormAction";
import styles from "./AvatarPicker.module.css";

const initialState: FormState = {};

// "Завантажити фото": вибір файлу, попередній перегляд і збереження
export default function AvatarUploadForm() {
  const t = useTranslations("profile");
  const te = useTranslations("errors");
  const tc = useTranslations("common");
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, formAction, pending] = useFormAction(
    uploadAvatarAction,
    initialState,
  );
  const [preview, setPreview] = useState<string | null>(null);
  const [clientError, setClientError] = useState<string | null>(null);

  // Звільняємо blob-URL, щоб не текла пам'ять
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setPreview(null);
    setClientError(null);
    if (!file) return;

    if (file.size > MAX_AVATAR_SIZE) {
      setClientError(te("fileTooLarge"));
      event.target.value = "";
      return;
    }
    setPreview(URL.createObjectURL(file));
  };

  const error = clientError ?? state.error;

  return (
    <form action={formAction} className={styles.upload}>
      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        name="avatar"
        accept="image/jpeg,image/png,image/webp"
        tabIndex={-1}
        onChange={handleChange}
      />

      {preview ? (
        <>
          <Image
            className={styles.preview}
            src={preview}
            alt={t("photoPreview")}
            width={96}
            height={96}
            unoptimized
          />

          <Button type="submit" className={styles.wide} disabled={pending}>
            {pending ? tc("loading") : t("savePhoto")}
          </Button>
        </>
      ) : (
        <Button
          type="button"
          variant="secondary"
          className={styles.wide}
          onClick={() => inputRef.current?.click()}
        >
          {t("uploadPhoto")}
        </Button>
      )}

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </form>
  );
}
