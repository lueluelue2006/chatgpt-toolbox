import { tr } from '../../core/i18n.ts';
import { navigationDock, navigationHeader, navigationFooter } from './dock.ts';
import { claimCorner } from '../../core/corner.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { installLayout, type Spot } from './layout.ts';
import { WindowedList } from './list.ts';
import type { Filters, NavRow, Section } from './rows.ts';
import css from './panel.css';

/** 窄轨左边的“返回”连同间隔占的宽度。 */
const RETURN_WIDTH = 40;
/** 目录被拖到这个高度以下，就不再和右上角的按钮抢位置。 */
const CORNER_BOTTOM = 90;

export interface PanelActions {
  refresh(): void;
  choose(row: NavRow, action: 'open' | 'remove'): void;
  scan(): void;
  pin(): void;
  back(): void;
}

/** 用原生按钮、搜索框、选择框和 Shadow DOM，与官网快捷键、焦点与样式相互独立。 */
export class NavigatorPanel {
  readonly root: ShadowRoot;
  readonly filters: Filters = { section: 'messages', all: false, query: '' };
  open = false;
  private doc: Document;
  private actions: PanelActions;
  private handle: HTMLElement;
  private dock: HTMLButtonElement;
  private reload: HTMLButtonElement;
  private box: HTMLElement;
  private tools: HTMLElement;
  private list: WindowedList;
  private search: HTMLInputElement;
  private tabs = new Map<Section, HTMLButtonElement>();
  private returnButton: HTMLButtonElement;
  private returning: HTMLButtonElement;
  private resize: () => void;
  private toolsKey = '';
  private spot: Spot = { x: 0, y: 0, w: 0 };

  constructor(ctx: FeatureContext, actions: PanelActions) {
    this.doc = ctx.doc;
    this.actions = actions;
    const host = ctx.doc.createElement('div');
    host.dataset.toolboxUi = 'navigator';
    host.dataset.cgtNavigator = '';
    this.root = host.attachShadow({ mode: 'open' });
    const style = this.doc.createElement('style');
    style.textContent = css;
    ({
      handle: this.handle,
      dock: this.dock,
      returnButton: this.returnButton,
    } = navigationDock(ctx.doc, () => (this.open ? this.hide() : this.show()), actions.back));
    this.box = this.el('section', 'nav-box');
    this.box.setAttribute('aria-label', tr('对话导航'));
    this.box.hidden = true;

    const nav = this.el('nav');
    nav.setAttribute('aria-label', tr('查看类别'));
    for (const [id, name] of [
      ['messages', tr('目录')],
      ['pins', tr('图钉')],
    ] as const) {
      const button = this.btn(name, () => this.select(id));
      this.tabs.set(id, button);
      nav.append(button);
    }
    const line = this.el('div', 'entry-filters');
    this.search = this.el('input');
    this.search.type = 'search';
    this.search.placeholder = tr('筛选条目');
    this.search.setAttribute('aria-label', tr('筛选条目'));
    this.search.oninput = () => {
      this.filters.query = this.search.value;
      this.actions.refresh();
    };
    line.append(this.search);
    line.hidden = true;
    const { header, reload } = navigationHeader(
      ctx.doc,
      () => this.hide(),
      actions.scan,
      () => {
        line.hidden = !line.hidden;
        if (!line.hidden) this.search.focus();
      },
    );
    this.reload = reload;
    this.tools = this.el('div', 'tools');
    this.list = new WindowedList(ctx.doc, (row, action) => actions.choose(row, action));
    const { footer, returning } = navigationFooter(ctx.doc, this.list, actions.back);
    this.returning = returning;
    this.box.append(header, nav, line, this.tools, this.list.outer, footer);
    this.root.append(style, this.handle, this.box);
    (ctx.doc.body ?? ctx.doc.documentElement).append(host);
    this.resize = installLayout(ctx, this.box, header, (spot) => {
      this.spot = spot;
      this.claimCorner();
      if (this.open) this.list.draw();
    });
    ctx.win.addEventListener(
      'keydown',
      (event) => {
        if (!this.open || event.key !== 'Escape' || event.isComposing) return;
        event.stopPropagation();
        this.hide();
      },
      { signal: ctx.signal },
    );
    ctx.onCleanup(() => {
      host.remove();
      claimCorner(0);
    });
  }

  private el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    cls?: string,
  ): HTMLElementTagNameMap[K] {
    const node = this.doc.createElement(tag);
    if (cls) node.className = cls;
    return node;
  }
  private btn(label: string, action: () => void): HTMLButtonElement {
    const btn = this.el('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.onclick = action;
    return btn;
  }
  setVisible(available: boolean, back: boolean, count: number): void {
    this.handle.hidden = !available && !this.open;
    const ticks = String(Math.min(48, Math.max(2, count)) - 1);
    if (this.dock.style.getPropertyValue('--intervals') !== ticks)
      this.dock.style.setProperty('--intervals', ticks);
    this.returnButton.hidden = !back;
    this.returning.disabled = !back;
    this.claimCorner();
  }
  /** 登记右上角被目录占了多宽。只用已知的尺寸计算，不读页面布局。 */
  private claimCorner(): void {
    const { x, y, w } = this.spot;
    const width = this.doc.defaultView!.innerWidth;
    const rail = x + w + 4;
    const left = this.open ? x : rail - (this.returnButton.hidden ? 0 : RETURN_WIDTH);
    const inCorner = !this.handle.hidden && y < CORNER_BOTTOM && rail > width / 2;
    claimCorner(inCorner ? width - left : 0);
  }
  show(): void {
    this.open = true;
    this.box.hidden = false;
    this.handle.hidden = false;
    this.dock.setAttribute('aria-expanded', 'true');
    this.resize();
    this.actions.refresh();
  }
  hide(): void {
    this.open = false;
    this.box.hidden = true;
    this.handle.hidden = false;
    this.dock.setAttribute('aria-expanded', 'false');
    this.claimCorner();
    this.actions.refresh();
  }
  private select(section: Section): void {
    this.filters.section = section;
    this.filters.query = '';
    this.search.value = '';
    this.list.outer.scrollTop = 0;
    this.actions.refresh();
  }
  update(rows: NavRow[], saved: boolean, scanning: boolean): void {
    if (!this.open) return;
    const { section } = this.filters;
    for (const [name, tab] of this.tabs) tab.setAttribute('aria-pressed', String(name === section));
    const key = JSON.stringify([section, this.filters.all, saved, scanning]);
    if (this.toolsKey === key) {
      this.list.set(rows);
      return;
    }
    this.toolsKey = key;
    const controls: HTMLElement[] = [];
    this.reload.title = scanning ? tr('停止载入') : tr('载入完整目录');
    this.reload.setAttribute('aria-label', this.reload.title);
    if (section !== 'messages') {
      const scope = this.el('select');
      scope.setAttribute('aria-label', tr('会话范围'));
      for (const [value, text] of [
        ['local', tr('本对话')],
        ['all', tr('全部对话')],
      ] as const) {
        const opt = this.el('option');
        opt.value = value;
        opt.textContent = text;
        scope.append(opt);
      }
      scope.value = this.filters.all ? 'all' : 'local';
      scope.onchange = () => {
        this.filters.all = scope.value === 'all';
        this.actions.refresh();
      };
      controls.push(scope);
    }
    if (section === 'pins') {
      const pin = this.btn(tr('钉住阅读位置'), this.actions.pin);
      pin.disabled = !saved;
      controls.push(pin);
    }
    this.tools.replaceChildren(...controls);
    this.list.set(rows);
  }
}
