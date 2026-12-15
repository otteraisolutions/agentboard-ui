import { apiGet } from "@/lib/api/client";
import { buildQuery } from "@/lib/api/query";
import { UnansweredReport } from "@/lib/types/unanswered";

export const unansweredApi = {
  get: (agentKey: string, params: { dateFrom?: string; dateTo?: string } = {}) =>
    apiGet<UnansweredReport>(`/agents/${agentKey}/unanswered${buildQuery(params)}`),
};
