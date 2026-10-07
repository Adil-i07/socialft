import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type ThemeMode = "system" | "light" | "dark";

const STORAGE_KEY = "fataek-theme-mode";

function applyTheme(mode: ThemeMode) {
  const root = document.documentElement;
  const resolved = mode === "system"
    ? window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
    : mode;
  root.classList.toggle("dark", resolved === "dark");
  root.dataset["themeMode"] = mode;
}

export function ThemeModeControl() {
  const [mode, setMode] = useState<ThemeMode>("system");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    const initial: ThemeMode = saved === "light" || saved === "dark" ? saved : "system";
    setMode(initial);
    applyTheme(initial);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (initial === "system") applyTheme("system");
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const cycleMode = () => {
    const next: ThemeMode = mode === "system" ? "light" : mode === "light" ? "dark" : "system";
    setMode(next);
    window.localStorage.setItem(STORAGE_KEY, next);
    applyTheme(next);
  };

  const label = mode === "system" ? "ตามระบบ" : mode === "light" ? "สว่าง" : "มืด";
  const Icon = mode === "system" ? Monitor : mode === "light" ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={cycleMode}
      className="theme-mode-control"
      aria-label={`โหมดสี: ${label} กดเพื่อเปลี่ยนโหมด`}
      title={`โหมดสี: ${label}`}
    >
      <Icon className="size-4" aria-hidden />
      <span>{label}</span>
    </button>
  );
}
