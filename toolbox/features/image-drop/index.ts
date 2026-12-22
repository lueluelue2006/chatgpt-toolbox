import { tr } from '../../core/i18n.ts';
import type { Feature, FeatureContext } from '../../core/feature.ts';
import { attachImage, droppedOnComposer } from '../../site/attachments.ts';
import { composer } from '../../site/page.ts';
import { fetchImageFile } from './public-image.ts';
import { hasWebDrag, imageFromTransfer } from './transfer.ts';

export { startImageSource } from '../../site/x-images.ts';

const AREA = tr('网页图片附件');
const ADAPTER = 'site/attachments.ts';

function start(ctx: FeatureContext): () => void {
  // 连续拖入多张图时按松手顺序交给原生输入框，每次仅提交这一张。
  let pending = Promise.resolve();
  function onOver(event: DragEvent) {
    const transfer = event.dataTransfer;
    if (
      event.isTrusted &&
      transfer &&
      hasWebDrag(transfer.types) &&
      droppedOnComposer(ctx.doc, event)
    ) {
      event.preventDefault();
    }
  }
  function onDrop(event: DragEvent) {
    if (!event.isTrusted || !event.dataTransfer) return;
    const form = droppedOnComposer(ctx.doc, event);
    if (!form) return;
    const url = imageFromTransfer(event.dataTransfer, ctx.doc);
    if (!url) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const route = ctx.doc.location.href;
    function checkDestination() {
      if (composer(ctx.doc) !== form || ctx.doc.location.href !== route) {
        throw new Error(tr('对话或输入框已切换，请在目标输入框重新拖入图片'));
      }
    }
    pending = pending
      .then(async () => {
        if (ctx.signal.aborted) return;
        checkDestination();
        const file = await fetchImageFile(url, ctx.win, ctx.signal);
        if (ctx.signal.aborted) return;
        checkDestination();
        attachImage(form, file);
        ctx.diagnose(AREA, true, tr('原生照片入口已收到图片 · {0}', ADAPTER));
      })
      .catch((error: unknown) => {
        if (ctx.signal.aborted) return;
        const message = error instanceof Error ? error.message : tr('读取图片时发生错误');
        ctx.diagnose(AREA, false, `${message} · ${ADAPTER}`);
        ctx.report(AREA, message);
        ctx.notify(tr('图片未加入附件。{0}', message));
      });
  }
  ctx.diagnose(AREA, null, tr('等待把网页图片放入输入框 · {0}', ADAPTER));
  ctx.win.addEventListener('dragover', onOver, true);
  ctx.win.addEventListener('drop', onDrop, true);
  return () => {
    ctx.win.removeEventListener('dragover', onOver, true);
    ctx.win.removeEventListener('drop', onDrop, true);
  };
}

const feature: Feature = {
  id: 'image-drop',
  name: tr('网页图片拖入附件'),
  description: tr('把网页上的图片拖进 Chat 输入框预览，草稿准备好后手动发送。'),
  start,
};

export default feature;
