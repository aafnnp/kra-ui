/**
 * Toast 示例源码文本
 */
export const toastBasicSource = `import React from "react";
import { Button, NativeUIProvider, toast } from "kra-ui";

export default function ToastBasicDemo() {
  const handleShowToast = () => {
    toast.info({
      title: "Toast 最小样例",
      message: "这是使用 kra-ui Toast 的最小示例。",
    });
  };

  return (
    <NativeUIProvider>
      <Button onPress={handleShowToast}>显示 Toast</Button>
    </NativeUIProvider>
  );
}
`;
