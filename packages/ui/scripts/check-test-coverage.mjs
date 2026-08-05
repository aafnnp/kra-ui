/**
 * 组件测试覆盖守卫
 *
 * 校验 packages/ui/src/components 下每个组件目录都包含至少一个测试文件，
 * 防止新增组件时遗漏测试导致覆盖下降。
 *
 * 用法：
 *   node scripts/check-test-coverage.mjs
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const uiRootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const componentsDir = resolve(uiRootDir, "src/components");

/** @type {string[]} */
const componentDirs = readdirSync(componentsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const testFilePattern = /\.(test|spec)\.(ts|tsx)$/;

function hasTests(componentDir) {
  const testsDir = resolve(componentsDir, componentDir, "__tests__");
  try {
    const entries = readdirSync(testsDir);
    return entries.some((name) => testFilePattern.test(name));
  } catch {
    return false;
  }
}

const missing = componentDirs.filter((dir) => !hasTests(dir));

if (missing.length > 0) {
  for (const dir of missing) {
    console.error(`E_COMPONENT_NO_TESTS ${dir}`);
  }
  console.error(`共 ${missing.length} 个组件缺少测试，请补充 __tests__ 目录下的测试文件。`);
  process.exit(1);
}

console.log(`OK_TEST_COVERAGE ${componentDirs.length} components covered`);
process.exit(0);
