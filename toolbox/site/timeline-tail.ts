import { activeConversation, turns } from './page.ts';
import { firstCommittedProps } from './react.ts';

type Bag = Record<string, unknown>;
function bag(value: unknown): Bag | null {
  return value && typeof value === 'object' ? (value as Bag) : null;
}

export interface TimelineTail {
  element: HTMLElement | undefined;
  key: string | null;
  state: string | null;
  userId: string | null;
  userText: string | null;
  output: boolean;
  thinking: boolean;
  /** 当前分支最后一项已由官网作为最终答复提交。中间文字、思考块及单纯的 complete 属性均不够。 */
  finalAnswer: boolean;
}

/** 新对话的地址先换成服务器 ID，时间线却会沿用 local-chatgpt 的临时 ID。
 * 只有这一页已提交的容器把时间线、输入框和当前路径明确关联时，才接受这个别名。 */
function matchesConversation(anchor: Element, id: unknown, path: string | null): boolean {
  if (!path || id === path) return true;
  if (typeof id !== 'string' || !id.startsWith('local-chatgpt:')) return false;
  const owner = firstCommittedProps(
    anchor,
    (p) => typeof p.scrollStateConversationId === 'string' && 'composerConversationId' in p,
  );
  return (
    owner?.conversationId === id &&
    owner.composerConversationId === id &&
    owner.scrollStateConversationId === path
  );
}

/**
 * 阅读锁停留在前文时，虚拟列表只挂载附近的几轮。本轮可能已经结束，页面中最后一个
 * data-turn-key 却属于更早的提问。官网列表仍保留当前分支的完整行索引，无需滚动或重新请求历史。
 * 核对账号当前打开的对话、原生末轮标记和消息标识之后，计时和队列才使用同一条记录。
 */
export function timelineTail(doc: Document, includeText = false): TimelineTail {
  const mounted = turns(doc);
  const anchor = mounted.at(-1);
  const visible: TimelineTail = {
    element: anchor,
    key: anchor?.getAttribute('data-turn-key') ?? null,
    state: null,
    userId: null,
    userText: null,
    output: false,
    thinking: false,
    finalAnswer: false,
  };
  if (!anchor) return visible;
  const props = firstCommittedProps(
    anchor,
    (p) => Array.isArray(p.rows) && typeof p.onTurnLayoutReady === 'function',
  );
  const rows = props?.rows;
  const row = Array.isArray(rows) ? bag(rows.at(-1)) : null;
  const turn = bag(row?.turn);
  const path = activeConversation(doc);
  if (
    !row ||
    !turn ||
    row.isMostRecentTurn !== true ||
    typeof row.turnKey !== 'string' ||
    typeof turn.status !== 'string' ||
    !Array.isArray(turn.items) ||
    !matchesConversation(anchor, row.conversationId, path)
  )
    return visible;
  const user = bag(turn.items.find((item) => bag(item)?.type === 'user-message'));
  if (typeof user?.messageId !== 'string') return visible;
  const tail = bag(turn.items.at(-1));
  return {
    element: mounted.findLast((n) => n.getAttribute('data-turn-key') === row.turnKey),
    key: row.turnKey,
    state: turn.status,
    userId: user.messageId,
    // 只在确认一条已提交队首时取用户文字；计时、诊断和日志只需要语义标记。
    userText: includeText && typeof user.message === 'string' ? user.message : null,
    output: turn.items.some((item) => {
      const p = bag(item);
      return (
        p?.type === 'assistant-message' && typeof p.content === 'string' && p.content.length > 0
      );
    }),
    thinking: turn.status === 'in_progress' && tail?.type === 'chatgpt-reasoning-group',
    finalAnswer:
      turn.status === 'complete' &&
      row.hasStreamingFinalText === false &&
      row.showPendingLoadingMessage === false &&
      !row.errorMessage &&
      tail?.type === 'assistant-message' &&
      tail.phase === 'final_answer' &&
      tail.completed === true,
  };
}
