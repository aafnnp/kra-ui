/**
 * badge 示例源码文本
 * 本文件由 scripts/sync-demo-sources.mjs 自动生成，请勿手动修改。
 */
export const badgeBasicSource = `import React from 'react';
import { Badge, Box, NativeUIProvider } from 'kra-ui';

/**
 * Badge 基础示例
 */
function BadgeBasicDemo() {
  return (
    <NativeUIProvider>
      <Box>
        <Badge label="新" variant="solid" marginBottom="xs" />
        <Badge label="进行中" variant="subtle" marginBottom="xs" />
        <Badge label="待审核" variant="outline" />
      </Box>
    </NativeUIProvider>
  );
}

export default BadgeBasicDemo;
`;
