export interface UnansweredQuestion {
  question: string;
  category: "sin_informacion" | "fuera_de_alcance";
  times: number;
  lastAskedAt: string | null;
  conversationId: string | null;
  answerSnippet: string | null;
}

export interface UnansweredReport {
  agentKey: string;
  scannedMessages: number;
  truncated: boolean;
  items: UnansweredQuestion[];
}
