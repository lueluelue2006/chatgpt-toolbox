import { tr } from '../../core/i18n.ts';
import type { FeatureContext } from '../../core/feature.ts';
import { matchesShortcut } from '../../core/shortcuts.ts';
import { draftAttachments } from '../../site/input/attachment-state.ts';
import { draftField, isDots } from '../../site/input/controls.ts';
import { hasOpaqueContent, insertText, normalizeLines, readDraft } from '../../site/input/text.ts';
import { promptSender } from './prompt-send.ts';
import { promptKey, prompts, shortcutKey, type PromptAction } from './preferences.ts';

/** 各类 Prompt 的分隔一致。即使用户自己留了多个换行，也应原样保留。 */
export function prefixText(template: string): string {
  const text = normalizeLines(template);
  return text.endsWith('\n') ? text : text + '\n';
}

function matchingAction(ctx: FeatureContext, event: KeyboardEvent): PromptAction | undefined {
  return prompts.find((action) =>
    matchesShortcut(event, ctx.settings.get(shortcutKey(action.id), action.shortcut)),
  );
}

export function promptShortcuts(ctx: FeatureContext) {
  const send = promptSender(ctx);
  const { doc } = ctx;
  return (event: KeyboardEvent): boolean => {
    const field = draftField(doc);
    if (!field || isDots(doc) || !field.contains(doc.activeElement)) return false;
    const action = matchingAction(ctx, event);
    if (!action) return false;
    const draft = readDraft(field);
    const files = draftAttachments(doc);
    if (!draft.trim() && !files.length) return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat || send.waiting()) return true;
    const prefix = ctx.settings.get(promptKey(action.id), action.text);
    if (!prefix.trim() || hasOpaqueContent(field)) {
      ctx.notify(
        !prefix.trim()
          ? tr('请先填写这个快捷键的 Prompt')
          : tr('草稿含有特殊内容，请检查后手动发送'),
      );
      return true;
    }
    // 仅有截图时，提示词就是整条消息的文字。已有正文时才需要换行分隔。
    const before = draft.trim() ? prefixText(prefix) : normalizeLines(prefix);
    if (!insertText(field, before, 'start')) {
      ctx.notify(tr('官网输入框未接受 Prompt，草稿仍可继续编辑'));
      return true;
    }
    // 官网可能把段落分界显示成两个换行。正文内的空格、标点和换行都参与核对。
    send.submit(field, [(before + draft).trimEnd(), (before + '\n' + draft).trimEnd()], files);
    return true;
  };
}
