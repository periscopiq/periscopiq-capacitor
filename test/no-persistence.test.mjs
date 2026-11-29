import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const FORBIDDEN =
  /\b(localStorage|sessionStorage|indexedDB|AsyncStorage|SecureStore|Keychain|SharedPreferences|NSUserDefaults|UserDefaults)\b|document\s*\.\s*cookie|\bPreferences\b|@capacitor\/preferences|@capacitor\/filesystem|\bFilesystem\b|capacitor-secure-storage|openDatabase\(/;

function scan(text) {
  return text.split("\n").flatMap((line, i) => (FORBIDDEN.test(line) ? [`${i + 1}: ${line.trim()}`] : []));
}

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? sourceFiles(p) : /\.(ts|tsx|js|mjs)$/.test(e.name) ? [p] : [];
  });
}

test("scanner detects planted persistence APIs", () => {
  for (const snippet of [
    "localStorage.setItem('k', 'v');",
    "sessionStorage.getItem('k');",
    "document.cookie = 'a=b';",
    "import { Preferences } from '@capacitor/preferences';",
    "import AsyncStorage from '@react-native-async-storage/async-storage';",
  ]) {
    assert.equal(scan(snippet).length, 1, snippet);
  }
  assert.equal(scan("export const ok = 1;").length, 0);
});

test("production src/ uses no persistence APIs", () => {
  const hits = sourceFiles("src").flatMap((f) => scan(readFileSync(f, "utf8")).map((h) => `${f}:${h}`));
  assert.deepEqual(hits, []);
});
