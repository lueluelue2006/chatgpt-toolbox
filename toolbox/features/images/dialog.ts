import { tr } from '../../core/i18n.ts';
import { icon } from '../../core/icon.ts';
import css from './viewer.css';

export type GalleryCommand = 'previous' | 'next' | 'smaller' | 'larger' | 'reset' | 'close';

const ICONS = {
  previous: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  smaller: 'M5 12h14',
  larger: 'M12 5v14M5 12h14',
  close: 'm6 6 12 12M6 18 18 6',
};

/** 图片占满窗口，按钮浮在四周。外观和官网的图片预览一致，跟随官网的明暗主题。 */
export function createGalleryDialog(doc: Document) {
  const host = doc.createElement('div');
  host.setAttribute('data-toolbox-image-viewer', '');
  // 文档捕获阶段也会先收到这些键；共用标记让模型切换和发送快捷键知道焦点在工具箱内。
  host.setAttribute('data-toolbox-ui', '');
  const root = host.attachShadow({ mode: 'open' });
  const style = doc.createElement('style');
  style.textContent = css;
  const dialog = doc.createElement('dialog');
  dialog.setAttribute('aria-label', tr('图片查看器'));
  const button = (command: GalleryCommand, label: string, content: Node) => {
    const el = doc.createElement('button');
    el.type = 'button';
    el.dataset.command = command;
    el.append(content);
    el.setAttribute('aria-label', label);
    el.title = label;
    return el;
  };
  const stage = doc.createElement('div');
  stage.className = 'stage';
  const image = doc.createElement('img');
  image.draggable = false;
  stage.append(image);

  const position = doc.createElement('output');
  position.className = 'pill position';
  position.setAttribute('aria-live', 'polite');
  const previous = button('previous', tr('上一张（←）'), icon(doc, ICONS.previous));
  const next = button('next', tr('下一张（→）'), icon(doc, ICONS.next));
  const close = button('close', tr('关闭（Esc）'), icon(doc, ICONS.close));
  const factor = doc.createElement('output');
  factor.className = 'zoom';
  const zoom = doc.createElement('div');
  zoom.className = 'pill';
  zoom.append(
    button('smaller', tr('缩小（−）'), icon(doc, ICONS.smaller)),
    button('reset', tr('适应窗口（0）'), factor),
    button('larger', tr('放大（+）'), icon(doc, ICONS.larger)),
  );
  const tools = doc.createElement('div');
  tools.className = 'tools';
  tools.append(zoom, close);
  const notice = doc.createElement('div');
  notice.className = 'pill notice';
  notice.setAttribute('role', 'status');
  dialog.append(stage, position, previous, next, tools, notice);
  root.append(style, dialog);
  return { host, dialog, stage, image, notice, previous, next, position, factor, close };
}
