"use client";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from "sonner";
import { useState, useEffect } from "react";
import { makeQueryClient } from "@/lib/query";
import { useSyncHtmlLang } from "@/lib/i18n";
import { useSyncTheme } from "@/stores/theme.store";

function LangSync() {
  useSyncHtmlLang();
  return null;
}

function ThemeSync() {
  useSyncTheme();
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => makeQueryClient());
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- known only in the browser, after the first render
  useEffect(() => setMounted(true), []);

  return (
    <QueryClientProvider client={client}>
      <LangSync />
      <ThemeSync />
      {children}
      <Toaster richColors position="top-right" />
      {mounted && process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  );
}
