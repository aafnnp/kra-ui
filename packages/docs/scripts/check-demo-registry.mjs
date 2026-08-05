import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const docsRootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const docsContentDir = resolve(docsRootDir, "src/content/docs");
// demo 注册表已下沉到共享包 packages/demos
const registryFilePath = resolve(docsRootDir, "../demos/src/registry.ts");
const migrationMapPath = resolve(
  docsRootDir,
  "../../docs/superpowers/specs/2026-03-27-docs-migration-map.md",
);
const batchAComponentSlugs = ["accordion", "alert", "avatar", "badge", "button"];

/**
 * 递归收集目录下所有 mdx 文件
 * @param {string} rootDir
 * @returns {string[]}
 */
function collectMdxFiles(rootDir) {
  const stack = [rootDir];
  const files = [];

  while (stack.length > 0) {
    const currentDir = stack.pop();
    if (!currentDir) {
      continue;
    }

    const entries = readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const absolutePath = join(currentDir, entry.name);
      if (entry.isDirectory()) {
        stack.push(absolutePath);
        continue;
      }
      if (extname(entry.name) === ".mdx") {
        files.push(absolutePath);
      }
    }
  }

  return files;
}

/**
 * 从 demoRegistry 对象字面量中提取真实 key，避免匹配源码字符串导致误判
 * @param {string} sourceText
 * @returns {Set<string>}
 */
function collectRegistryKeysFromAst(sourceText) {
  const sourceFile = ts.createSourceFile(
    "registry.ts",
    sourceText,
    ts.ScriptTarget.ESNext,
    true,
    ts.ScriptKind.TS,
  );

  const ids = new Set();

  /**
   * @param {import("typescript").Node} node
   */
  function walk(node) {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === "demoRegistry" &&
      node.initializer &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      for (const prop of node.initializer.properties) {
        if (!ts.isPropertyAssignment(prop)) {
          continue;
        }
        const key = prop.name;
        if (ts.isStringLiteral(key) || ts.isNoSubstitutionTemplateLiteral(key)) {
          ids.add(key.text);
        }
      }
    }
    ts.forEachChild(node, walk);
  }

  walk(sourceFile);
  return ids;
}

/**
 * 收集仍为占位符的 demo source（例如 "// xxx 示例源码待补充"）
 * @param {string} sourceText
 * @returns {Set<string>}
 */
function collectPlaceholderSourcesFromAst(sourceText) {
  const sourceFile = ts.createSourceFile(
    "registry.ts",
    sourceText,
    ts.ScriptTarget.ESNext,
    true,
    ts.ScriptKind.TS,
  );

  const placeholders = new Set();
  const placeholderPattern = /待补充|TODO|待完善/;

  /**
   * @param {import("typescript").Node} node
   */
  function walk(node) {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === "demoRegistry" &&
      node.initializer &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      for (const prop of node.initializer.properties) {
        if (!ts.isPropertyAssignment(prop) || !ts.isIdentifier(prop.name)) {
          continue;
        }
        if (prop.name.text !== "source" || !ts.isStringLiteral(prop.initializer)) {
          continue;
        }
        if (placeholderPattern.test(prop.initializer.text)) {
          placeholders.add(prop.initializer.text);
        }
      }
    }
    ts.forEachChild(node, walk);
  }

  walk(sourceFile);
  return placeholders;
}

const registrySource = readFileSync(registryFilePath, "utf8");
const registeredIds = collectRegistryKeysFromAst(registrySource);

const demoBlockIdPattern = /<DemoBlock[^>]*\sid=(?:"([^"]+)"|'([^']+)')[^>]*\/?>/g;
const mdxFiles = collectMdxFiles(docsContentDir);
const missingIds = new Set();

for (const mdxFilePath of mdxFiles) {
  const content = readFileSync(mdxFilePath, "utf8");
  for (const match of content.matchAll(demoBlockIdPattern)) {
    const demoId = (match[1] ?? match[2] ?? "").trim();
    if (!demoId || registeredIds.has(demoId)) {
      continue;
    }
    missingIds.add(demoId);
  }
}

if (missingIds.size > 0) {
  for (const demoId of missingIds) {
    console.error(`E_DEMO_ID_UNREGISTERED ${demoId}`);
  }
  process.exit(1);
}

/**
 * 校验 demoRegistry 中不存在占位符源码
 */
const placeholderSources = collectPlaceholderSourcesFromAst(registrySource);
if (placeholderSources.size > 0) {
  for (const source of placeholderSources) {
    console.error(`E_DEMO_SOURCE_PLACEHOLDER ${source}`);
  }
  process.exit(1);
}

/**
 * 校验迁移台账中 Task5 批次A路由状态
 * 表格解析容忍列对齐空格（markdown 表格可能被 prettier/编辑器重新对齐）
 */
const migrationMapSource = readFileSync(migrationMapPath, "utf8");
const migrationMapLines = migrationMapSource.split("\n");

/**
 * 将 markdown 表格行拆分为去除首尾空格的单元格数组
 * @param {string} line
 * @returns {string[] | null}
 */
function parseTableRow(line) {
  const trimmed = line.trim();
  if (!trimmed.startsWith("|") || !trimmed.endsWith("|")) {
    return null;
  }
  return trimmed
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.replace(/`/g, "").trim());
}

for (const slug of batchAComponentSlugs) {
  const route = `/guide/components/${slug}`;
  const mdxPath = resolve(docsContentDir, `guide/components/${slug}.mdx`);
  if (!existsSync(mdxPath)) {
    console.error(`E_MIGRATION_MAP_MISMATCH MISSING_MDX ${route} ${mdxPath}`);
    process.exit(1);
  }

  const routeRow = migrationMapLines
    .map(parseTableRow)
    .find(
      (cells) =>
        cells &&
        cells.length >= 5 &&
        cells[0] === route &&
        cells[1] === route &&
        cells[2] === "组件",
    );
  if (!routeRow || routeRow[3] !== "已迁移" || !routeRow[4]?.startsWith("通过")) {
    console.error(`E_MIGRATION_MAP_MISMATCH STATUS_OR_ACCEPTANCE ${route}`);
    process.exit(1);
  }
}

console.log("OK_DEMO_REGISTRY");
process.exit(0);
