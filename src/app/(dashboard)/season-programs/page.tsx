"use client";

import { CalendarRange } from "lucide-react";
import { MurabbiyContentList } from "@/components/murabbiy-content-list";
import { seasonProgramsApi } from "@/features/murabbiy-content/murabbiy-content.api";
import type { SeasonProgramData } from "@/lib/api-types";
import { useT } from "@/lib/i18n";

export default function SeasonProgramsPage() {
  const { t } = useT();
  return (
    <MurabbiyContentList<SeasonProgramData>
      queryKey="season-programs"
      api={seasonProgramsApi}
      basePath="/season-programs"
      title={t("Mavsum dasturlari")}
      subtitle={t("Taqvimdagi kitoblar asosidagi yillik dasturlar")}
      newLabel={t("Yangi dastur")}
      icon={CalendarRange}
      summary={(d) => `${d.units?.length ?? 0} ${t("bosqich")}`}
      deleteWarning={t("Murabbiylarning shu dasturdan tuzilgan mavsum rejalari Taqvimda ochilmay qoladi — yashirilganda ham, o'chirilganda ham. Yashirilgan dasturni qayta yoqish mumkin, o'chirilganini esa qaytarib bo'lmaydi.")}
    />
  );
}
