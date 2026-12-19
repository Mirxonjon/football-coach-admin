import {
  apiDelete,
  apiGet,
  apiGetPaginated,
  apiPatch,
  apiPost,
} from "@/lib/api";
import type {
  Drill,
  DrillAnimation,
  DrillBenefit,
  DrillDiagram,
  DrillMediaType,
  PfAnimation,
  TextPair,
} from "@/lib/api-types";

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
  animation?: DrillAnimation | PfAnimation | null;
  ageCategoryIds?: number[];
  sortOrder?: number;
  diagram?: DrillDiagram | null;
  bookKey?: string | null;
  points?: TextPair[] | null;
  benefit?: DrillBenefit | null;
  isActive?: boolean;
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
  /** admin list only: true = active, false = hidden */
  isActive?: boolean;
  all?: boolean;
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
  if (params.isActive != null) out.isActive = params.isActive;
  if (params.all) out.all = true;
  if (params.sortBy) out.sortBy = params.sortBy;
  if (params.sortOrder) out.sortOrder = params.sortOrder;
  return Object.keys(out).length ? out : undefined;
}

export const drillsApi = {
  // admin routes: hidden drills included, full payload
  list: (params?: DrillListParams) =>
    apiGet<Drill[]>("/admin/drills", { params: cleanDrillParams({ ...params, all: true }) }),

  listPaginated: (params?: DrillListParams) =>
    apiGetPaginated<Drill[]>("/admin/drills", { params: cleanDrillParams(params) }),

  byId: (id: number) => apiGet<Drill>(`/admin/drills/${id}`),

  /** Active drills without the animation payload — for pickers (ready plans). */
  brief: () => apiGet<Drill[]>("/drills", { params: { all: true } }),

  create: (body: CreateDrillDto) => apiPost<Drill>("/admin/drills", body),

  update: (id: number, body: UpdateDrillDto) =>
    apiPatch<Drill>(`/admin/drills/${id}`, body),

  remove: (id: number) => apiDelete<void>(`/admin/drills/${id}`),
};
