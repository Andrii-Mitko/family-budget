import { z } from "zod";

// Договір між сервером і застосунком: що повертають GET-маршрути /api/v1.
//
// Файл однаковий в обох репозиторіях. Правимо його на сайті, у застосунок
// копіює scripts/api-schema.sh, а CI звіряє.
//
// Застосунок на телефонах оновлюється пізніше за сайт, тому сервер може лише
// додавати поля. Прибрати чи перейменувати поле або додати значення в z.enum
// можна тоді, коли нова версія застосунку вже стоїть у всіх.
//
// Відповідей на POST, PATCH і DELETE тут немає: застосунку важливий лише статус.

const idSchema = z.string().min(1);

/* ---------- Учасники ---------- */

export const memberRoleSchema = z.enum(["owner", "admin", "member"]);
const memberStatusSchema = z.enum(["active", "pending", "rejected"]);

// GET /me
export const currentMemberSchema = z.object({
  userId: idSchema,
  familyId: idSchema,
  displayName: z.string(),
  // "preset:cat" або URL фото
  avatar: z.string().nullable(),
  role: memberRoleSchema,
  status: memberStatusSchema,
});

export const pendingMemberSchema = z.object({
  id: idSchema,
  displayName: z.string(),
});

// GET /members/pending
export const pendingMembersSchema = z.object({
  members: z.array(pendingMemberSchema),
});

/* ---------- Головна ---------- */

const budgetOverviewSchema = z.object({
  remaining: z.number(),
  daysLeft: z.number(),
  spent: z.number(),
  spentToday: z.number(),
  // Норма на день із ранку і скільки з неї ще не витрачено
  dailyNorm: z.number(),
  leftToday: z.number(),
  // null — сьогоднішню норму не перевищено
  tomorrowNorm: z.number().nullable(),
  // Лише для старих версій застосунку
  dailyLimit: z.number(),
  // YYYY-MM-DD
  startDate: z.string(),
  endDate: z.string(),
});

// GET /home
export const homeSchema = z.object({
  overview: budgetOverviewSchema,
  pendingCount: z.number(),
});

/* ---------- Витрати ---------- */

export const pickerGroupSchema = z.object({
  id: idSchema,
  name: z.string(),
  icon: z.string().nullable(),
  // Сталий колір розділу, як у статистиці
  color: z.string().optional(),
  categories: z.array(z.object({ id: idSchema, name: z.string() })),
});

export const expenseListItemSchema = z.object({
  id: idSchema,
  categoryId: idSchema,
  categoryName: z.string(),
  amount: z.number(),
  // YYYY-MM-DD
  date: z.string(),
  comment: z.string().nullable(),
  // У найперших записах імені може не бути: краще порожній підпис, ніж закритий місяць
  authorName: z.string().default(""),
  // "14:32" — уже відформатовано сервером
  time: z.string(),
  canDelete: z.boolean(),
  canEdit: z.boolean(),
});

// GET /expenses/today
export const expensesTodaySchema = z.object({
  groups: z.array(pickerGroupSchema),
  // Скільки витрат у кожній категорії за останні 2 місяці
  categoryUses: z.record(z.string(), z.number()).optional(),
  expenses: z.array(expenseListItemSchema),
  dayTotal: z.number(),
});

const monthExpenseItemSchema = expenseListItemSchema.extend({
  groupId: idSchema.nullable(),
  icon: z.string().nullable(),
});

const monthDaySchema = z.object({
  // YYYY-MM-DD
  date: z.string(),
  // "понеділок, 7 грудня" — уже відформатовано сервером
  label: z.string(),
  total: z.number(),
  expenses: z.array(monthExpenseItemSchema),
});

// GET /expenses/month
export const monthExpensesSchema = z.object({
  // YYYY-MM
  month: z.string(),
  monthLabel: z.string(),
  monthTotal: z.number(),
  count: z.number(),
  days: z.array(monthDaySchema),
  groups: z.array(pickerGroupSchema),
  // Чому місяць лише для перегляду: закритий або змінювати може тільки власник
  readOnly: z.enum(["closed", "ownerOnly"]).nullable(),
});

/* ---------- Доходи ---------- */

export const incomeEntrySchema = z.object({
  id: idSchema,
  title: z.string(),
  // Для переносу перевитрати сума від'ємна
  amount: z.number(),
  // YYYY-MM-DD
  date: z.string(),
  comment: z.string().nullable(),
  authorName: z.string().default(""),
  canDelete: z.boolean(),
  // Перенос не редагується: суму рахує система
  canEdit: z.boolean(),
  carryover: z.enum(["surplus", "deficit"]).nullable(),
});

// GET /income
export const incomeOverviewSchema = z.object({
  entries: z.array(incomeEntrySchema),
  // Лише нові гроші, без переносу залишку
  total: z.number(),
  count: z.number(),
  // Назви з усіх разових і постійних доходів, для підказок
  suggestions: z.array(z.string()),
});

/* ---------- Налаштування ---------- */

export const settingsItemSchema = z.object({
  id: idSchema,
  title: z.string(),
  amount: z.number(),
});

// Стаття поточного місяця: ще й дата, нагадування та позначка «Сплачено»
export const budgetRowSchema = settingsItemSchema.extend({
  // Число місяця 1–31; null — дату вимкнено
  day: z.number().nullable(),
  remindApp: z.boolean(),
  remindEmail: z.boolean(),
  // YYYY-MM, за який статтю позначено сплаченою
  paidMonth: z.string().nullable(),
});

export const settingsMemberSchema = z.object({
  id: idSchema,
  displayName: z.string(),
  role: memberRoleSchema,
  status: memberStatusSchema,
});

export const settingsCategorySchema = z.object({
  id: idSchema,
  name: z.string(),
  isHidden: z.boolean(),
  // Є витрати: категорію можна лише приховати
  isUsed: z.boolean(),
});

export const settingsGroupSchema = z.object({
  id: idSchema,
  name: z.string(),
  icon: z.string().nullable(),
  isHidden: z.boolean(),
  isUsed: z.boolean(),
  categories: z.array(settingsCategorySchema),
});

// GET /settings; розділи порожні, якщо роль їх не бачить
export const settingsSchema = z.object({
  inviteCode: z.string().nullable(),
  income: z.array(budgetRowSchema),
  fixed: z.array(budgetRowSchema),
  groups: z.array(settingsGroupSchema),
  members: z.array(settingsMemberSchema),
  // Лише для глави сім'ї; null, якщо попередній місяць ще не закрито
  previous: z
    .object({
      // YYYY-MM-DD першого дня попереднього місяця
      startDate: z.string(),
      income: z.array(settingsItemSchema),
      fixed: z.array(settingsItemSchema),
    })
    .nullable(),
});

/* ---------- Статистика ---------- */

// Рядок статистики: місяць, розділ, категорія чи стаття доходу
export const statRowSchema = z.object({
  id: idSchema,
  label: z.string(),
  // Підпис під назвою: розділ категорії або "у т. ч. постійні …"
  meta: z.string().optional(),
  amount: z.number(),
});

const statisticsCategoryOptionSchema = z.object({
  id: idSchema,
  name: z.string(),
  isHidden: z.boolean(),
});

export const statisticsGroupOptionSchema = z.object({
  id: idSchema,
  name: z.string(),
  // Емодзі розділу; null — без іконки
  icon: z.string().nullable(),
  isHidden: z.boolean(),
  categories: z.array(statisticsCategoryOptionSchema),
});

export const statisticsItemOptionSchema = z.object({
  id: idSchema,
  title: z.string(),
});

// Попередній період для «▲ 12 % до попереднього»: ті самі фільтри, такий самий відрізок часу
const periodComparisonSchema = z.object({
  from: z.string(),
  to: z.string(),
  total: z.number(),
  // Суми за id рядка: розділ (витрати) чи стаття (доходи)
  rows: z.record(z.string(), z.number()),
});

const statisticsBaseSchema = z.object({
  // YYYY-MM-DD
  query: z.object({ from: z.string(), to: z.string() }),
  total: z.number(),
  count: z.number(),
  // null, якщо період коротший за місяць
  averagePerMonth: z.number().nullable(),
  months: z.array(statRowSchema),
  // null — період ще не почався
  comparison: periodComparisonSchema.nullable().optional(),
});

export const expenseStatisticsSchema = statisticsBaseSchema.extend({
  groups: z.array(statRowSchema),
  categories: z.array(statRowSchema),
  groupOptions: z.array(statisticsGroupOptionSchema),
  // Постійні витрати для фільтра
  fixedOptions: z.array(statisticsItemOptionSchema),
});

export const incomeStatisticsSchema = statisticsBaseSchema.extend({
  items: z.array(statRowSchema),
  // Постійні доходи
  options: z.array(statisticsItemOptionSchema),
  // Разові доходи за назвою
  monthOptions: z.array(statisticsItemOptionSchema),
});

// GET /statistics
export const statisticsSchema = z.object({
  expenses: expenseStatisticsSchema,
  income: incomeStatisticsSchema,
});
