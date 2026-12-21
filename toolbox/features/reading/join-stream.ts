import type { ReadingSurface } from '../../site/reading-position.ts';
import { timelineTail } from '../../site/timeline-tail.ts';

const STEP = 120;
/** 官网恢复位置会分几次跳，两次之间可能停大半秒。 */
const QUIET = 900;
/** 光是安静还不够：刷新后先挂出旧内容，补齐后文可能要再等近一秒。看到正文真的在一点点变长才算。 */
const GROWTHS = 3;
/** 平常每次检查只长一两行。一次长出四五行，是官网在补齐刷新前已经写好的内容，等它补完再锁。 */
const CATCHING_UP = 120;
/** 万一模型本来就写得这么快，也不能一直等下去。只累计正文在变长的时间。 */
const LONGEST = 3000;

/**
 * 打开、刷新或编辑一条正在生成的对话时，官网先恢复位置，再跟着新输出一直往下滚。
 * 这里认出“位置已经恢复完，只剩跟着新字滚动”的时刻，由阅读锁接手。
 * 没有在生成的对话不用接手，仍等读者动手，免得和官网恢复历史位置抢。
 */
export class StreamJoin {
  private readonly doc: Document;
  private seen: { key: string; top: number; height: number; at: number } | null = null;
  private quiet = 0;
  private growths = 0;
  private spent = 0;

  constructor(doc: Document) {
    this.doc = doc;
  }

  reset(): void {
    this.seen = null;
    this.restart();
    this.spent = 0;
  }

  private restart(): void {
    this.quiet = 0;
    this.growths = 0;
  }

  /** 返回多少毫秒后再看一次，Infinity 表示等页面下一次变化。null 表示可以锁了。 */
  waiting({ host }: ReadingSurface, now: number): number | null {
    const seen = this.seen;
    if (seen && now - seen.at < STEP) return STEP - (now - seen.at);
    const { key, state } = timelineTail(this.doc);
    if (!key || state !== 'in_progress') {
      this.reset();
      return Infinity;
    }
    const top = host.scrollTop;
    const height = host.scrollHeight;
    if (seen && seen.key !== key) this.reset();
    const before = this.seen;
    this.seen = { key, top, height, at: now };
    if (!before) return STEP;
    const grown = height - before.height;
    const moved = top - before.top;
    // 停着不动，或者正文长多少就滚多少，都是生成中的正常样子。其余的移动是官网还在恢复位置。
    // 官网的滚动可能比正文变长晚一帧，所以一直贴着底部也算跟随，不要求每次都分毫不差。
    const nearEnd = (at: { top: number; height: number }) =>
      at.height - at.top - host.clientHeight < CATCHING_UP;
    const following =
      Math.abs(moved) < 2 ||
      Math.abs(moved - grown) < 2 ||
      (moved > 0 && nearEnd(before) && nearEnd(this.seen));
    if (!following || grown < 0 || grown >= host.clientHeight) {
      this.restart();
      this.spent = 0;
      return STEP;
    }
    // 后台标签页不滚动也不检查，回到前台后接着等，不把离开的时间算进去。
    const step = Math.min(now - before.at, STEP * 2);
    if (grown > 0) {
      this.growths++;
      this.spent += step;
      if (this.spent >= LONGEST) return null;
    }
    if (grown >= CATCHING_UP) {
      this.restart();
      return STEP;
    }
    this.quiet += step;
    if (this.quiet < QUIET) return STEP;
    // 还在思考、正文没动静时不用一直查，页面下一次变化会再叫醒。
    return this.growths >= GROWTHS ? null : Infinity;
  }
}
