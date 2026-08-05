/**
 * radio 示例源码文本
 * 本文件由 scripts/sync-demo-sources.mjs 自动生成，请勿手动修改。
 */
export const radioBasicSource = `import React, { useState } from 'react';
import { Box, NativeUIProvider, Radio, RadioGroup } from 'kra-ui';

/**
 * Radio 基础示例
 */
function RadioBasicDemo() {
  const [value, setValue] = useState('apple');

  return (
    <NativeUIProvider>
      <Box>
        <RadioGroup value={value} onChange={setValue}>
          <Radio value="apple" label="苹果" />
          <Radio value="banana" label="香蕉" />
          <Radio value="orange" label="橘子" />
        </RadioGroup>
      </Box>
    </NativeUIProvider>
  );
}

export default RadioBasicDemo;
`;
