/**
 * CENTRE DE COMMANDE ORION (tableau de bord, Style Verre v2) — la grille « bento » d'une salle
 * de supervision : à gauche la télémétrie de la flotte (filtres par véhicule ORION, En ligne /
 * Hors ligne, efficacité opérationnelle sur 24 h, pods des véhicules), à droite la carte
 * satellite d'Abidjan plein cadre avec la carte flottante du véhicule choisi et le panneau
 * d'alertes, en bas l'activité par commune et le volume de passagers du jour.
 *
 * Données RÉELLES du serveur (GET /admin/dashboard, rafraîchi toutes les 4 s) : rien n'est
 * inventé. Quand la flotte est vide, les cartes le disent.
 */
import { useMemo, useState, type ReactNode } from 'react';
import type { CourseActive, EtatTableau } from './types';
import { communeDe } from './communes';
import { familleDe, fractionDuJour, minutes } from './outils';
import { PodVehicule } from '../components/PodVehicule';
import { CarteAlerte, ChiffreVerre, CourbeVerre, Nombre, PaliersVerre, TitreVerre, TuileKpi } from '../components/verreUi';
import { FloatingKpiCard, GlassCard, GlassPillButton } from '../components/verre/GlassCard';
import { carteActive } from '../components/carteCommandes';
import { useEconomie } from '../economieDonnees';

const fcfa = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} F`;

type Filtre = 'tous' | 'berline' | 'scooter' | 'cargo';
const FILTRES: Array<{ id: Filtre; libelle: string }> = [
  { id: 'tous', libelle: 'Toute la flotte' }, { id: 'berline', libelle: 'Berlines' }, { id: 'scooter', libelle: 'Scooters' }, { id: 'cargo', libelle: 'Cargos' },
];
export { familleDe };

export function CommandCenter({ etat, carte, bas, selection, onSelection, filtre, onFiltre, maintenant }: {
  etat: EtatTableau;
  /** La carte de la flotte (CarteFlotte), rendue par le parent. */
  carte: ReactNode;
  /** Les panneaux du bas de page (journal, encaissements). */
  bas?: ReactNode;
  selection: string | null; onSelection: (id: string | null) => void;
  filtre: Filtre; onFiltre: (f: Filtre) => void;
  maintenant: Date;
}) {
  const [alertesRepliees, setAlertesRepliees] = useState(false);
  const economie = useEconomie();
  const a = etat.aujourdhui;
  const flotte = etat.flotte;
  const filtree = useMemo(() => flotte.filter((v) => filtre === 'tous' || familleDe(v) === filtre), [flotte, filtre]);
  const parConducteur = useMemo(() => new Map(etat.coursesActives.filter((c) => c.conducteur).map((c) => [c.conducteur as string, c])), [etat.coursesActives]);
  const comptes = useMemo(() => ({
    berline: flotte.filter((v) => familleDe(v) === 'berline').length,
    scooter: flotte.filter((v) => familleDe(v) === 'scooter').length,
    cargo: flotte.filter((v) => familleDe(v) === 'cargo').length,
  }), [flotte]);
  const enLigne = etat.conducteurs.enLigne;
  const horsLigne = Math.max(0, etat.conducteurs.total - enLigne);
  const commandes = Math.max(0, a.commandes);
  const terminees = a.courses + a.livraisons;
  // Efficacité opérationnelle : part des commandes du jour menées à terme (sans annulation).
  const efficacite = commandes > 0 ? (terminees / commandes) * 100 : null;
  const parHeure = etat.parHeure.map((h) => h.courses + h.livraisons);
  const heureCourante = maintenant.getHours();
  const moyenne = parHeure.length ? parHeure.reduce((s, n) => s + n, 0) / Math.max(1, heureCourante + 1) : 0;
  const pic = parHeure.reduce((m, n, i) => (n > parHeure[m]! ? i : m), 0);
  const charge = enLigne > 0 ? Math.round((etat.conducteurs.enCourse / enLigne) * 100) : 0;
  const choisi = selection ? flotte.find((v) => v.id === selection) ?? null : null;
  const approches = etat.approcheParCommune ?? [];
  const courseChoisie = choisi ? parConducteur.get(choisi.nom) ?? null : null;

  // Activité par commune : véhicules disponibles, en course, courses en recherche d'un chauffeur.
  const communes = useMemo(() => {
    const m = new Map<string, { dispo: number; enCourse: number; demande: number }>();
    const ligne = (nom: string) => { let l = m.get(nom); if (!l) { l = { dispo: 0, enCourse: 0, demande: 0 }; m.set(nom, l); } return l; };
    for (const v of flotte) { const l = ligne(communeDe(v)); if (v.enCourse) l.enCourse += 1; else l.dispo += 1; }
    for (const c of etat.coursesActives) if (!c.conducteur) ligne(communeDe(c.origine)).demande += 1;
    return [...m.entries()].map(([nom, l]) => ({ nom, ...l, total: l.dispo + l.enCourse + l.demande })).sort((x, y) => y.total - x.total);
  }, [flotte, etat.coursesActives]);
  // Recommandation automatique : une commune où des clients cherchent sans véhicule libre, une autre où des véhicules attendent.
  const recommandation = useMemo(() => {
    const manque = communes.filter((c) => c.demande > 0 && c.dispo === 0).sort((x, y) => y.demande - x.demande)[0];
    const reserve = communes.filter((c) => c.dispo >= 2).sort((x, y) => y.dispo - x.dispo)[0];
    if (!manque || !reserve || manque.nom === reserve.nom) return null;
    const n = Math.min(manque.demande, Math.max(1, reserve.dispo - 1));
    return `Redéployer ${n} véhicule${n > 1 ? 's' : ''} disponible${n > 1 ? 's' : ''} de ${reserve.nom} vers ${manque.nom} (${manque.demande} client${manque.demande > 1 ? 's' : ''} en attente).`;
  }, [communes]);
  const fortes = communes.filter((c) => c.demande > 0).slice(0, 3);
  // Volume du jour par créneau de quatre heures, écart par rapport au créneau précédent.
  const paliers = useMemo(() => {
    const creneaux = [0, 4, 8, 12, 16, 20].map((h0) => ({ libelle: `${String(h0).padStart(2, '0')}h`, valeur: parHeure.slice(h0, h0 + 4).reduce((s, n) => s + n, 0), h0 }));
    return creneaux.filter((c) => c.h0 <= heureCourante).map((c, i, arr) => ({ libelle: c.libelle, valeur: c.valeur, delta: i > 0 && arr[i - 1]!.valeur > 0 ? ((c.valeur - arr[i - 1]!.valeur) / arr[i - 1]!.valeur) * 100 : null }));
  }, [parHeure, heureCourante]);
  const partLivraisons = terminees > 0 ? Math.round((a.livraisons / terminees) * 100) : 0;
  const zoom = (d: number) => carteActive()?.zoomer(d);
  const recentrer = () => carteActive()?.recentrer();

  return (
    <main className="cc">
      <aside className="cc-gauche">
        <div className="cc-filtres" role="tablist" aria-label="Véhicules">
          {FILTRES.map((f) => (
            <GlassPillButton key={f.id} actif={filtre === f.id} onClick={() => onFiltre(f.id)}>
              {f.id === 'tous' ? `${flotte.length} ` : f.id === 'berline' ? `${comptes.berline} ` : f.id === 'scooter' ? `${comptes.scooter} ` : `${comptes.cargo} `}{f.libelle}
            </GlassPillButton>
          ))}
        </div>
        <div className="cc-kpis">
          <TuileKpi libelle="En ligne" valeur={enLigne} ton="ok" detail={`${etat.conducteurs.enCourse} en course`} />
          <TuileKpi libelle="Hors ligne" valeur={horsLigne} ton={horsLigne > 0 ? 'danger' : 'neutre'} detail={`${etat.conducteurs.total} inscrits`} />
        </div>
        <GlassCard classe="cc-efficacite" titre="Efficacité opérationnelle" sousTitre={commandes ? `${terminees} course${terminees > 1 ? 's' : ''} terminée${terminees > 1 ? 's' : ''} sur ${commandes} commande${commandes > 1 ? 's' : ''}` : 'Aucune commande pour l’instant'} onOuvrir={() => { window.location.hash = '#objectifs'; }}>
          {efficacite === null
            ? <ChiffreVerre valeur="—" unite="%" />
            : <ChiffreVerre valeur={Math.floor(efficacite)} decimales={`.${Math.round((efficacite % 1) * 10)}`} unite="%" />}
          <div className="cc-cible"><span>Commandes par heure</span><span>Moyenne : {moyenne.toFixed(1)}</span></div>
          <CourbeVerre valeurs={parHeure} libelles={etat.parHeure.map((h) => `${String(h.heure).padStart(2, '0')}:00`)}
            graduations={['25%', '50%', '75%', '100%']} cible={moyenne} accentDebut={5} fenetre={[Math.max(0, pic - 1), Math.min(parHeure.length - 1, pic + 1)]} hauteur={150} />
        </GlassCard>
        <div className="cc-pods">
          {filtree.length === 0 && <p className="tb-vide">Aucun véhicule {filtre === 'tous' ? 'en service' : 'de cette famille en service'} pour le moment.</p>}
          {filtree.slice(0, 6).map((v) => {
            const course = parConducteur.get(v.nom) ?? null;
            const famille = familleDe(v);
            // Télémétrie RÉELLE de l'appareil : rien n'est affiché tant que l'app ne l'a pas envoyée.
            const silenceMin = v.vuLe ? (maintenant.getTime() - Date.parse(v.vuLe)) / 60_000 : null;
            // Un véhicule à l'arrêt n'envoie sa position que de loin en loin : silence au-delà de 5 min.
            const muet = silenceMin !== null && silenceMin > 5;
            const gps = muet ? false : v.precision != null ? v.precision <= 80 : undefined;
            const reseau = v.reseau ? !/^(slow-2g|2g)$/.test(v.reseau) : undefined;
            const segments = [
              ...(v.enServiceDepuis ? [{ debut: fractionDuJour(v.enServiceDepuis), fin: fractionDuJour(maintenant), ton: 'service' as const }] : []),
              ...(v.coursesDuJour ?? []).map((c) => ({ debut: fractionDuJour(c.debut), fin: c.fin ? fractionDuJour(c.fin) : fractionDuJour(maintenant), ton: c.service })),
            ];
            return (
              <PodVehicule key={v.id} toujours compact classe={selection === v.id ? 'on' : ''}
                titre={v.nom} hash={v.id} date={course ? course.trajet : `${communeDe(v)} · ${v.moto ? 'scooter' : v.categorie}`}
                vehicule={famille === 'scooter' ? 'scooter' : famille === 'cargo' ? 'suv' : 'berline'}
                badge={course ? { lettre: course.service === 'livraison' ? 'L' : 'C', numero: course.id.replace(/[^a-z0-9]/gi, '').slice(-5).toUpperCase() } : undefined}
                etat={v.enCourse ? { libelle: course?.service === 'livraison' ? 'En livraison' : 'En course', ton: 'bleu' } : { libelle: 'Disponible', ton: 'ok' }}
                gps={gps} gpsLibelle={v.precision != null ? `GPS ±${Math.round(v.precision)} m` : 'GPS'} sansSignal={silenceMin !== null ? `Aucun signal · ${Math.round(silenceMin)} min` : 'Aucun signal'}
                reseau={reseau} reseauLibelle={(v.reseau ?? '').toUpperCase()} batterie={v.batterie}
                carte={{ trace: course?.itineraire ?? (course ? [course.origine, course.destination] : null), point: course?.position ?? { lat: v.lat, lng: v.lng }, titre: course ? course.client : communeDe(v), adresse: course ? fcfa(course.montant) : 'Position du véhicule', tuiles: !economie }}
                ligneTemps={{ position: (maintenant.getHours() * 60 + maintenant.getMinutes()) / 1440, segments }}
                onOuvrir={() => onSelection(selection === v.id ? null : v.id)} />
            );
          })}
        </div>
      </aside>

      <section className="cc-droite">
        <div className="cc-carte">
          {carte}
          <div className="cc-carte-haut">
            <TitreVerre gris="Supervision" blanc="du trafic" taille="l" />
            <div className="cc-carte-pilules">
              <GlassPillButton chevron icone={<IconVoiturePilule />} onClick={() => onSelection(null)} actif={Boolean(choisi)}>{choisi ? choisi.nom : 'Tous les véhicules'}</GlassPillButton>
              <GlassPillButton icone={<IconCartePilule />} chevron>Zone : Abidjan</GlassPillButton>
            </div>
          </div>
          {choisi
            ? <FloatingKpiCard classe="cc-kpi-flottant" libelle={choisi.nom} sousLibelle={courseChoisie ? `${courseChoisie.trajet} · ${courseChoisie.client}` : `Disponible · ${communeDe(choisi)}`}
                valeur={courseChoisie ? fcfa(courseChoisie.montant) : '—'} onOuvrir={() => onSelection(null)} />
            : <FloatingKpiCard classe="cc-kpi-flottant" libelle="Charge de la flotte" sousLibelle={`${etat.conducteurs.enCourse} en course · ${enLigne} en ligne`} valeur={charge} unite="%" />}
          <div className="cc-zoom">
            <button type="button" aria-label="Zoom avant" onClick={() => zoom(1)}>+</button>
            <button type="button" aria-label="Recentrer" onClick={recentrer}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg></button>
            <button type="button" aria-label="Zoom arrière" onClick={() => zoom(-1)}>−</button>
          </div>
          <div className={`cc-alertes${alertesRepliees ? ' replie' : ''}`}>
            <CarteAlerte ton={etat.securite.alertesOuvertes > 0 ? 'rouge' : 'orange'} titre="Avertissement"
              sousTitre={<>{etat.securite.alertesOuvertes > 0 ? `${etat.securite.alertesOuvertes} alerte${etat.securite.alertesOuvertes > 1 ? 's' : ''} ouverte${etat.securite.alertesOuvertes > 1 ? 's' : ''}` : 'Aucune alerte ouverte'} · {etat.enDirect.enRecherche} en recherche</>}
              onOuvrir={() => setAlertesRepliees((r) => !r)}
              lignes={alertesRepliees ? [] : [
                ...(etat.enDirect.enRecherche > 0 ? [{ texte: `${etat.enDirect.enRecherche} client${etat.enDirect.enRecherche > 1 ? 's' : ''} en recherche de chauffeur`, quand: 'en direct', detail: fortes.length ? `Zones en tension : ${fortes.map((c) => `${c.nom} (${c.demande})`).join(', ')}` : undefined }] : []),
                ...(etat.securite.alertesOuvertes > 0 ? [{ texte: `${etat.securite.alertesOuvertes} alerte${etat.securite.alertesOuvertes > 1 ? 's' : ''} de sécurité ouverte${etat.securite.alertesOuvertes > 1 ? 's' : ''}`, quand: `${etat.securite.alertesDuJour} aujourd’hui`, detail: 'Prise en charge dans la console, session SAMU.' }] : []),
                { texte: 'Recommandation automatique', quand: 'règle ORION', detail: recommandation ?? 'Flotte et demande équilibrées : aucun redéploiement à proposer.' },
              ]} />
          </div>
        </div>
        <div className="cc-bas">
          {approches.length > 0 ? (
          <GlassCard titre="Temps d’approche par commune" sousTitre="médiane du jour, de l’attribution à l’arrivée au rendez-vous">
            <ul className="cc-communes">
              {approches.slice(0, 5).map((c) => {
                const max = Math.max(60, ...approches.map((x) => x.medianeSec));
                return (
                  <li key={c.commune}>
                    <span className="cc-commune-nom">{c.commune}</span>
                    <span className="cc-commune-barre"><i className={c.medianeSec > 900 ? 'demande' : 'dispo'} style={{ width: `${(c.medianeSec / max) * 100}%` }} /></span>
                    <span className="cc-commune-val">{minutes(c.medianeSec)}<b> · {c.courses}</b></span>
                  </li>
                );
              })}
            </ul>
          </GlassCard>
          ) : (
          <GlassCard titre="Activité par commune" sousTitre="aucune prise en charge mesurée aujourd’hui · véhicules disponibles · en course · clients en attente">
            {communes.length === 0 ? <p className="tb-vide">Aucun véhicule en service.</p> : (
              <ul className="cc-communes">
                {communes.slice(0, 5).map((c) => {
                  const max = Math.max(1, communes[0]!.total);
                  return (
                    <li key={c.nom}>
                      <span className="cc-commune-nom">{c.nom}</span>
                      <span className="cc-commune-barre">
                        <i className="dispo" style={{ width: `${(c.dispo / max) * 100}%` }} />
                        <i className="course" style={{ width: `${(c.enCourse / max) * 100}%` }} />
                        <i className="demande" style={{ width: `${(c.demande / max) * 100}%` }} />
                      </span>
                      <span className="cc-commune-val">{c.dispo} · {c.enCourse}{c.demande ? <b> · {c.demande}</b> : ''}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </GlassCard>
          )}
          <GlassCard titre="Volume passagers du jour" sousTitre={`${a.courses} course${a.courses > 1 ? 's' : ''} · ${a.livraisons} livraison${a.livraisons > 1 ? 's' : ''} · ${fcfa(a.chiffreAffaires)}`}>
            <Nombre n={terminees} unite="aujourd’hui" />
            <div className="cc-part"><span>Part des livraisons</span><i><b style={{ width: `${partLivraisons}%` }} /></i><span>{partLivraisons} %</span></div>
            {paliers.length > 1 ? <PaliersVerre paliers={paliers} hauteur={130} /> : <p className="tb-vide">Les paliers se dessinent au fil de la journée.</p>}
          </GlassCard>
        </div>
        {bas}
      </section>
    </main>
  );
}

const IconVoiturePilule = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 16V12l2-5h10l2 5v4M3 16h18M7 19v-3M17 19v-3M5 12h14" /></svg>;
const IconCartePilule = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" /><path d="M9 4v14M15 6v14" /></svg>;

export type { Filtre as FiltreFlotte, CourseActive };
