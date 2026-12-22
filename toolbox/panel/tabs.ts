import { tr } from '../core/i18n.ts';
import { element } from './dom.ts';

const titles = [tr('功能'), tr('快捷键与偏好'), tr('诊断')];

/** 标签按钮与内容一一对应。方向键只在标签栏内移动，Tab 键进入当前内容。 */
export function panelTabs(doc: Document) {
  const bar = element(doc, 'div', '', 'tabs');
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', tr('设置分类'));
  const views: HTMLElement[] = [];
  const buttons: HTMLButtonElement[] = [];
  let current = 0;
  let refresh: () => void = () => {};
  function select(index: number, focus: boolean): void {
    current = index;
    for (const [i, tab] of buttons.entries()) {
      const selected = i === current;
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute('aria-selected', String(selected));
      views[i]!.hidden = !selected;
    }
    refresh();
    if (focus) buttons[index]?.focus();
  }
  for (const [index, title] of titles.entries()) {
    const tab = element(doc, 'button', title);
    tab.type = 'button';
    tab.id = 'toolbox-tab-' + index;
    tab.setAttribute('role', 'tab');
    const view = element(doc, 'section', '', 'tab-content');
    view.id = 'toolbox-page-' + index;
    view.tabIndex = 0;
    view.setAttribute('role', 'tabpanel');
    view.setAttribute('aria-labelledby', tab.id);
    tab.setAttribute('aria-controls', view.id);
    tab.addEventListener('click', () => select(index, true));
    tab.addEventListener('keydown', (event) => {
      const next = {
        ArrowLeft: (index + titles.length - 1) % titles.length,
        ArrowRight: (index + 1) % titles.length,
        Home: 0,
        End: titles.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next, true);
    });
    bar.append(tab);
    views.push(view);
    buttons.push(tab);
  }
  return {
    bar,
    views,
    get current() {
      return current;
    },
    start(callback: () => void) {
      refresh = callback;
      select(0, true);
    },
    openPreferences() {
      if (current !== 1) select(1, true);
    },
  };
}
