import { apiGetPaginated } from "@/lib/api";
import type { AuditLogRow } from "@/lib/api-types";

export const auditApi = {
  list: (page: number, limit: number) =>
    apiGetPaginated<AuditLogRow[]>("/admin/audit-logs", { params: { page, limit } }),
};
