import { RoutingPreference } from '../../core/api/api-v1.models';

export const ROUTING_PREFERENCES: readonly {
  readonly value: RoutingPreference;
  readonly label: string;
  readonly hint: string;
}[] = [
  { value: 'AUTO', label: 'Auto', hint: 'O servidor escolhe o melhor caminho' },
  { value: 'FAST', label: 'Rápido', hint: 'Prioriza velocidade de resposta' },
  { value: 'QUALITY', label: 'Qualidade', hint: 'Prioriza a melhor resposta' },
  { value: 'PRIVATE', label: 'Privado', hint: 'Prioriza privacidade no roteamento' },
];

export function isRoutingPreference(value: unknown): value is RoutingPreference {
  return ROUTING_PREFERENCES.some((option) => option.value === value);
}

/**
 * Linha discreta com o modelo que o servidor diz ter usado.
 * Sem modelId/providerId (backend antigo) devolve null e a
 * tela simplesmente não mostra nada.
 */
export function formatModelProvider(
  modelId?: string | null,
  providerId?: string | null,
): string | null {
  const model = modelId?.trim();
  const provider = providerId?.trim();
  if (model && provider) {
    return `modelo: ${model} · ${provider}`;
  }
  if (model) {
    return `modelo: ${model}`;
  }
  if (provider) {
    return `provedor: ${provider}`;
  }
  return null;
}
