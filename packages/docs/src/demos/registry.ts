/**
 * Docs demo 注册表入口
 *
 * demo 组件、展示源码与注册表已下沉到共享包 `@kra-ui/demos`，
 * 这里再导出以保持 docs 内既有导入路径（DemoBlock / DemoRenderer / 校验脚本）不变。
 */
export { demoRegistry, demoIds } from '@kra-ui/demos';
export type { DemoRegistry, DemoId } from '@kra-ui/demos';
