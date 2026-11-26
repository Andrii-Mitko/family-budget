"use client";

import { useActionState, useEffect, useState, type ChangeEvent } from "react";
import { uploadAvatarAction } from "@/actions/profile";
import Button from "@/components/ui/Button/Button";
import type { FormState } from "@/lib/form-state";
import { MAX_AVATAR_SIZE } from "@/lib/validations/avatar";
import styles from "./AvatarPicker.module.css";
import Image from "next/image";

const initialState: FormState = {};

export default function AvatarUploadForm() {
  const [state, formAction, pending] = useActionState(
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
      setClientError("Файл більший за 4 МБ");
      event.target.value = "";
      return;
    }
    setPreview(URL.createObjectURL(file));
  };

  const error = clientError ?? state.error;

  return (
    <form action={formAction} className={styles.upload}>
      <label className={styles.fileLabel}>
        Завантажити своє фото
        <input
          className={styles.fileInput}
          type="file"
          name="avatar"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleChange}
        />
      </label>

      {preview && (
        <Image
          className={styles.preview}
          src={preview}
          alt="Попередній перегляд"
          width={96}
          height={96}
          unoptimized
        />
      )}

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      <Button type="submit" variant="primary" disabled={pending || !preview}>
        {pending ? "Завантаження..." : "Зберегти фото"}
      </Button>
    </form>
  );
}
