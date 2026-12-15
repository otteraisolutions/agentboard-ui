import { apiPut } from "@/lib/api/client";

export interface ContactLabel {
  contact: string;
  label: string;
}

/** Clave estable de un contacto: igual que en el servidor (teléfono -> dígitos; identificador -> tal cual). */
export function contactKey(value: string): string {
  const trimmed = value.trim();
  return /^\+?[\d\s().-]*$/.test(trimmed) ? trimmed.replace(/\D/g, "") : trimmed;
}

export const isPhoneLike = (value: string) => /^\+?[\d\s().-]*$/.test(value.trim());

export const contactLabelsApi = {
  /** Una etiqueta vacía quita la etiqueta. */
  set: (agentKey: string, contact: string, label: string) =>
    apiPut<ContactLabel>(`/agents/${agentKey}/contact-labels`, { contact, label }),
};
