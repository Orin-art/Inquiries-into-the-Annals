import {
  formatError,
  handleGenerateQuestion,
  jsonResponse,
  optionsResponse,
} from '../../../lib/ai.js';

export function onRequestOptions() {
  return optionsResponse();
}

export async function onRequestPost(context) {
  try {
    const body = await context.request.json().catch(() => ({}));
    const result = await handleGenerateQuestion(context.env, body);
    return jsonResponse(result, 200);
  } catch (err) {
    const { status, error } = formatError(err);
    return jsonResponse({ error }, status);
  }
}
