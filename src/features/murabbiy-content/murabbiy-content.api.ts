import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";
import type {
  PlanTemplateData,
  PlanTemplateRow,
  SeasonProgramData,
  SeasonProgramRow,
} from "@/lib/api-types";

export type MurabbiyContentDto<D> = {
  key: string;
  ages: string;
  data: D;
  isFree?: boolean;
  isActive?: boolean;
  sortOrder?: number;
};

function crud<D, R>(path: "plan-templates" | "season-programs") {
  return {
    /** all rows incl. hidden ones, full data (admin) */
    list: () => apiGet<R[]>(`/admin/${path}`),
    create: (body: MurabbiyContentDto<D>) => apiPost<R>(`/admin/${path}`, body),
    update: (id: number, body: Partial<MurabbiyContentDto<D>>) =>
      apiPatch<R>(`/admin/${path}/${id}`, body),
    remove: (id: number) => apiDelete<void>(`/admin/${path}/${id}`),
  };
}

export const planTemplatesApi = crud<PlanTemplateData, PlanTemplateRow>("plan-templates");
export const seasonProgramsApi = crud<SeasonProgramData, SeasonProgramRow>("season-programs");
