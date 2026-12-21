/** 官网的 Sketch 是一个弹窗，最上面一层画布带 role="application"。图表和裁剪器的画布没有这个角色。 */
const CANVAS = '[role="dialog"] canvas[role="application"]';

export function sketchDialogs(root: ParentNode): HTMLElement[] {
  const inside = Array.from(root.querySelectorAll(CANVAS));
  if (root.nodeType === 1 && (root as Element).matches(CANVAS)) inside.push(root as Element);
  return inside.flatMap((canvas) => canvas.closest<HTMLElement>('[role="dialog"]') ?? []);
}
