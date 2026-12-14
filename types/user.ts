export type UserRole = "user" | "admin";
export interface PublicUser { id: string; name: string; email: string; avatarUrl?: string | null; role: UserRole }
