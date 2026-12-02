/**
 * TON DU TRAJET selon le trafic annoncé par le serveur (Style Verre) : blanc quand ça roule,
 * orange quand c'est dense, rouge quand c'est bouché. Fonction pure, testée.
 */
export type TonTrafic = 'blanc' | 'orange' | 'rouge';

export function tonTrafic(trafic?: string | null): TonTrafic {
  const t = (trafic ?? '').toLowerCase();
  if (/jam|bouch|embout|heavy|bloqu/.test(t)) return 'rouge';
  if (/dense|ralent|moder|charg/.test(t)) return 'orange';
  return 'blanc';
}
