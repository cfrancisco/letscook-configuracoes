// Checks every file in configuracoes/ with the same rules as the page and the game.
// With --publish <folder>, also copies them there and writes lista.json, which the page reads.
// Usage: node scripts/check.mjs [--publish _site/configuracoes]
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { check, nameOf, parse, toCode } from "../site/protocol.js";

/** Problems of one file, as text. */
export function checkFile(fileName, text) {
  let config;
  try {
    config = parse(text);
  } catch (error) {
    return [error.message];
  }
  const problems = check(config).problems.map((problem) => problem.label + " (" + problem.path + "): " + problem.message);
  if (problems.length) return problems;
  if (config.studyCode !== toCode(config.studyCode)) {
    return ["Nome da configuração (studyCode): use só letras minúsculas sem acento, números e hífen, como " +
      (toCode(config.studyCode) || "adriana")];
  }
  const expected = nameOf(config) + ".json";
  return fileName === expected ? [] : ["o nome do arquivo precisa ser " + expected + ", igual ao que está dentro dele"];
}

function main(args) {
  const folder = "configuracoes";
  const files = readdirSync(folder).filter((name) => !name.startsWith(".")).sort();
  const list = [];
  let failed = 0;
  for (const name of files) {
    const text = readFileSync(join(folder, name), "utf8");
    const problems = checkFile(name, text);
    if (problems.length === 0) {
      const { studyCode, configVersion } = JSON.parse(text);
      list.push({ name: name.replace(/\.json$/, ""), studyCode, configVersion });
      console.log("ok   " + name);
      continue;
    }
    failed++;
    for (const problem of problems) {
      console.log("erro " + name + ": " + problem);
      if (process.env.GITHUB_ACTIONS) console.log("::error file=" + folder + "/" + name + "::" + problem.replaceAll("\n", " "));
    }
  }
  if (failed) {
    console.log("\nNada foi publicado. Arquivos com problema: " + failed);
    process.exitCode = 1;
    return;
  }

  const target = args[args.indexOf("--publish") + 1];
  if (!args.includes("--publish")) return;
  mkdirSync(target, { recursive: true });
  for (const name of files) copyFileSync(join(folder, name), join(target, name));
  list.sort((a, b) => a.studyCode.localeCompare(b.studyCode) || a.configVersion - b.configVersion);
  writeFileSync(join(target, "lista.json"), JSON.stringify(list));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
