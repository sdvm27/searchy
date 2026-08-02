"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export type BannerTone = "success" | "error" | "warning" | "info";

type BannerState = {
  message: string;
  tone: BannerTone;
  id: number;
};

type BannerContextValue = {
  showBanner: (message: string, tone?: BannerTone) => void;
};

const BannerContext = createContext<BannerContextValue | null>(null);

const toneStyles: Record<BannerTone, string> = {
  success: "bg-stone-900 text-white border-stone-700",
  error: "bg-red-950 text-red-50 border-red-800",
  warning: "bg-amber-100 text-amber-950 border-amber-300",
  info: "bg-white text-stone-900 border-stone-200 shadow-lg",
};

export function BottomBannerProvider({ children }: { children: React.ReactNode }) {
  const [banner, setBanner] = useState<BannerState | null>(null);
  const [visible, setVisible] = useState(false);

  const showBanner = useCallback((message: string, tone: BannerTone = "info") => {
    setBanner({ message, tone, id: Date.now() });
    setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible || !banner) return;
    const t = window.setTimeout(() => setVisible(false), 4500);
    return () => window.clearTimeout(t);
  }, [banner, visible]);

  useEffect(() => {
    if (!visible && banner) {
      const t = window.setTimeout(() => setBanner(null), 320);
      return () => window.clearTimeout(t);
    }
  }, [visible, banner]);

  return (
    <BannerContext.Provider value={{ showBanner }}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 pb-6"
        aria-live="polite"
      >
        {banner && (
          <div
            role="status"
            className={cn(
              "pointer-events-auto flex max-w-lg items-start gap-3 rounded-2xl border px-4 py-3 text-sm font-medium transition-all duration-300 ease-out",
              toneStyles[banner.tone],
              visible
                ? "translate-y-0 opacity-100 scale-100"
                : "translate-y-8 opacity-0 scale-95",
            )}
          >
            <p className="flex-1 leading-snug">{banner.message}</p>
            <button
              type="button"
              className="shrink-0 rounded-full p-1 opacity-70 transition-opacity hover:opacity-100"
              onClick={() => setVisible(false)}
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </BannerContext.Provider>
  );
}

export function useBottomBanner() {
  const ctx = useContext(BannerContext);
  if (!ctx) {
    throw new Error("useBottomBanner must be used within BottomBannerProvider");
  }
  return ctx;
}
