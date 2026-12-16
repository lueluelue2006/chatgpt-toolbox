/** 这份摘要用于关联本次派发、回复和队列，不包含用户的消息、附件、回复正文、请求头或账号凭据。 */
export type TurnKind = 'prepare' | 'send' | 'steer' | 'stop' | 'resume';
export type TurnMode = 'chat' | 'live' | 'unknown';
export type TurnPhase = 'dispatch' | 'response' | 'stream-end' | 'stream-error' | 'network-error';

export interface TurnObservation {
  requestId: string;
  kind: TurnKind;
  phase: TurnPhase;
  /** 事件时间与原始派发时间均为 Unix 毫秒。prepare 和 send 分别有自己的 requestId。 */
  at: number;
  dispatchedAt: number;
  mode: TurnMode;
  model: string | null;
  effort: string | null;
  /** 仅供当前页面关联轮次，写入持久化账本前使用单向摘要。 */
  conversationId: string | null;
  messageId: string | null;
  /** 仅用于核对行内编辑实际提交的位置，不读取正文。 */
  parentMessageId?: string;
  /** 重新生成可以复用用户消息；此时由稳定的本次请求标识分辨两次生成。 */
  operation?: string;
  /** 官网会把页底输入框标作 composer；行内编辑由当前页面提交的表单进一步核对。 */
  origin?: 'composer' | 'message-edit' | 'other';
  clientRequestId?: string;
  /** 有消息数组且全是工具/助手回传时，不是新的聊天提问。 */
  internalContinuation?: boolean;
  /** 分页前端为线性视图创建的占位父节点，服务器无法把它当作真实的分支位置。 */
  paginationParent?: boolean;
  httpStatus: number | null;
  /** 站点的轮次完成控制消息。HTTP 成功、流关闭和传输结束符分别有独立含义。 */
  terminal: boolean;
  /** 完整 final-channel 助手消息、无损 SSE 帧边界、传输结束符是三件不同的事。 */
  finalAssistant?: boolean;
  cleanStream?: boolean;
  transportDone?: boolean;
  /** 本轮生成图片时，官网实际使用的提示词，按图片文件编号对应。只在内存里用，不存储。 */
  imagePrompts?: readonly (readonly [file: string, prompt: string])[];
}

type JsonObject = Record<string, unknown>;

export function object(value: unknown): JsonObject | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as JsonObject)
    : null;
}

/** 标识符须是短的机器值，误传正文时不让它进入诊断、模型分组或存储。 */
export function machineId(value: unknown): string | null {
  return typeof value === 'string' && /^[a-zA-Z0-9_.:-]{1,160}$/.test(value) ? value : null;
}

export function routeKind(path: string, method: string): TurnKind | null {
  const base =
    /^\/backend-api\/(?:f\/)?(conversation(?:\/(?:prepare|resume|stop|steer_turn))?|steer_turn)\/?$/.exec(
      path,
    );
  if (!base) return null;
  const action = base[1];
  if (action?.endsWith('/resume')) return method === 'GET' || method === 'POST' ? 'resume' : null;
  if (method !== 'POST') return null;
  if (action?.endsWith('/prepare')) return 'prepare';
  if (action?.endsWith('steer_turn')) return 'steer';
  if (action?.endsWith('/stop')) return 'stop';
  return 'send';
}

/** -wm 结尾的模型是合并后的普通型号，不代表另一种模式。 */
function chatMode(body: JsonObject | null, pagePath: string): TurnMode {
  const declared = machineId(object(body?.conversation_mode)?.kind ?? body?.mode)?.toLowerCase();
  if (
    declared?.includes('voice') ||
    declared === 'live' ||
    /^\/(?:voice|live)(?:\/|$)/.test(pagePath)
  )
    return 'live';
  if (declared === 'chat' || declared === 'primary_assistant') return 'chat';
  // 对话端点也可能服务于其它模式。只有在正常聊天路由上才采用 Chat 的默认语义。
  if (body && (pagePath === '/' || /^\/(?:c|g)\/[^/]+/.test(pagePath))) return 'chat';
  return 'unknown';
}

function bodyObject(body: BodyInit | null | undefined): JsonObject | null {
  // 只检查官网已提供的字符串 JSON。FormData 和 Request 自有流必须留给原生 fetch 单次消费。
  if (typeof body !== 'string' || body.length > 4_000_000) return null;
  try {
    return object(JSON.parse(body) as unknown);
  } catch {
    return null;
  }
}

type Start = Pick<
  TurnObservation,
  | 'mode'
  | 'model'
  | 'effort'
  | 'conversationId'
  | 'messageId'
  | 'parentMessageId'
  | 'operation'
  | 'origin'
  | 'clientRequestId'
  | 'internalContinuation'
  | 'paginationParent'
>;

export function requestMetadata(rawBody: BodyInit | null | undefined, pagePath: string): Start {
  const body = bodyObject(rawBody);
  const model = machineId(body?.model);
  const messages: unknown[] = Array.isArray(body?.messages) ? body.messages : [];
  // 只读取这次提交的最后一个用户消息标识，绝不访问 message.content。
  const last = messages.findLast((entry) => object(object(entry)?.author)?.role === 'user');
  const operation = machineId(body?.action);
  const trigger = machineId(object(body?.turn_attribution)?.turn_trigger);
  const clientRequestId = machineId(body?.client_request_id);
  const parent = machineId(body?.parent_message_id);
  return {
    model,
    ...(parent ? { parentMessageId: parent } : {}),
    ...(typeof body?.conversation_id === 'string' &&
    body.parent_message_id === 'paginated-root:' + body.conversation_id
      ? { paginationParent: true }
      : {}),
    effort: machineId(body?.thinking_effort ?? body?.reasoning_effort),
    mode: chatMode(body, pagePath),
    conversationId: machineId(body?.conversation_id),
    messageId: machineId(object(last)?.id ?? body?.user_message_id ?? body?.message_id),
    ...(operation ? { operation } : {}),
    ...(trigger ? { origin: trigger === 'composer' ? 'composer' : 'other' } : {}),
    ...(clientRequestId ? { clientRequestId } : {}),
    ...(messages.length &&
    messages.every((m) => {
      const role = object(object(m)?.author)?.role;
      return role === 'tool' || role === 'assistant';
    })
      ? { internalContinuation: true }
      : {}),
  };
}
