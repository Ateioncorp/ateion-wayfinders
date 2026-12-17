// Runs after Claude edits a file: formats it, then lints it. Silent unless ESLint finds a real problem.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const file = JSON.parse(readFileSync(0, "utf8")).tool_input?.file_path;
if (!file || !existsSync(file)) process.exit(0);

const [pkg] = path.relative(root, file).split(path.sep);
const bin = (name) => path.join(root, pkg, "node_modules/.bin", name);
if (!["backend", "client"].includes(pkg) || !existsSync(bin("prettier"))) process.exit(0);

const run = (name, ...args) =>
  spawnSync(bin(name), [...args, file], { cwd: path.join(root, pkg), encoding: "utf8" });

if (/\.(ts|tsx|js|mjs|json|css|md)$/.test(file)) {
  run("prettier", "--write", "--ignore-path", path.join(root, ".prettierignore"), "--log-level", "silent");
}
if (/\.(ts|tsx)$/.test(file) && existsSync(bin("eslint"))) {
  const result = run("eslint", "--fix", "--quiet", "--no-warn-ignored");
  if (result.status !== 0) {
    console.error(result.stdout || result.stderr);
    process.exit(2); // shows the problem to Claude
  }
}
