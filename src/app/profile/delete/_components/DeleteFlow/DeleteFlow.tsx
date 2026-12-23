"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";
import { deleteAccountAction, removeMemberAction } from "@/actions/account";
import Button from "@/components/ui/Button/Button";
import Sheet from "@/components/ui/Sheet/Sheet";
import type { FormState } from "@/lib/form-state";
import { useFormAction } from "@/hooks/useFormAction";
import styles from "./DeleteFlow.module.css";

type Candidate = { id: string; name: string; hint: string };

type DeleteFlowProps = {
  isOwner: boolean;
  // Глава й керуючі можуть видаляти інших
  canManage: boolean;
  candidates: Candidate[];
};

// self — свій акаунт (у глави — уся сім'я), other — акаунт іншого учасника
type Mode = "self" | "other";

const initialState: FormState = {};

const toList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

type RadioRowProps = {
  name: string;
  title: string;
  hint?: string;
  checked: boolean;
  onSelect: () => void;
};

function RadioRow({ name, title, hint, checked, onSelect }: RadioRowProps) {
  return (
    <label className={styles.option}>
      <input
        type="radio"
        name={name}
        className={styles.radio}
        checked={checked}
        onChange={onSelect}
      />
      <span className={styles.optionText}>
        <span className={styles.optionTitle}>{title}</span>
        {hint && <span className={styles.optionHint}>{hint}</span>}
      </span>
    </label>
  );
}

// Видалення в чотири бар'єри, як у застосунку: галочка, слово-підтвердження,
// пароль (його перевіряє сервер, з лімітом спроб) і останнє вікно з попередженням
export default function DeleteFlow({
  isOwner,
  canManage,
  candidates,
}: DeleteFlowProps) {
  const t = useTranslations("profile");
  const tf = useTranslations("profile.deleteFlow");
  const tc = useTranslations("common");
  const formRef = useRef<HTMLFormElement>(null);

  const [mode, setMode] = useState<Mode>("self");
  const [target, setTarget] = useState<Candidate | null>(null);
  const [isUnderstood, setIsUnderstood] = useState(false);
  const [word, setWord] = useState("");
  const [password, setPassword] = useState("");
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [deletedName, setDeletedName] = useState<string | null>(null);

  // Нова ціль — нова згода: галочку й слово треба підтвердити ще раз
  const resetSteps = () => {
    setIsUnderstood(false);
    setWord("");
  };

  const [selfState, selfAction, isSelfPending] = useFormAction(
    deleteAccountAction,
    initialState,
    "unknown",
  );
  const [otherState, otherAction, isOtherPending] = useFormAction(
    async (prevState: FormState, formData: FormData): Promise<FormState> => {
      const result = await removeMemberAction(prevState, formData);

      if (result.success) {
        const id = formData.get("id");
        setDeletedName(
          candidates.find((member) => member.id === id)?.name ?? null,
        );
        setTarget(null);
        setPassword("");
        resetSteps();
      }

      return result;
    },
    initialState,
    "unknown",
  );

  const isOther = mode === "other";
  const confirmWord = tf("confirmWord");
  const selfTitle = isOwner ? t("deleteFamily") : t("deleteAccount");
  const isWordCorrect = word.trim() === confirmWord;
  const isReady =
    isUnderstood &&
    isWordCorrect &&
    password.length > 0 &&
    (!isOther || target !== null);
  const isPending = isSelfPending || isOtherPending;
  const error = isOther ? otherState.error : selfState.error;
  const showSteps = !isOther || target !== null;

  const selectMode = (next: Mode) => {
    setMode(next);
    setTarget(null);
    setDeletedName(null);
    resetSteps();
  };

  const selectTarget = (member: Candidate) => {
    setTarget(member);
    setDeletedName(null);
    resetSteps();
  };

  const confirm = () => {
    setIsConfirmOpen(false);
    formRef.current?.requestSubmit();
  };

  const warningTitle =
    isOther && target
      ? tf("otherTitle", { name: target.name })
      : isOwner
        ? tf("ownerTitle")
        : tf("memberTitle");
  const warningItems =
    isOther && target
      ? toList(tf.raw("otherItems")).map((item) =>
          item.replace("{name}", target.name),
        )
      : toList(tf.raw(isOwner ? "ownerItems" : "memberItems"));
  const warningNote =
    isOther && target ? tf("otherKeeps") : isOwner ? null : tf("memberKeeps");

  const buttonLabel =
    isOther && target
      ? tf("otherButton", { name: target.name })
      : tf("forever", { title: selfTitle });
  const finalTitle =
    isOther && target
      ? tf("otherFinalTitle", { name: target.name })
      : `${selfTitle}?`;
  const finalText =
    isOther && target
      ? tf("otherFinal", { name: target.name })
      : isOwner
        ? tf("finalOwner")
        : tf("finalMember");

  return (
    <div className={styles.flow}>
      {deletedName && (
        <p className={styles.success} role="status">
          {tf("otherDeleted", { name: deletedName })}
        </p>
      )}

      {canManage && (
        <fieldset className={styles.step}>
          <legend className={styles.stepTitle}>{tf("chooseTitle")}</legend>
          <RadioRow
            name="mode"
            title={isOwner ? tf("modeFamily") : tf("modeSelf")}
            hint={isOwner ? tf("modeFamilyHint") : tf("modeSelfHint")}
            checked={mode === "self"}
            onSelect={() => selectMode("self")}
          />
          <RadioRow
            name="mode"
            title={tf("modeOther")}
            hint={isOwner ? tf("modeOtherHintOwner") : tf("modeOtherHintAdmin")}
            checked={isOther}
            onSelect={() => selectMode("other")}
          />
        </fieldset>
      )}

      {isOther && (
        <fieldset className={styles.step}>
          <legend className={styles.stepTitle}>{tf("chooseMember")}</legend>
          {candidates.length === 0 && (
            <p className={styles.hint}>{tf("noMembers")}</p>
          )}
          {candidates.map((member) => (
            <RadioRow
              key={member.id}
              name="member"
              title={member.name}
              hint={member.hint}
              checked={target?.id === member.id}
              onSelect={() => selectTarget(member)}
            />
          ))}
        </fieldset>
      )}

      {showSteps && (
        <>
          <section className={styles.warning}>
            <h2 className={styles.warningTitle}>
              <TriangleAlert size={18} strokeWidth={1.75} aria-hidden="true" />
              {warningTitle}
            </h2>
            <ul className={styles.warningList}>
              {warningItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {warningNote && <p className={styles.warningNote}>{warningNote}</p>}
            <p className={styles.warningStrong}>{tf("irreversible")}</p>
          </section>

          {!isOther && (
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>{tf("exportTitle")}</h2>
              <p className={styles.hint}>{tf("exportHint")}</p>
              <a href="/api/export" download className={styles.export}>
                {tf("exportButton")}
              </a>
            </section>
          )}

          <form
            ref={formRef}
            action={isOther ? otherAction : selfAction}
            className={styles.card}
          >
            {isOther && target && (
              <input type="hidden" name="id" value={target.id} />
            )}

            <div className={styles.field}>
              <p className={styles.stepTitle}>{tf("understandStep")}</p>
              <label className={styles.check}>
                <input
                  type="checkbox"
                  checked={isUnderstood}
                  onChange={(event) => setIsUnderstood(event.target.checked)}
                />
                <span>{tf("understand")}</span>
              </label>
            </div>

            <div className={styles.field}>
              <label className={styles.stepTitle} htmlFor="delete-word">
                {tf("wordStep", { word: confirmWord })}
              </label>
              <input
                id="delete-word"
                className={styles.input}
                value={word}
                onChange={(event) => setWord(event.target.value)}
                placeholder={confirmWord}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
              />
              {word.length > 0 && !isWordCorrect && (
                <p className={styles.hint}>
                  {tf("wordMismatch", { word: confirmWord })}
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label className={styles.stepTitle} htmlFor="delete-password">
                {tf("passwordStep")}
              </label>
              <input
                id="delete-password"
                className={styles.input}
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder={tf("passwordPlaceholder")}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>

            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}

            {!isReady && <p className={styles.hint}>{tf("disabledHint")}</p>}

            <Button
              type="button"
              variant="danger"
              disabled={!isReady || isPending}
              onClick={() => setIsConfirmOpen(true)}
            >
              {isPending ? tc("loading") : buttonLabel}
            </Button>
          </form>
        </>
      )}

      <Sheet
        open={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        title={finalTitle}
        closeLabel={tc("close")}
        hint={finalText}
      >
        <div className={styles.confirm}>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setIsConfirmOpen(false)}
          >
            {tc("cancel")}
          </Button>
          <Button type="button" variant="danger" onClick={confirm}>
            {isOther ? tc("delete") : selfTitle}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
