// UI text helper. The UI is English only.
//
// The English text is written at each call site: t("System logs") returns it as-is, and
// placeholders use {name}: t("{count} lines", { count: 3 }) gives "3 lines". There is no
// language picker, no locale detection, no stored preference and no translation dictionary.
// t() stays the single entry point so components, module constants, toasts and non-React
// helpers keep one consistent way to build user-facing text.

export type Locale = "en";

export const DEFAULT_LOCALE: Locale = "en";

export const locale: Locale = DEFAULT_LOCALE;

if (typeof document !== "undefined") document.documentElement.lang = locale;

/** BCP 47 tag for Intl / toLocaleString calls, e.g. date.toLocaleString(intlLocale). */
export const intlLocale = "en-US";

export type TVars = Record<string, string | number>;

export function t(key: string, vars?: TVars): string {
  if (!vars) return key;
  return key.replace(/\{(\w+)\}/g, (m, name: string) => (Object.hasOwn(vars, name) ? String(vars[name]) : m));
}
