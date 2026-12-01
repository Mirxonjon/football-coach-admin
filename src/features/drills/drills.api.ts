import {
  apiDelete,
  apiGet,
  apiGetPaginated,
  apiPatch,
  apiPost,
} from "@/lib/api";
import type { Drill, DrillAnimation, DrillMediaType } from "@/lib/api-types";

export type CreateDrillDto = {
  titleUz: string;
  titleRu: string;
  descriptionUz?: string | null;
  descriptionRu?: string | null;
  developsUz?: string | null;
  developsRu?: string | null;
  tipsUz?: string | null;
  tipsRu?: string | null;
  doseUz?: string | null;
  doseRu?: string | null;
  mediaType: DrillMediaType;
  isFree?: boolean;
  videoUrl?: string | null;
  thumbnailUrl?: string | null;
  animation?: DrillAnimation | null;
  ageCategoryIds?: number[];
  sortOrder?: number;
};

export type UpdateDrillDto = Partial<CreateDrillDto>;

export type DrillSortBy = "id" | "createdAt" | "sortOrder";

export type DrillListParams = {
  search?: string;
  page?: number;
  limit?: number;
  mediaType?: DrillMediaType;
  isFree?: boolean;
  ageCategoryId?: number;
  sortBy?: DrillSortBy;
  sortOrder?: "asc" | "desc";
};

function cleanDrillParams(params?: DrillListParams) {
  if (!params) return undefined;
  const out: Record<string, string | number | boolean> = {};
  if (params.search?.trim()) out.search = params.search.trim();
  if (params.page) out.page = params.page;
  if (params.limit) out.limit = params.limit;
  if (params.mediaType) out.mediaType = params.mediaType;
  if (params.isFree != null) out.isFree = params.isFree;
  if (params.ageCategoryId) out.ageCategoryId = params.ageCategoryId;
  if (params.sortBy) out.sortBy = params.sortBy;
  if (params.sortOrder) out.sortOrder = params.sortOrder;
  return Object.keys(out).length ? out : undefined;
}

export const drillsApi = {
  list: (params?: DrillListParams) =>
    apiGet<Drill[]>("/drills", { params: cleanDrillParams(params) }),

  listPaginated: (params?: DrillListParams) =>
    apiGetPaginated<Drill[]>("/drills", { params: cleanDrillParams(params) }),

  byId: (id: number) => apiGet<Drill>(`/drills/${id}`),

  create: (body: CreateDrillDto) => apiPost<Drill>("/admin/drills", body),

  update: (id: number, body: UpdateDrillDto) =>
    apiPatch<Drill>(`/admin/drills/${id}`, body),

  remove: (id: number) => apiDelete<void>(`/admin/drills/${id}`),
};
