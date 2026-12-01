import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";
import type {
  BilimAll,
  BilimPrincipleRow,
  BilimSourceRow,
  BilimStageRow,
  CoachingTipRow,
  Loc,
  StageData,
} from "@/lib/api-types";

export type TipDto = {
  category: string;
  sourceKey?: string | null;
  titleUz: string;
  titleRu: string;
  bodyUz: string;
  bodyRu: string;
  cues?: Loc[];
  sortOrder?: number;
  isActive?: boolean;
};

export type StageDto = {
  ages: string;
  titleUz: string;
  titleRu: string;
  goalUz: string;
  goalRu: string;
  data: StageData;
  sortOrder?: number;
  isActive?: boolean;
};

export type PrincipleDto = {
  titleUz: string;
  titleRu: string;
  ideaUz: string;
  ideaRu: string;
  tips?: Loc[];
  sources?: string[];
  sortOrder?: number;
  isActive?: boolean;
};

export type SourceDto = {
  key: string;
  title: string;
  author: string;
  sortOrder?: number;
};

export const bilimApi = {
  all: () => apiGet<BilimAll>("/admin/bilim"),

  createTip: (dto: TipDto) => apiPost<CoachingTipRow>("/admin/bilim/tips", dto),
  updateTip: (id: number, dto: Partial<TipDto>) =>
    apiPatch<CoachingTipRow>(`/admin/bilim/tips/${id}`, dto),
  deleteTip: (id: number) => apiDelete(`/admin/bilim/tips/${id}`),

  createStage: (dto: StageDto) => apiPost<BilimStageRow>("/admin/bilim/stages", dto),
  updateStage: (id: number, dto: Partial<StageDto>) =>
    apiPatch<BilimStageRow>(`/admin/bilim/stages/${id}`, dto),
  deleteStage: (id: number) => apiDelete(`/admin/bilim/stages/${id}`),

  createPrinciple: (dto: PrincipleDto) =>
    apiPost<BilimPrincipleRow>("/admin/bilim/principles", dto),
  updatePrinciple: (id: number, dto: Partial<PrincipleDto>) =>
    apiPatch<BilimPrincipleRow>(`/admin/bilim/principles/${id}`, dto),
  deletePrinciple: (id: number) => apiDelete(`/admin/bilim/principles/${id}`),

  createSource: (dto: SourceDto) => apiPost<BilimSourceRow>("/admin/bilim/sources", dto),
  updateSource: (id: number, dto: Partial<SourceDto>) =>
    apiPatch<BilimSourceRow>(`/admin/bilim/sources/${id}`, dto),
  deleteSource: (id: number) => apiDelete(`/admin/bilim/sources/${id}`),
};
