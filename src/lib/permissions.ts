export const ROLES = ["owner", "admin", "member"] as const;
export const MEMBER_STATUSES = ["pending", "active", "rejected"] as const;

export type Role = (typeof ROLES)[number];
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

// Налаштування, підтвердження заявок
export const canManageSettings = (role: Role): boolean =>
  role === "owner" || role === "admin";

// Видавати й знімати права адміна може лише глава сім’ї
export const canManageAdmins = (role: Role): boolean => role === "owner";

// Видалити чужий акаунт: глава — будь-кого, крім себе; керуючий — лише членів сім’ї
export const canRemoveMember = (actor: Role, target: Role): boolean =>
  actor === "owner"
    ? target !== "owner"
    : actor === "admin" && target === "member";

export const roleLabels: Record<Role, string> = {
  owner: "Глава сім’ї",
  admin: "Керуючий",
  member: "Член сім’ї",
};
