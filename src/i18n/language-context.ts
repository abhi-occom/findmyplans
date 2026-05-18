import { createContext } from "react";
import { Lang, TKey } from "./translations";

export type Vars = Record<string, string | number | undefined | null>;

export interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TKey, vars?: Vars) => string;
}

export const LanguageContext = createContext<Ctx | null>(null);
export const LANG_STORAGE_KEY = "sw_lang";