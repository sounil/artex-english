# UI text

The UI is English only. `t(key, vars)` from `index.ts` returns the English text written at the
call site and fills `{name}` placeholders from `vars`. It is shared by React components, module
constants, toasts and non-React helpers.

There is no language picker, no locale detection, no stored language preference and no
translation dictionary. Date and number formatting uses `intlLocale` (`en-US`).

CI keeps the built UI free of Chinese, Japanese and Korean text: `scripts/check-web-cjk.py`
scans the static export (`web/out`). Run `npm run test:i18n` and `npm run build:static` from
`web/`, then `python3 -I ../scripts/check-web-cjk.py`.
