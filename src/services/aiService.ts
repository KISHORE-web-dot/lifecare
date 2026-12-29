export interface AiChatHistoryPair {
  sender: string;
  text: string;
}

export async function streamHealthGuidance(
  prompt: string,
  languageCode: string,
  historyPairs: AiChatHistoryPair[],
  onChunk: (accumulatedText: string) => void,
  signal?: AbortSignal
): Promise<string> {
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, languageCode, historyPairs }),
    signal,
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({ error: 'AI request failed.' }));
    throw new Error(errBody.error || `AI request failed (${response.status})`);
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('text/event-stream') && response.body) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let accumulated = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payloadStr = trimmed.slice(5).trim();
        if (payloadStr === '[DONE]') continue;
        try {
          const payload = JSON.parse(payloadStr) as { delta?: string; error?: string };
          if (payload.error) {
            throw new Error(payload.error);
          }
          if (payload.delta) {
            accumulated += payload.delta;
            onChunk(accumulated);
          }
        } catch (parseErr) {
          if (parseErr instanceof Error && parseErr.message !== 'Unexpected end of JSON input') {
            throw parseErr;
          }
        }
      }
    }
    if (!accumulated.trim()) {
      throw new Error('AI assistant returned an empty response.');
    }
    return accumulated;
  }

  const data = (await response.json()) as { text?: string; error?: string };
  if (!data.text) {
    throw new Error(data.error || 'AI assistant returned an empty response.');
  }
  onChunk(data.text);
  return data.text;
}

export async function explainMedicalReportImage(
  imageBase64: string,
  mimeType: string,
  userQuestion: string,
  languageCode: string
): Promise<string> {
  const response = await fetch('/api/ai/analyze-report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64,
      mimeType,
      userQuestion,
      languageCode,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!response.ok || !data.text) {
    throw new Error(data.error || 'Could not analyze medical report image.');
  }
  return data.text;
}

export interface StructuredReportMarker {
  name: string;
  observedValue: string;
  referenceRange: string;
  status: 'NORMAL' | 'HIGH' | 'LOW' | 'NEEDS_REVIEW';
  explanation: string;
}

export interface StructuredReportAnalysis {
  reportTitle: string;
  reportCategory: 'LAB_REPORT' | 'PRESCRIPTION' | 'XRAY_SCAN' | 'DISCHARGE_SUMMARY';
  plainLanguageSummary: string;
  urgentWarning: boolean;
  urgentNotice: string;
  markers: StructuredReportMarker[];
  questionsForDoctor: string[];
  nextSteps: string[];
}

export async function analyzeMedicalReportStructured(params: {
  fileBase64?: string;
  mimeType?: string;
  reportText?: string;
  reportType?: string;
  userQuestion?: string;
  languageCode?: string;
}): Promise<StructuredReportAnalysis> {
  const response = await fetch('/api/ai/structured-report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await response.json().catch(() => ({}))) as {
    analysis?: StructuredReportAnalysis;
    error?: string;
  };
  if (!response.ok || !data.analysis) {
    throw new Error(data.error || 'Unable to analyze medical report.');
  }
  return data.analysis;
}
