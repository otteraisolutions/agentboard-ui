import { apiDelete, apiGet, apiPost } from "@/lib/api/client";

export interface InternalNumber {
  id: number;
  phoneNumber: string;
  label: string | null;
  createdAt: string | null;
}

export const digitsOf = (phone: string) => phone.replace(/\D/g, "");

export const internalNumbersApi = {
  list: (agentKey: string) => apiGet<InternalNumber[]>(`/agents/${agentKey}/internal-numbers`),
  add: (agentKey: string, phoneNumber: string) =>
    apiPost<InternalNumber>(`/agents/${agentKey}/internal-numbers`, { phoneNumber }),
  remove: (agentKey: string, id: number) => apiDelete<void>(`/agents/${agentKey}/internal-numbers/${id}`),
  /** Quita la marca buscando el registro por los dígitos del teléfono. */
  async unmark(agentKey: string, phoneNumber: string) {
    const digits = digitsOf(phoneNumber);
    const match = (await internalNumbersApi.list(agentKey)).find((item) => item.phoneNumber === digits);
    if (match) await internalNumbersApi.remove(agentKey, match.id);
  },
};
