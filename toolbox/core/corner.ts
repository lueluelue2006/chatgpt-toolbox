/**
 * 标题栏下面、窗口右上角的那一小块由几个浮动界面共用：目录的窄轨和面板长期占着，
 * 复制提示词后的按钮临时出现在它左边。目录在这里登记占了多宽，别的按钮据此让开，
 * 两个功能不必互相引用，也不用为了避让去读页面布局。
 */
let taken = 0;
const watchers = new Set<() => void>();

/** width 是从窗口右边缘量起的宽度，0 表示没有占用。 */
export function claimCorner(width: number): void {
  if (width === taken) return;
  taken = width;
  for (const watcher of [...watchers]) watcher();
}

/** 立即摆放一次，之后占用宽度变化时再摆。返回值用来停止。 */
export function besideCorner(place: (taken: number) => void): () => void {
  const update = () => place(taken);
  watchers.add(update);
  update();
  return () => watchers.delete(update);
}
