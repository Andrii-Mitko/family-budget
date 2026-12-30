import { describe, expect, it } from "vitest";
import { registerSchema, resetPasswordSchema } from "@/lib/validations/auth";

const getPasswordErrors = (password: string): string[] | undefined => {
  const result = registerSchema.safeParse({
    mode: "create",
    familyName: "Коваль",
    displayName: "Олена",
    email: "olena@test.local",
    password,
  });

  return result.error?.issues.map((issue) => issue.message);
};

describe("Новий пароль", () => {
  it.each(["12345678", "QWERTY123", "Пароль123", " password "])(
    "«%s» надто простий",
    (password) => {
      expect(getPasswordErrors(password)).toEqual([
        "validation.passwordTooCommon",
      ]);
    },
  );

  it("короткий — лише про довжину", () => {
    expect(getPasswordErrors("qwerty")).toEqual(["validation.passwordMin"]);
  });

  it("звичайний проходить", () => {
    expect(getPasswordErrors("зелений-чайник-7")).toBeUndefined();
  });

  it("правило діє й у відновленні пароля", () => {
    const result = resetPasswordSchema.safeParse({
      token: "t",
      password: "11111111",
      confirmPassword: "11111111",
    });

    expect(result.success).toBe(false);
  });
});
