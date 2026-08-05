/**
 * Demo 源码同步脚本
 *
 * 职责：
 * - 从 src/registry.ts 读取已注册 demo 及其组件入口（load 的 import 路径）
 * - 以组件源码为唯一事实来源，生成 src/sources/*.ts 展示用源码文本
 * - --write：重新生成所有 sources 文件
 * - --check（默认/CI）：校验现有 sources 与组件是否一致，不一致则报错退出
 *
 * 用法：
 *   node scripts/sync-demo-sources.mjs --write
 *   node scripts/sync-demo-sources.mjs --check
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const demosRootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const registryFilePath = resolve(demosRootDir, "src/registry.ts");
const componentsDir = resolve(demosRootDir, "src/components");
const sourcesDir = resolve(demosRootDir, "src/sources");

/**
 * 从 registry.ts 提取每个 demo 的 { id, importPath }
 * importPath 形如 "./components/modal/basic"
 * @param {string} sourceText
 * @returns {Array<{ id: string; importPath: string }>}
 */
function collectDemoEntries(sourceText) {
  const sourceFile = ts.createSourceFile(
    "registry.ts",
    sourceText,
    ts.ScriptTarget.ESNext,
    true,
    ts.ScriptKind.TS,
  );

  const entries = [];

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
        if (!ts.isStringLiteral(key) && !ts.isNoSubstitutionTemplateLiteral(key)) {
          continue;
        }
        const id = key.text;
        let importPath = null;
        if (ts.isObjectLiteralExpression(prop.initializer)) {
          for (const inner of prop.initializer.properties) {
            if (
              ts.isPropertyAssignment(inner) &&
              ts.isIdentifier(inner.name) &&
              inner.name.text === "load" &&
              ts.isArrowFunction(inner.initializer) &&
              ts.isCallExpression(inner.initializer.body) &&
              inner.initializer.body.arguments.length > 0 &&
              (ts.isStringLiteral(inner.initializer.body.arguments[0]) ||
                ts.isNoSubstitutionTemplateLiteral(inner.initializer.body.arguments[0]))
            ) {
              importPath = inner.initializer.body.arguments[0].text;
            }
          }
        }
        if (importPath) {
          entries.push({ id, importPath });
        }
      }
    }
    ts.forEachChild(node, walk);
  }

  walk(sourceFile);
  return entries;
}

/**
 * 将组件源码安全嵌入 TS 模板字符串
 * 需转义反斜杠、反引号与 ${ 插值
 * @param {string} text
 * @returns {string}
 */
function escapeTemplateLiteral(text) {
  return text.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
}

/**
 * kebab-case → camelCase（modal-basic → modalBasic）
 * @param {string} slug
 * @returns {string}
 */
function toCamelCase(slug) {
  return slug.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
}

const registrySource = readFileSync(registryFilePath, "utf8");
const entries = collectDemoEntries(registrySource);

const generated = new Map();
const missingComponents = [];

for (const { id, importPath } of entries) {
  const componentFolder = importPath.replace(/^\.\/components\//, "").replace(/\/basic$/, "");
  const candidateTsx = resolve(componentsDir, `${componentFolder}/basic.tsx`);
  const candidateTs = resolve(componentsDir, `${componentFolder}/basic.ts`);
  const componentPath = existsSync(candidateTsx) ? candidateTsx : candidateTs;

  if (!existsSync(componentPath)) {
    missingComponents.push({ id, importPath });
    continue;
  }

  const rawSource = readFileSync(componentPath, "utf8").trimEnd();
  const exportName = `${toCamelCase(componentFolder)}BasicSource`;
  const fileContent = `/**
 * ${componentFolder} 示例源码文本
 * 本文件由 scripts/sync-demo-sources.mjs 自动生成，请勿手动修改。
 */
export const ${exportName} = \`${escapeTemplateLiteral(rawSource)}
\`;
`;

  generated.set(resolve(sourcesDir, `${componentFolder}.ts`), fileContent);
}

if (missingComponents.length > 0) {
  for (const { id, importPath } of missingComponents) {
    console.error(`E_DEMO_COMPONENT_MISSING ${id} ${importPath}`);
  }
  process.exit(1);
}

const isWriteMode = process.argv.includes("--write");
const drifted = [];

for (const [filePath, expectedContent] of generated) {
  const currentContent = existsSync(filePath) ? readFileSync(filePath, "utf8") : null;
  if (currentContent !== expectedContent) {
    drifted.push({ filePath, expectedContent });
  }
}

if (isWriteMode) {
  mkdirSync(sourcesDir, { recursive: true });
  for (const { filePath, expectedContent } of drifted) {
    writeFileSync(filePath, expectedContent, "utf8");
    console.log(`WROTE ${filePath}`);
  }
  if (drifted.length === 0) {
    console.log("NO_DEMO_SOURCE_DRIFT");
  }
  process.exit(0);
}

if (drifted.length > 0) {
  for (const { filePath } of drifted) {
    console.error(`E_DEMO_SOURCE_DRIFT ${filePath}`);
  }
  console.error("请运行 `node scripts/sync-demo-sources.mjs --write` 重新生成 demo 源码。");
  process.exit(1);
}

console.log("OK_DEMO_SOURCES");
process.exit(0);
