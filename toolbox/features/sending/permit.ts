import type { SendAction } from '../../site/sending.ts';

type NetworkAction = 'send' | 'steer' | 'stop';

/** 两次确认只在同一页面、同一操作上生效。prepare 与被其它功能拒绝的发送都不消费它。 */
export class SendPermit {
  private grant: {
    action: NetworkAction;
    path: string;
    model: string | null;
    account?: () => boolean;
    expires: number;
  } | null = null;

  issue(
    action: SendAction,
    path: string,
    model: string | null,
    now: number,
    account?: () => boolean,
  ): void {
    this.grant = {
      action: action === 'background' ? 'send' : action,
      path,
      model,
      expires: now + 15_000,
      account,
    };
  }

  allows(action: NetworkAction, path: string, model: string | null, now: number): boolean {
    const grant = this.grant;
    return (
      !!grant &&
      grant.expires >= now &&
      grant.action === action &&
      grant.path === path &&
      grant.model === model &&
      (!grant.account || grant.account())
    );
  }

  dispatched(action: NetworkAction): void {
    if (this.grant?.action === action) this.grant = null;
  }

  revoke(): void {
    this.grant = null;
  }
}
