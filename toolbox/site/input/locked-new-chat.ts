import { activePage, editor } from '../page.ts';
import { navigateWithin } from '../route.ts';

// 加锁对话的地址带 locked-chats，项目首页的地址却只有项目 ID，要靠“立即锁定”按钮确认。
// 在加锁项目首页的输入框里发送，新聊天会直接存进这个项目。
// 首条消息尚未取得服务器编号时，/c/ 后面可能是 local-chatgpt%3A…。
const projectRoute = /^\/g\/(g-p-[a-f\d]{32})(?:-([^/]+))?\/(project|c\/[^/]+)\/?$/iu;
const lockNowName = /^(?:lock now|立即锁定|立即上锁)$/iu;

export function isLockNowButton(doc: Document, target: EventTarget | null): boolean {
  const button = target instanceof doc.defaultView!.Element ? target.closest('button') : null;
  return (
    !!button &&
    activePage(doc).contains(button) &&
    lockNowName.test((button.getAttribute('aria-label') || button.textContent).trim())
  );
}

function lockedProject(doc: Document) {
  const route = projectRoute.exec(doc.location.pathname);
  if (!route) return null;
  const [, id, slug, view] = route;
  const page = activePage(doc);
  const landing = view === 'project';
  const password = doc.querySelector<HTMLInputElement>('input[type="password"]');
  const lockControl =
    landing &&
    [...page.querySelectorAll('button')].some((b) =>
      lockNowName.test((b.getAttribute('aria-label') || b.textContent).trim()),
    );
  if (slug !== 'locked-chats' && !lockControl && !(landing && password)) return null;
  return {
    landing,
    password,
    verified: lockControl,
    path: '/g/' + id + '/project',
  };
}

/** 项目首页显示了“立即锁定”，才可记住这个项目的入口。 */
export function verifiedLockedProjectPath(doc: Document): string | null {
  const project = lockedProject(doc);
  return project?.verified ? project.path : null;
}

/** 已经解锁，正在加锁项目的首页或其中某段对话里。 */
export function inUnlockedLockedProject(doc: Document): boolean {
  const project = lockedProject(doc);
  return !!project && !project.password && (project.verified || !project.landing);
}

export function openLockedComposer(doc: Document): boolean {
  const project = lockedProject(doc);
  if (!project) return false;
  const { landing, password, path } = project;
  // 原生解锁框打开时，重走项目入口会让同一个人刚输完 PIN 就再次看到验证框。
  if (password || landing) (password ?? editor(doc))?.focus({ preventScroll: true });
  else navigateWithin(doc.defaultView!, path);
  return true;
}
