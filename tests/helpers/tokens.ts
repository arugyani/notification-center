import { signToken } from "@/http/middleware/auth";

export const asAdmin = `Bearer ${signToken({ accountId: 0, role: "admin" })}`;
export const asMember = (accountId: number) =>
  `Bearer ${signToken({ accountId, role: "member" })}`;
