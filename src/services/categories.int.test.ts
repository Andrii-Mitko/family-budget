import { beforeAll, describe, expect, it } from "vitest";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import {
  addCategory,
  removeCategory,
  removeGroup,
  renameCategory,
  restoreCategory,
  restoreGroup,
  updateGroup,
} from "@/services/categories";
import { createFamily, type TestFamily } from "@/test/factories";

let a: TestFamily;
let b: TestFamily;

const findGroup = (id: string) => CategoryGroup.findById(id).lean();
const findCategory = (id: string) => Category.findById(id).lean();

beforeAll(async () => {
  a = await createFamily("Сім'я А");
  b = await createFamily("Сім'я Б");
});

describe("Розділи й категорії: ізоляція сімей", () => {
  it("не змінює, не видаляє й не відновлює розділ іншої сім'ї", async () => {
    const notFound = { ok: false, code: "notFound" };

    expect(
      await updateGroup(a.admin, b.groupId, { name: "Чуже", icon: undefined }),
    ).toEqual(notFound);
    expect(await removeGroup(a.admin, b.groupId)).toEqual(notFound);
    expect(await restoreGroup(a.admin, b.groupId)).toEqual(notFound);

    const group = await findGroup(b.groupId);
    expect(group?.name).toBe("Продукти");
    expect(group?.isHidden).toBe(false);
  });

  it("не додає категорію в розділ іншої сім'ї", async () => {
    const result = await addCategory(a.admin, {
      groupId: b.groupId,
      name: "Підкинута",
    });

    expect(result).toEqual({ ok: false, code: "groupNotFound" });
    expect(await Category.exists({ name: "Підкинута" })).toBeNull();
  });

  it("не перейменовує, не видаляє й не відновлює категорію іншої сім'ї", async () => {
    const notFound = { ok: false, code: "notFound" };

    expect(await renameCategory(a.admin, b.categoryId, "Чуже")).toEqual(
      notFound,
    );
    expect(await removeCategory(a.admin, b.categoryId)).toEqual(notFound);
    expect(await restoreCategory(a.admin, b.categoryId)).toEqual(notFound);

    const category = await findCategory(b.categoryId);
    expect(category?.name).toBe("Овочі");
    expect(category?.isHidden).toBe(false);
  });

  it("видалення свого розділу не зачіпає іншу сім'ю", async () => {
    const result = await removeGroup(a.admin, a.groupId);

    expect(result).toEqual({ ok: true, id: a.groupId, hidden: false });
    expect(await findGroup(a.groupId)).toBeNull();
    expect(await findGroup(b.groupId)).not.toBeNull();
    expect(await findCategory(b.categoryId)).not.toBeNull();
  });
});
