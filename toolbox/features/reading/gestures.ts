import type { FeatureContext } from '../../core/feature.ts';
import { PlayerScroll } from './player-scroll.ts';
import {
  readingGestureTarget,
  readingPageAttribute,
  isReadingJump,
  type ReadingSurface,
} from '../../site/reading-position.ts';

const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

interface Hooks {
  surface(): ReadingSurface | null;
  yieldFor(delay: number, deliberate: boolean): void;
  scrolled(): void;
}

/** 手势接管期间允许原生滚动。窗口在惯性结束时收回，持续生成的网页自动滚动无法无限续期。 */
export class ScrollGestures {
  private readonly ctx: FeatureContext;
  private readonly hooks: Hooks;
  private readonly player = new PlayerScroll();
  private pointer: number | null = null;
  private freeUntil = 0;
  private coastUntil = 0;
  private composerWheel: {
    surface: ReadingSurface;
    form: HTMLFormElement;
    event: WheelEvent;
    top: number;
    until: number;
  } | null = null;

  constructor(ctx: FeatureContext, signal: AbortSignal, hooks: Hooks) {
    this.ctx = ctx;
    this.hooks = hooks;
    const { doc, win } = ctx;
    const capture = { capture: true, passive: true, signal };
    doc.addEventListener('scroll', this.onScroll, capture);
    doc.addEventListener('wheel', this.onWheel, capture);
    doc.addEventListener('keydown', this.onKey, capture);
    doc.addEventListener('pointerdown', this.onPointerDown, capture);
    win.addEventListener('pointerup', this.onPointerUp, capture);
    win.addEventListener('pointercancel', this.onPointerUp, capture);
    doc.addEventListener('click', this.onClick, capture);
    win.addEventListener(
      'message',
      (event) => {
        if (this.player.message(event, this.hooks.surface, win.performance.now()))
          this.yieldToUser(180, 960);
      },
      { signal },
    );
    doc.addEventListener('cgt:navigate-reading', () => this.yieldToUser(260, 1800), { signal });
    win.addEventListener('blur', this.releasePointer, { signal });
  }

  get active(): boolean {
    return this.pointer !== null || this.ctx.win.performance.now() < this.freeUntil;
  }

  bind(surface: ReadingSurface | null) {
    this.player.bind(surface);
  }

  get correctionDelay(): number {
    return this.player.correctionDelay(this.ctx.win.performance.now());
  }

  reset(): void {
    this.pointer = null;
    this.freeUntil = 0;
    this.coastUntil = 0;
    this.composerWheel = null;
    this.player.clear();
  }

  /** 读者的草稿改变了输入框高度。让官网把正文挪好，停稳后再从新位置接着锁。 */
  draftResized(): void {
    this.yieldToUser(250, 700, false);
  }

  private yieldToUser(delay: number, coast: number, deliberate = true) {
    this.composerWheel = null;
    this.player.clear();
    const now = this.ctx.win.performance.now();
    this.freeUntil = now + delay;
    this.coastUntil = now + coast;
    this.hooks.yieldFor(delay, deliberate);
  }

  private applies(target: EventTarget | null, gesture: 'scroll' | 'focus'): boolean {
    const surface = this.hooks.surface();
    return !!surface && readingGestureTarget(surface, target, gesture) === 'timeline';
  }

  private confirmedComposerScroll(surface: ReadingSurface, target: EventTarget | null): boolean {
    const wheel = this.composerWheel;
    if (!wheel) return false;
    const { doc, win } = this.ctx;
    if (
      win.performance.now() > wheel.until ||
      wheel.event.defaultPrevented ||
      surface.host !== wheel.surface.host ||
      surface.page !== wheel.surface.page ||
      surface.route !== wheel.surface.route ||
      surface.page.getAttribute(readingPageAttribute) === 'false' ||
      !surface.host.contains(wheel.form)
    ) {
      this.composerWheel = null;
      return false;
    }
    if (target !== surface.host && !(target === doc && surface.host === doc.scrollingElement)) {
      // 草稿自身消费了滚轮，随后官网移动时间线也不能借用这次手势。
      if (
        target instanceof win.Element &&
        wheel.form.contains(target) &&
        surface.host.scrollTop === wheel.top
      )
        this.composerWheel = null;
      return false;
    }
    this.composerWheel = null;
    return Math.sign(surface.host.scrollTop - wheel.top) === Math.sign(wheel.event.deltaY);
  }

  private onScroll = (event: Event) => {
    const { doc, win } = this.ctx;
    const surface = this.hooks.surface();
    if (!surface) return;
    const hostScroll =
      event.target === surface.host ||
      (event.target === doc && surface.host === doc.scrollingElement);
    const now = win.performance.now();
    if (hostScroll && this.player.moved(surface, now, this.active)) {
      this.yieldToUser(180, 960);
      return;
    }
    if (this.pointer !== null) return;
    if (this.confirmedComposerScroll(surface, event.target)) {
      this.yieldToUser(180, 960);
      return;
    }
    if (event.target !== surface.host && event.target !== doc) return;
    if (now < this.freeUntil && now < this.coastUntil) {
      this.freeUntil = Math.max(this.freeUntil, Math.min(this.coastUntil, now + 130));
      this.hooks.yieldFor(this.freeUntil - now, false);
    } else {
      this.hooks.scrolled();
    }
  };

  private onWheel = (event: WheelEvent) => {
    this.player.clear();
    this.composerWheel = null;
    if (event.ctrlKey || event.deltaY === 0) return;
    const surface = this.hooks.surface();
    if (!surface) return;
    const target = readingGestureTarget(surface, event.target, 'scroll');
    if (target === 'timeline') this.yieldToUser(180, 960);
    else if (target && !event.defaultPrevented && !event.shiftKey) {
      // 捕获阶段仍让浏览器分配滚轮，只在紧随其后的同向时间线滚动中确认接管。
      this.composerWheel = {
        surface,
        form: target,
        event,
        top: surface.host.scrollTop,
        until: this.ctx.win.performance.now() + 80,
      };
    }
  };

  private onKey = (event: KeyboardEvent) => {
    this.player.clear();
    // macOS 的 ⌘↓ 和其他平台的 Ctrl+End 也应交给浏览器。输入框的光标键不属于时间线。
    if (
      !event.defaultPrevented &&
      SCROLL_KEYS.has(event.key) &&
      this.applies(event.target, 'focus')
    ) {
      this.yieldToUser(210, 1000);
    }
  };

  private onPointerDown = (event: PointerEvent) => {
    this.player.clear();
    const gesture =
      event.pointerType === 'touch' || event.pointerType === 'pen' ? 'scroll' : 'focus';
    if (!this.applies(event.target, gesture)) return;
    this.pointer = event.pointerId;
    this.yieldToUser(200, 1300);
  };

  private onPointerUp = (event: PointerEvent) => {
    if (this.pointer === event.pointerId) this.releasePointer();
  };

  private releasePointer = () => {
    if (this.pointer === null) return;
    this.pointer = null;
    this.yieldToUser(170, 1200, false);
  };

  private onClick = (event: MouseEvent) => {
    if (isReadingJump(this.ctx.doc, event.target)) this.yieldToUser(260, 1800);
  };
}
