import { composer } from '../page.ts';
import { firstCommittedProps } from '../react.ts';

export interface SubmissionMode {
  busy: boolean;
  submitBlocked: boolean;
  streamingReply: boolean;
  steer: boolean;
}

/**
 * 官网把普通发送和插话放在同一个 submit 按钮上，外观可能都写 Send。
 * 只有当前已提交的 composer 明确支持插话时才使用它。原生队列、
 * 停止中和只读状态都会改变按钮的语义，故此处一并核实。
 */
export function nativeSubmissionMode(doc: Document): SubmissionMode | null {
  const form = composer(doc);
  if (!form) return null;
  const props = firstCommittedProps(
    form,
    (value) =>
      typeof value.isSteeringEnabled === 'boolean' &&
      typeof value.isStreaming === 'boolean' &&
      typeof value.isSubmitting === 'boolean' &&
      typeof value.canQueueNativeAnswerSubmission === 'boolean' &&
      typeof value.onSubmit === 'function',
  );
  if (!props) return null;
  const busy =
    props.isStreaming === true || props.isSubmitting === true || props.isStopping === true;
  return {
    busy,
    submitBlocked: !!(
      props.isSubmitting ||
      props.isStopping ||
      props.disableSubmit ||
      props.readOnly
    ),
    streamingReply: props.isStreaming === true && !props.isSubmitting && !props.isStopping,
    steer:
      busy &&
      props.isSteeringEnabled === true &&
      props.isStopping === false &&
      props.canQueueNativeAnswerSubmission === false &&
      props.disableSubmit !== true &&
      props.readOnly !== true,
  };
}
