"use client";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { setFmtLang } from "./fmt";
import { en } from "./locales/en";
import { vi, type MessageKey } from "./locales/vi";

/** Tùy chọn hiển thị của từng trình duyệt: ngôn ngữ (vi/en) và giao diện (sáng/tối/theo hệ thống). Lưu ở localStorage. */
export type Lang = "vi" | "en";
export type Theme = "light" | "dark" | "system";
export type LocalizedText = readonly [vi: string, en: string];
type MessageArg = string | number | null | undefined;
export type Translate = (key: MessageKey, ...args: MessageArg[]) => string;
const catalogs = { vi, en };
export function textFor(lang: Lang, key: MessageKey, ...args: MessageArg[]) {
  return catalogs[lang][key].replace(/\{(\d+)\}/g, (_, i: string) => String(args[Number(i)] ?? ""));
}

export function message(key: MessageKey, ...args: MessageArg[]): LocalizedText {
  return [textFor("vi", key, ...args), textFor("en", key, ...args)];
}

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  tr: (vi: string, en: string) => string;
  translate: Translate;
  theme: Theme;
  setTheme: (t: Theme) => void;
};
const I18n = createContext<Ctx>({ lang: "vi", setLang: () => {}, tr: (vi) => vi, translate: (key, ...args) => textFor("vi", key, ...args), theme: "system", setTheme: () => {} });

export const LANG_KEY = "glp-lang";
export const THEME_KEY = "glp-theme";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, v: string) {
  try {
    localStorage.setItem(key, v);
  } catch {}
}

/** Đặt data-theme trên <html>; CSS đổi bảng màu theo thuộc tính này. */
export function applyTheme(t: Theme) {
  const dark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("vi");
  const [theme, setThemeState] = useState<Theme>("system");
  const languageScroll = useRef<{ left: number; top: number } | null>(null);
  useEffect(() => {
    const l = read(LANG_KEY);
    if (l === "en" || l === "vi") setLangState(l);
    const t = read(THEME_KEY);
    if (t === "light" || t === "dark" || t === "system") setThemeState(t);
  }, []);
  setFmtLang(lang); // định dạng số/ngày đi theo ngôn ngữ ngay trong lần render này
  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    const position = languageScroll.current;
    languageScroll.current = null;
    if (position) window.scrollTo({ ...position, behavior: "instant" });
  }, [lang]);
  useEffect(() => {
    applyTheme(theme);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyTheme("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [theme]);
  const setLang = useCallback((l: Lang) => {
    if (l === lang) return;
    languageScroll.current = { left: window.scrollX, top: window.scrollY };
    setLangState(l);
    write(LANG_KEY, l);
  }, [lang]);
  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    write(THEME_KEY, t);
  }, []);
  const value = useMemo<Ctx>(() => ({
    lang, setLang, tr: (vi, en) => (lang === "vi" ? vi : en),
    translate: (key, ...args) => textFor(lang, key, ...args), theme, setTheme,
  }), [lang, setLang, theme, setTheme]);
  return <I18n.Provider value={value}>
    <title>{lang === "vi" ? "LogisTrust · Vận tải xanh" : "LogisTrust · Green logistics"}</title>
    <meta name="description" content={lang === "vi" ? "Đội xe, phát thải GLEC/ISO 14083, chất lượng dữ liệu và tài trợ đội xe xanh." :
      "Fleet data, GLEC/ISO 14083 emissions, data quality and green fleet financing."} />
    {children}
  </I18n.Provider>;
}

export const useI18n = () => useContext(I18n);

/** Chạy trước khi trang vẽ để không nháy nền sáng khi đang dùng giao diện tối. */
export const THEME_BOOT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}")||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";var l=localStorage.getItem("${LANG_KEY}");if(l)document.documentElement.lang=l}catch(e){}})();`;
