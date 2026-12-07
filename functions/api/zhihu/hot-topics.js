import {
  formatError,
  handleZhihuHotTopics,
  jsonResponse,
  optionsResponse,
} from '../../../lib/ai.js';

export function onRequestOptions() {
  return optionsResponse();
}

export async function onRequestGet(context) {
  try {
    const result = await handleZhihuHotTopics(context.env);
    return jsonResponse(result, 200);
  } catch (err) {
    const { status, error } = formatError(err);
    return jsonResponse({ error }, status);
  }
}
