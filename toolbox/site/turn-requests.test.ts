import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Window as Browser } from 'happy-dom';
import { guardTurnRequests, observeTurnRequests, type TurnObservation } from './turn-requests.ts';
import { requestMetadata, routeKind } from './turn-metadata.ts';
import { TurnStreamBoundary } from './turn-stream.ts';

function page(native: typeof fetch): Window & typeof globalThis {
  return {
    fetch: native,
    location: new URL('https://chatgpt.com/'),
    crypto,
    console,
  } as unknown as Window & typeof globalThis;
}
const send = 'https://chatgpt.com/backend-api/f/conversation';

test('只认同源派发所用的路径与方法，历史读取、准备与续传能区分', () => {
  assert.equal(routeKind('/backend-api/f/conversation', 'POST'), 'send');
  assert.equal(routeKind('/backend-api/f/conversation', 'GET'), null);
  assert.equal(routeKind('/backend-api/f/conversation/prepare', 'POST'), 'prepare');
  assert.equal(routeKind('/backend-api/conversation/resume', 'GET'), 'resume');
  assert.equal(routeKind('/backend-api/conversation/history', 'POST'), null);
  assert.equal(routeKind('/backend-api/steer_turn', 'POST'), 'steer');
});

test('模型记录只取允许的字段，普通正文、长文本和附件不进入事件', () => {
  const raw = JSON.stringify({
    model: 'gpt-6-pro',
    thinking_effort: 'high',
    conversation_id: 'c1',
    messages: [{ id: 'u1', author: { role: 'user' }, content: { parts: ['private sample'] } }],
  });
  assert.deepEqual(requestMetadata(raw, '/c/c1'), {
    model: 'gpt-6-pro',
    effort: 'high',
    conversationId: 'c1',
    messageId: 'u1',
    mode: 'chat',
  });
  assert.equal(requestMetadata('{"model":"very sensitive text"}', '/').model, null);
  assert.equal(requestMetadata('{"model":"a-wm"}', '/').mode, 'chat');
  assert.equal(requestMetadata(null, '/').mode, 'unknown');
});

test('观察保留原始 Promise 和请求体，两个订阅只观察同一次派发并可完整卸载', async () => {
  const originalResponse = new Response('{}', { status: 200 });
  const originalPromise = Promise.resolve(originalResponse);
  const inputs: unknown[] = [];
  const native = function (_input: RequestInfo | URL, init?: RequestInit) {
    inputs.push(init);
    return originalPromise;
  };
  const win = page(native);
  const a = new AbortController();
  const b = new AbortController();
  const events: TurnObservation[] = [];
  observeTurnRequests(win, a.signal, (e) => events.push(e));
  const onlyWrapper = win.fetch;
  observeTurnRequests(
    win,
    b.signal,
    () => {
      throw new Error('合成回调错误');
    },
    () => {},
  );
  assert.equal(win.fetch, onlyWrapper);
  const init = { method: 'POST', body: '{"model":"gpt-6-pro"}' };
  const actual = win.fetch(send, init);
  assert.equal(actual, originalPromise);
  assert.equal(await actual, originalResponse);
  assert.equal(inputs[0], init);
  assert.deepEqual(
    events.map((e) => e.phase),
    ['dispatch', 'response'],
  );
  assert.equal(events[0]?.requestId, events[1]?.requestId);
  a.abort();
  assert.equal(win.fetch, onlyWrapper);
  b.abort();
  assert.equal(win.fetch, native);
});

test('预设核验拒绝时官网没有收到发送，订阅方也不会收到 dispatch', async (t) => {
  let sends = 0;
  const browser = new Browser({ url: 'https://chatgpt.com/' });
  t.after(() => browser.happyDOM.close());
  const win = browser as unknown as Window & typeof globalThis;
  win.fetch = async () => {
    sends += 1;
    return new Response('{}');
  };
  const guard = new AbortController();
  const accounting = new AbortController();
  const events: TurnObservation[] = [];
  const denied: string[] = [];
  observeTurnRequests(win, accounting.signal, (event) => events.push(event), undefined, {
    blocked: (event, reason) => denied.push(event.kind + ' ' + reason),
  });
  guardTurnRequests(win, guard.signal, (e) =>
    e.model === 'correct' ? null : '没有核对到选中的档位',
  );
  await assert.rejects(win.fetch(send, { method: 'POST', body: '{"model":"other"}' }), {
    name: 'AbortError',
  });
  assert.equal(sends, 0);
  assert.equal(events.length, 0);
  assert.deepEqual(denied, ['send 没有核对到选中的档位']);
  await win.fetch(send, { method: 'POST', body: '{"model":"correct"}' });
  assert.equal(sends, 1);
  assert.equal(events.length, 2);
  await win.fetch('https://other.example/backend-api/f/conversation', {
    method: 'POST',
    body: '{}',
  });
  assert.equal(sends, 2);
  assert.equal(events.length, 2);
  guard.abort();
  accounting.abort();
});

test('分段正文、再次思考及生图的消息级结束都不能提前结束整轮', () => {
  const stream = new TurnStreamBoundary();
  const push = (packet: unknown) => stream.push('data: ' + JSON.stringify(packet) + '\r\n\r\n');
  push({
    message: { author: { role: 'assistant' }, status: 'finished_successfully', end_turn: true },
  });
  push({ type: 'message_stream_complete' });
  push({ message: { author: { role: 'tool' }, status: 'finished_successfully', end_turn: true } });
  stream.push('data: [DONE]\r\n\r\n');
  assert.equal(stream.terminal, false);
  assert.equal(stream.protocolComplete, false);
  stream.push('data: {"type":"turn_com');
  stream.push('plete"}\r');
  stream.push('\n\r\n');
  assert.equal(stream.terminal, true);
  push({ turn_state: 'in_progress' });
  assert.equal(stream.terminal, false);
  push({ message: { content: { parts: ['{"type":"turn_complete"}'] } } });
  assert.equal(stream.terminal, false);
});

test('未收到 SSE 完整空行的截断帧不会把轮次判成完成', () => {
  const stream = new TurnStreamBoundary();
  stream.push('data: {"turn_state":"complete"}\n');
  assert.equal(stream.terminal, false);
  stream.push('\n');
  assert.equal(stream.terminal, true);
});

test('官网发完整结束标记后主动取消 fetch，保留这一轮成功的逻辑终点', async () => {
  const chunks = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(
        new TextEncoder().encode(
          'data: {"type":"message_stream_complete"}\n\ndata: {"type":"conversation_detail_metadata"}\n\ndata: [DONE]\n\n',
        ),
      );
      setTimeout(() => controller.error(new DOMException('cancelled', 'AbortError')), 25);
    },
  });
  const win = page(
    async () => new Response(chunks, { headers: { 'Content-Type': 'text/event-stream' } }),
  );
  const ac = new AbortController();
  const end = Promise.withResolvers<TurnObservation>();
  observeTurnRequests(win, ac.signal, (event) => {
    if (event.phase === 'stream-end' || event.phase === 'stream-error') end.resolve(event);
  });
  await win.fetch(send, { method: 'POST', body: '{}' });
  const event = await end.promise;
  assert.equal(event.phase, 'stream-end');
  assert.equal(event.terminal, true);
  ac.abort();
});

test('超长 SSE 帧的后半行不会制造合成终态，下一帧仍能识别', () => {
  const stream = new TurnStreamBoundary();
  stream.push('data: ' + 'x'.repeat(50_000) + '\ndata: {"type":"turn_complete"}\n\n');
  assert.equal(stream.terminal, false);
  stream.push('data: {"type":"turn_complete"}\n\n');
  assert.equal(stream.terminal, true);
});

test('只订阅派发时完全不复制官网响应流', async () => {
  const response = new Response('data: [DONE]\n\n', {
    headers: { 'content-type': 'text/event-stream' },
  });
  let copies = 0;
  const clone = response.clone.bind(response);
  response.clone = () => {
    copies++;
    return clone();
  };
  const win = page(async () => response);
  const ac = new AbortController();
  observeTurnRequests(
    win,
    ac.signal,
    () => {},
    () => {},
    { streams: false },
  );
  await win.fetch(send, { method: 'POST', body: '{}' });
  assert.equal(copies, 0);
  ac.abort();
});

test('流副本读完时不影响官网消费自己的原生响应', async () => {
  const raw = 'data: {"type":"turn_complete"}\n\ndata: [DONE]\n\n';
  const response = new Response(raw, { headers: { 'content-type': 'text/event-stream' } });
  const win = page(async () => response);
  const ac = new AbortController();
  const ended = Promise.withResolvers<TurnObservation>();
  observeTurnRequests(win, ac.signal, (event) => {
    if (event.phase === 'stream-end') ended.resolve(event);
  });
  const result = await win.fetch(send, { method: 'POST', body: '{"model":"gpt-6-pro"}' });
  assert.equal(await result.text(), raw);
  assert.equal((await ended.promise).terminal, true);
  ac.abort();
});
