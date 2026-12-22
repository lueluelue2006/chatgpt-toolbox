import { tr } from '../../core/i18n.ts';
import { textRange } from '../../site/text-position.ts';
import type { NavMessage } from '../../site/navigation.ts';
import { matches, type Catalog } from './catalog.ts';
import { locateQuote } from './quote.ts';
import { pinTitle, type Pin } from './records.ts';

interface MountedPin {
  pin: Pin;
  element: HTMLElement;
  range: Range | null;
}

function bindPins(messages: readonly NavMessage[], pins: readonly Pin[]): MountedPin[] {
  const byId = new Map<string, NavMessage[]>();
  for (const message of messages) {
    for (const id of new Set([message.key, ...message.aliases])) {
      const entries = byId.get(id) ?? [];
      entries.push(message);
      byId.set(id, entries);
    }
  }
  const result: MountedPin[] = [];
  for (const pin of pins) {
    const hits = byId
      .get(pin.target.messageId || pin.target.turnId)
      ?.filter((m) => matches(m, pin.target));
    const found = hits?.length === 1 ? hits[0] : undefined;
    if (!found) continue;
    const at = pin.target.quote && locateQuote(found.element.textContent ?? '', pin.target.quote);
    const range = typeof at === 'number' ? textRange(found.element, at) : null;
    result.push({ pin, element: found.element, range });
  }
  return result;
}

/** 标记挂在独立的面板 Shadow DOM。官网回收消息节点时无需从正文里移除装饰或重绑监听。 */
export class PinLayer {
  private root: HTMLElement;
  private nodes = new Map<string, HTMLButtonElement>();
  private select: (pin: Pin, remove: boolean) => void;
  private messages?: readonly NavMessage[];
  private pins?: readonly Pin[];
  private bound: MountedPin[] = [];
  constructor(shadow: ShadowRoot, select: (pin: Pin, remove: boolean) => void) {
    this.root = shadow.ownerDocument.createElement('div');
    this.select = select;
    shadow.append(this.root);
  }
  update(catalog: Catalog, pins: readonly Pin[]): void {
    const active = new Set<string>();
    const doc = this.root.ownerDocument;
    const view = doc.defaultView;
    if (!view) return;
    const occupied = new Map<number, number>();
    if (this.messages !== catalog.mounted || this.pins !== pins) {
      this.messages = catalog.mounted;
      this.pins = pins;
      this.bound = bindPins(catalog.mounted, pins);
    }
    // 纯滚动只查询可见候选的几何位置，绝不逐个图钉重复扫描整条正文。
    for (const { pin, element, range } of this.bound) {
      const bound = element.getBoundingClientRect();
      if (!bound.height || bound.bottom < 0 || bound.top > view.innerHeight) continue;
      const exact = range?.getBoundingClientRect();
      const rect = exact && exact.height > 0 ? exact : bound;
      if (rect.top < 0 || rect.top > view.innerHeight - 20) continue;
      const y = Math.round(rect.top / 20);
      const count = occupied.get(y) ?? 0;
      occupied.set(y, count + 1);
      let button = this.nodes.get(pin.id);
      if (!button) {
        button = doc.createElement('button');
        button.type = 'button';
        button.className = 'pin';
        button.textContent = tr('钉');
        this.root.append(button);
        this.nodes.set(pin.id, button);
      }
      button.title = tr('定位图钉，Option 或 Alt 点击可移除');
      button.setAttribute('aria-label', tr('定位图钉 · {0}', pinTitle(pin)));
      button.onclick = (event) => this.select(pin, event.altKey);
      button.style.left =
        Math.min(view.innerWidth - 26, Math.max(2, bound.left - 29 - count * 24)) + 'px';
      button.style.top = Math.max(1, rect.top) + 'px';
      active.add(pin.id);
    }
    for (const [id, button] of this.nodes) {
      if (!active.has(id)) {
        button.remove();
        this.nodes.delete(id);
      }
    }
  }
}
