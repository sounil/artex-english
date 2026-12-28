import ts from "typescript";

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";

// The UI is English only: t() returns its key with {placeholders} filled in, and nothing
// reads or writes a language preference or the browser language.
const sourceURL = new URL("../src/i18n/index.ts", import.meta.url);
const require = createRequire(sourceURL);
const code = ts.transpileModule(readFileSync(sourceURL, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText;

function load({ server = false, languages = ["zh-CN", "fr-FR"] } = {}) {
  const touched = [];
  const context = { exports: {}, require };
  if (!server) {
    context.document = { documentElement: { lang: "xx" } };
    context.window = {
      localStorage: {
        getItem(key) {
          touched.push(["get", key]);
          return "zh-CN";
        },
        setItem(key, value) {
          touched.push(["set", key, value]);
        },
      },
      navigator: { languages, language: languages[0] },
      location: {
        reload: () => touched.push(["reload"]),
      },
    };
  }
  vm.runInNewContext(code, context, { filename: "i18n/index.js" });
  return { api: context.exports, document: context.document, touched };
}

test("static export is English", () => {
  const { api } = load({ server: true });
  assert.equal(api.locale, "en");
  assert.equal(api.intlLocale, "en-US");
  assert.equal(api.t("Unknown {value}", { value: 3 }), "Unknown 3");
});

test("the browser language and a saved preference are ignored", () => {
  const { api, document, touched } = load();
  assert.equal(api.locale, "en");
  assert.equal(api.intlLocale, "en-US");
  assert.equal(document.documentElement.lang, "en");
  assert.equal(api.t("Language"), "Language");
  assert.deepEqual(touched, []);
});

test("there is no locale switcher", () => {
  const { api } = load();
  assert.equal(api.setLocale, undefined);
  assert.equal(api.LOCALES, undefined);
});

test("placeholders are filled and unknown or inherited ones are kept", () => {
  const { api } = load();
  assert.equal(api.t("{count} tasks", { count: 3 }), "3 tasks");
  assert.equal(api.t("Task #{id}", { id: 7 }), "Task #7");
  assert.equal(api.t("{count} tasks", Object.create({ count: 3 })), "{count} tasks");
  assert.equal(api.t("{missing} left"), "{missing} left");
  assert.equal(api.t("{a} and {b}", { a: "x" }), "x and {b}");
});
