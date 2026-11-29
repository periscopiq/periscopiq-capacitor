import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const FORBIDDEN =
  /\b(localStorage|sessionStorage|indexedDB|webkitIndexedDB|IDBDatabase|AsyncStorage|SecureStore|SecureStorage|Keychain|SharedPreferences|NSUserDefaults|UserDefaults|cookieStore|CacheStorage|StorageManager|FileManager|FileSystemWritableFileStream)\b|document\s*\.\s*cookie|caches\s*\.\s*(open|match|delete)|navigator\s*\.\s*storage|show(?:Open|Save)FilePicker\s*\(|\bgetSharedPreferences\s*\(|\bPreferences\b|@capacitor\/preferences|@capacitor\/filesystem|\bFilesystem\b|capacitor-secure-storage|openDatabase\(|\bSQLite\b|(?:from\s*|require\s*\()\s*["'](?:node:)?fs(?:\/promises)?["']|\b(?:writeFile|writeFileSync|appendFile|appendFileSync|createWriteStream)\s*\(|(?:Bun\.file|Deno\.writeFile)\s*\(/;

function scan(text) {
  return text.split("\n").flatMap((line, i) => (FORBIDDEN.test(line) ? [`${i + 1}: ${line.trim()}`] : []));
}

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory()
      ? sourceFiles(p)
      : /\.(ts|tsx|js|jsx|mjs|cjs|swift|m|mm|h|hpp|java|kt|kts|dart)$/.test(e.name)
        ? [p]
        : [];
  });
}

test("scanner detects planted persistence APIs", () => {
  for (const snippet of [
    "localStorage.setItem('k', 'v');",
    "sessionStorage.getItem('k');",
    "document.cookie = 'a=b';",
    "navigator.storage.persist();",
    "showSaveFilePicker();",
    "context.getSharedPreferences('prefs', 0);",
    "FileManager.default.createFile(atPath: path, contents: nil)",
    "import { Preferences } from '@capacitor/preferences';",
    "import AsyncStorage from '@react-native-async-storage/async-storage';",
    "import { Filesystem } from '@capacitor/filesystem';",
    "import { writeFile } from 'node:fs/promises';",
    "document.cookieStore.set({ name: 'a', value: 'b' });",
    "caches.open('cache');",
    "UserDefaults.standard.set(true, forKey: 'optedIn')",
  ]) {
    assert.equal(scan(snippet).length, 1, snippet);
  }
  assert.equal(scan("export const ok = 1;").length, 0);
});

test("production src/ uses no persistence APIs", () => {
  const hits = sourceFiles("src").flatMap((f) => scan(readFileSync(f, "utf8")).map((h) => `${f}:${h}`));
  assert.deepEqual(hits, []);
});
