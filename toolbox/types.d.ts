declare const __TOOLBOX_DEV__: boolean;
declare const __TOOLBOX_VERSION__: string;
declare const unsafeWindow: Window & typeof globalThis;

/** 打包时转成 base64 文本。 */
declare module '*.woff2' {
  const base64: string;
  export default base64;
}

declare module '*.css' {
  const text: string;
  export default text;
}
