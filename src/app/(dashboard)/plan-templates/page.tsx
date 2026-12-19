"use client";

import { ClipboardList } from "lucide-react";
import { MurabbiyContentList } from "@/components/murabbiy-content-list";
import { planTemplatesApi } from "@/features/murabbiy-content/murabbiy-content.api";
import type { PlanTemplateData } from "@/lib/api-types";
import { useT } from "@/lib/i18n";

export default function PlanTemplatesPage() {
  const { t } = useT();
  return (
    <MurabbiyContentList<PlanTemplateData>
      queryKey="plan-templates"
      api={planTemplatesApi}
      basePath="/plan-templates"
      title={t("Tayyor rejalar")}
      subtitle={t("Murabbiylar bir bosishda rejaga qo'shadigan tayyor mashg'ulotlar")}
      newLabel={t("Yangi reja")}
      icon={ClipboardList}
      summary={(d) =>
        `${(d.phases?.warm?.length ?? 0) + (d.phases?.main?.length ?? 0) + (d.phases?.cool?.length ?? 0)} ${t("mashq")}`
      }
      deleteWarning={t("Murabbiylar bu rejadan qo'shgan mashg'ulotlar saqlanib qoladi. Mavsum dasturi ishlatayotgan rejani o'chirib bo'lmaydi. Vaqtincha olib qo'yish uchun yashiring.")}
    />
  );
}
