/**
 * POINT DE RENCONTRE / TRAJET (suivi de course, Style Verre) — une carte de verre qui montre
 * quelque chose de VRAI : la photo de la rue où attend le client (Street View, servie par le
 * serveur ORION : la clé Google reste chez lui) pendant l'approche, la carte du trajet une fois
 * en route. Quand le serveur n'a ni l'une ni l'autre, l'imagerie satellite réelle du secteur
 * tient lieu d'image — jamais une scène inventée.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { connexionCourse } from '../courseLive';
import { MiniCarte } from './verreUi';
import { useEconomie } from '../economieDonnees';

export function PointRencontre({ rideId, phase, point, trace, titre, sousTitre, legende, jeton, hauteur = 120, classe = '' }: {
  rideId: string | null;
  phase: 'enroute' | 'arrived' | 'inprogress' | 'completed';
  /** Le lieu montré (point de prise en charge, puis destination). */
  point: { lat: number; lng: number } | null;
  /** Tracé du trajet (pour la carte de repli). */
  trace?: Array<{ lat: number; lng: number }> | null;
  titre: ReactNode; sousTitre?: ReactNode; legende?: ReactNode;
  jeton: () => string | null;
  hauteur?: number; classe?: string;
}) {
  const economie = useEconomie();
  const [url, setUrl] = useState<string | null>(null);
  const enApproche = phase === 'enroute' || phase === 'arrived';
  useEffect(() => {
    setUrl(null);
    if (!rideId || economie) return;
    let annule = false;
    let cree: string | null = null;
    const cx = connexionCourse(jeton);
    void (enApproche ? cx.photoPointDeRencontre(rideId) : cx.carteTrajet(rideId)).then((b) => {
      if (annule || !b) return;
      cree = URL.createObjectURL(b);
      setUrl(cree);
    }).catch(() => undefined);
    return () => { annule = true; if (cree) URL.revokeObjectURL(cree); };
  }, [rideId, enApproche, economie, jeton]);
  return (
    <section className={`v-camera verre-carte v-rencontre ${classe}`}>
      <header className="v-glass-titres">
        <strong>{titre}</strong>
        {sousTitre && <span>{sousTitre}</span>}
      </header>
      <div className="v-rencontre-image" style={{ height: hauteur }}>
        {url
          ? <img src={url} alt="" draggable={false} />
          : <MiniCarte point={point} trace={trace} hauteur={hauteur} tuiles={!economie} />}
        {legende && <span className="v-camera-legende">{legende}</span>}
      </div>
    </section>
  );
}
