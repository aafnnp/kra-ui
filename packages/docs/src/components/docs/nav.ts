/**
 * 文档导航数据：用于左侧导航树与顶部搜索索引
 */
import { getCollection } from 'astro:content';

export const guideNavItems = [
  { title: '快速开始', path: '/guide/getting-started' },
  { title: '主题系统', path: '/guide/theme' },
  { title: '迁移指南', path: '/guide/migration' },
] as const;

/**
 * 从 docs 内容集合推导组件 slug 列表（构建期），
 * 新增组件文档页后无需再手动同步导航 / 搜索索引。
 */
export async function getDocsComponentSlugs(): Promise<string[]> {
  const entries = await getCollection('docs');
  return entries
    .map((entry) => entry.id)
    .filter((id) => id.startsWith('guide/components/'))
    .map((id) => id.replace('guide/components/', ''))
    .sort();
}

/**
 * 组件 slug 转展示名称
 */
export function toComponentTitle(slug: string) {
  return slug
    .split('-')
    .map((part) => (part ? `${part[0]!.toUpperCase()}${part.slice(1)}` : part))
    .join(' ');
}
