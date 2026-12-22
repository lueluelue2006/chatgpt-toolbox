import { tr } from '../../core/i18n.ts';
import type { Feature, FeatureContext } from '../../core/feature.ts';
import { activeConversation, USER_UNIT_SELECTOR, userMessageEditForm } from '../../site/page.ts';
import {
  editMessageId,
  editPencil,
  firstRenderedUserId,
  watchHistory,
  type EditParent,
  type HistoryRead,
} from '../../site/conversation-history.ts';
import { loadEditParent } from '../../site/history-for-edit.ts';
import { temporaryChat } from '../../site/input/controls.ts';
import { guardTurnRequests } from '../../site/turn-requests.ts';
import { captureActiveIdentity } from '../../storage/account.ts';

const ROOT_NOTICE = tr(
  '这条首发消息没有上一级消息。官网无法在原对话保存另一个版本。修改保留在这里，可以继续编辑或复制。',
);
type Target = { chat: string; id: string };
type Known = { chat: string; edit: EditParent };

function rootNotice(form: HTMLFormElement) {
  if (form.querySelector('[data-toolbox-edit-note]')) return;
  const note = form.ownerDocument.createElement('p');
  note.dataset.toolboxEditNote = '';
  note.setAttribute('role', 'status');
  note.textContent = ROOT_NOTICE;
  form.append(note);
}

/** 在官网更换内页加载接口时，仍提供用户可主动打开的原生定位入口。不会自行刷新加锁页。 */
function offerLocation(ctx: FeatureContext, target: Target) {
  const pencil = editPencil(ctx.doc, target.id);
  const row = pencil?.closest(USER_UNIT_SELECTOR);
  if (!row || row.querySelector('[data-toolbox-history-link]')) return;
  const url = new URL(ctx.win.location.href);
  url.searchParams.set('message', target.id);
  const link = ctx.doc.createElement('a');
  link.dataset.toolboxHistoryLink = '';
  link.href = url.href;
  link.textContent = tr('用官网完整历史打开这条消息');
  row.append(link);
  ctx.notify(tr('暂时没有读到这条消息的原始位置，可以用消息下方的链接重新定位。'));
}

class HistoryEdits {
  private readonly ctx: FeatureContext;
  private latest: HistoryRead | null = null;
  private pending: Target | null = null;
  private known: Known | null = null;
  private submitted: Known | null = null;

  constructor(ctx: FeatureContext) {
    this.ctx = ctx;
    const { win, signal } = ctx;
    watchHistory(
      win,
      signal,
      (r) => {
        this.latest = r;
        if (r.edit) this.known = { chat: r.chat, edit: r.edit };
      },
      () => ctx.diagnose(tr('历史父消息'), null, tr('官网历史数据暂时无法识别。')),
    );
    const capture = { capture: true, signal };
    win.addEventListener(
      'pointerdown',
      () => {
        this.pending = null;
      },
      capture,
    );
    win.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') this.pending = null;
      },
      capture,
    );
    win.addEventListener('click', (e) => this.pencil(e), capture);
    win.addEventListener('focusin', (e) => this.editForm(e, false), capture);
    win.addEventListener('submit', (e) => this.editForm(e, true), capture);
    guardTurnRequests(win, signal, (e) => {
      if (e.kind !== 'send' || e.operation !== 'next' || !e.messageId) return null;
      const known = this.submitted;
      this.submitted = null;
      const changed =
        e.origin === 'message-edit' &&
        known &&
        known.chat === e.conversationId &&
        e.parentMessageId !== known.edit.parent;
      if (!e.paginationParent && !changed) return null;
      const note = tr('官网提交的位置和所编辑的消息不一致，这次编辑已暂停。');
      ctx.notify(note);
      return note;
    });
    ctx.onCleanup(() => {
      this.pending = null;
      for (const node of ctx.doc.querySelectorAll(
        '[data-toolbox-history-link],[data-toolbox-edit-note]',
      ))
        node.remove();
    });
  }

  private pencil(e: MouseEvent) {
    if (!e.isTrusted || e.button !== 0 || e.defaultPrevented) return;
    // 临时对话不存历史，消息全在页面里，官网自己就能改。去读完整历史只会落空，
    // 编辑框打不开；改给的定位链接还会重新载入页面，把这段对话丢掉。
    if (temporaryChat(this.ctx.doc)) return;
    const { doc } = this.ctx,
      chat = activeConversation(doc),
      id = editMessageId(doc, e.target, 'pencil');
    if (!chat || !id) return;
    const read = this.latest?.chat === chat ? this.latest : null;
    if (read?.full) return;
    if (read?.frontier !== id && firstRenderedUserId(doc) !== id) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const target = (this.pending = { chat, id });
    void this.prepare(target);
  }

  private async prepare(target: Target) {
    const { doc, signal } = this.ctx;
    const sameAccount = captureActiveIdentity(doc);
    let edit: EditParent | null = null;
    try {
      edit = await loadEditParent(doc, target.chat, target.id);
    } catch {
      this.ctx.diagnose(tr('历史父消息'), null, tr('官网未完成本次完整历史读取。'));
    }
    if (this.pending !== target || signal.aborted) return;
    this.pending = null;
    if (activeConversation(doc) !== target.chat || (sameAccount && !sameAccount())) return;
    if (!edit) return offerLocation(this.ctx, target);
    this.known = { chat: target.chat, edit };
    // 完整树替换了分页投影。重新找到原消息的铅笔，余下的输入和提交全部交给官网。
    editPencil(doc, target.id)?.click();
  }

  private editForm(e: Event, submit: boolean) {
    const { doc } = this.ctx,
      form = userMessageEditForm(doc, e.target);
    const id = form && editMessageId(doc, form, 'form'),
      known = this.known;
    if (submit) this.submitted = null;
    if (!form || !known || id !== known.edit.id || activeConversation(doc) !== known.chat) return;
    if (known.edit.parent !== null) {
      if (submit) this.submitted = known;
      return;
    }
    if (submit) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    rootNotice(form);
  }
}

const history: Feature = {
  id: 'conversation-history',
  name: tr('历史编辑与分批加载'),
  description: tr(
    '往上翻旧对话时一次多载入一些，少等几次。编辑较早的消息时先核对位置，避免接错地方。',
  ),
  start(ctx) {
    new HistoryEdits(ctx);
  },
};
export default history;
