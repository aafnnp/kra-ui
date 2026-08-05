/**
 * toast 示例源码文本
 * 本文件由 scripts/sync-demo-sources.mjs 自动生成，请勿手动修改。
 */
export const toastBasicSource = `import React from 'react';
import { Button, NativeUIProvider, toast } from 'kra-ui';

/**
 * Toast 兼容性最小样例
 */
function ToastBasicDemo() {
  const handleShowToast = () => {
    toast.info({
      title: 'Toast 最小样例',
      message: '这是使用 kra-ui Toast 的最小示例。',
    });
  };

  return (
    <NativeUIProvider>
      <Button onPress={handleShowToast}>显示 Toast</Button>
    </NativeUIProvider>
  );
}

export default ToastBasicDemo;
`;
