import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { OrionMap } from '../../components/OrionMap';
import { IconBolt, IconClock, IconCompass, IconLeaf, IconPin } from '../../icons';
import type { ZoneCarte } from '../../components/zonesCarte';
import { Objet, type Icone3D, type ObjetService } from '../../components/Vehicules';
import type { ScreenProps } from '../Driver';
import type { PrimeMois } from '../salarie';
import type { CarteService, QueueInfo, RideHistory, ZoneDemande } from '../types';
import { BellButton, Banner, PageHeader, Section, Stat, VehiculeChauffeur, type Tab } from '../ui';
import { fcfa, gammesLisibles, inOffPeak, km, meetsStandard, pct, TIER_LABEL, zoneAt } from '../format';
import { Alerts } from './Alerts';
import { Capacitor } from '@capacitor/core';
import { clientRecent, suivreBus } from '../../busTest';
import { tr } from '../i18n';
import { MeteoAccueil } from './Meteo';
import { affichageParDessus, demanderAffichageParDessus, gpsNatif, notificationsAutorisees, ouvrirReglagesPosition, preparerNotifications } from '../../arrierePlan';
import { IconBell } from '../../icons';
import { useStyleSur } from '../../theme';
import { CommandesCarte } from '../../components/CommandesCarte';
import { LogoGlyph } from '../../components/Logo';
import { GlassPillButton } from '../../components/verre/GlassCard';
import { PodVehicule } from '../../components/PodVehicule';

/**
 * ACCUEIL : mise en ligne / hors ligne / pause, position GPS, secteur courant (bonus,
 * standard minimal), file d'attente, gains du jour et zones à forte demande.
 */
export function Home({ app, unread, openNotices, onTab, onNaviguer }: ScreenProps & { onTab: (t: Tab) => void; onNaviguer: () => void }) {
  const { driverConfig, appConfig, position } = app;
  // Le shell n'affiche les onglets qu'une fois la fiche chargée.
  const driver = app.driver!;
  const [queue, setQueue] = useState<QueueInfo | null>(null);
  const [history, setHistory] = useState<RideHistory | null>(null);
  const [carte, setCarte] = useState<CarteService | null>(null);
  const [confirmSos, setConfirmSos] = useState(false);

  const online = driver.availability === 'online';
  const paused = driver.availability === 'paused';
  const onTrip = driver.availability === 'on_trip';
  const validated = driver.kycStatus === 'approved' || driver.kycStatus === 'active';
  const closed = appConfig ? !appConfig.open : false;
  const zone = useMemo(() => zoneAt(position, driverConfig.zones), [position, driverConfig.zones]);
  const lockedZone = driver.zoneLockId ? driverConfig.zones.find((z) => z.id === driver.zoneLockId) : null;
  const acceptance = (driver.offersReceived ?? 0) > 0 ? (driver.offersAccepted ?? 0) / (driver.offersReceived ?? 1) : null;
  const offPeak = inOffPeak(driverConfig);
  const photo = app.backend.photoSrc(driver);
  const locations = app.rentals.filter((r) => r.status === 'confirmee' || r.status === 'reservee' || r.status === 'en_cours').length;

  // Courses du jour (rafraîchies à chaque paiement reçu) et prime du mois.
  useEffect(() => { void app.backend.history().then(setHistory).catch(() => undefined); }, [app.backend, app.settled, driver.availability]);
  const [prime, setPrime] = useState<PrimeMois | null>(null);
  useEffect(() => { void app.backend.prime().then(setPrime).catch(() => undefined); }, [app.backend, app.settled]);
  // File d'attente FIFO (zones denses) tant que le chauffeur est en ligne.
  useEffect(() => {
    if (!online) { setQueue(null); return; }
    const load = () => { void app.backend.queue().then(setQueue); };
    load();
    const id = window.setInterval(load, 20_000);
    return () => window.clearInterval(id);
  }, [online, app.backend]);
  // Carte de service : zones à forte demande, zones habituelles, sièges ORION (chaque minute).
  const pos = useRef(position);
  pos.current = position;
  const cleCarte = `${position.lat.toFixed(2)},${position.lng.toFixed(2)}`;
  useEffect(() => {
    const load = () => { void app.backend.carte(pos.current).then(setCarte); };
    load();
    const id = window.setInterval(load, 60_000);
    return () => window.clearInterval(id);
  }, [app.backend, cleCarte]);
  const zonesCarte: ZoneCarte[] = useMemo(() => !carte ? [] : [
    ...carte.zones.map((z) => ({ id: z.id, lat: z.lat, lng: z.lng, genre: z.niveau, libelle: z.nom })),
    ...carte.bases.map((b) => ({ id: b.id, lat: b.lat, lng: b.lng, genre: 'siege' as const, libelle: b.nom })),
  ], [carte]);
  const allerVers = (z: ZoneDemande) => app.actions.naviguerVers({ cible: { lat: z.lat, lng: z.lng }, nom: z.nom, type: 'zone' });

  // Livreur moto (même application Orion Pro) : livraisons de colis au lieu de courses.
  const livreur = driver.category === 'moto';
  const disabledReason = closed ? tr('ORION est fermé (maintenance)')
    : driver.kycStatus === 'suspended' ? tr('Compte suspendu')
      : !validated ? tr('Dossier en attente de validation') : null;

  const toggle = () => {
    if (onTrip) return;
    if (online) void app.actions.goOffline();
    else void app.actions.goOnline();
  };
  // Style Verre : la carte satellite derrière tout l'écran, le logo, la gamme en pilule et la
  // cloche flottent en haut, les commandes rondes dessous ; le contenu défile par-dessus.
  const verre = useStyleSur() === 'verre';
  const carteService = (
    <>
      <OrionMap origin={position} car={position} traffic={false} zones={zonesCarte} onZone={onNaviguer} basCouvert={verre ? 0.5 : 0.46} />
      {!verre && <button type="button" className="dv-home-nav" onClick={onNaviguer}><IconCompass size={16} /> {tr('Naviguer')}</button>}
      {!verre && (
        <div className="dv-map-chip">
          <span className="dv-link"><IconPin size={13} /> {zone ? zone.name : tr('Hors secteur tarifé')} · {({ real: tr('GPS'), simulated: tr('GPS simulé'), attente: tr('Recherche du GPS…'), refus: tr('Localisation refusée'), desactive: tr('Localisation désactivée') } as const)[app.gps]}</span>
        </div>
      )}
    </>
  );

  return (
    <div className={`dv-page${verre ? ' v-pro-accueil' : ''}`}>
      {verre && (
        <>
          <div className="v-pro-fond">{carteService}</div>
          <header className="v-accueil-haut">
            <span className="v-marque" aria-label="ORION"><LogoGlyph size={40} /></span>
            <div className="v-accueil-droite">
              <GlassPillButton icone={<VehiculeChauffeur category={driver.category} largeur={30} />} onClick={() => onTab('profile')}>
                {livreur ? tr('Livreur moto') : tr('Gamme {0}', [gammesLisibles(driver)])}
              </GlassPillButton>
              <GlassPillButton icone={<IconBell size={20} />} badge={unread} onClick={openNotices} libelle={tr('Notifications')} classe="v-cloche-pro" />
            </div>
          </header>
          <CommandesCarte onItineraire={onNaviguer} onBouclier={() => setConfirmSos(true)}
            libelles={{ plus: tr('Zoom avant'), moins: tr('Zoom arrière'), nord: tr('Nord'), vue: tr('Vue 3D'), itineraire: tr('Naviguer'), bouclier: 'SOS', position: tr('GPS') }} />
        </>
      )}
      <div className={verre ? 'v-pro-defile' : 'contents'}>
      {verre && <div className="v-pro-espace" aria-hidden="true" />}
      <PageHeader marque={!verre}
        title={tr('Bonjour {0}', [driver.name.split(' ')[0]])}
        sub={livreur ? tr('{0} · Livreur moto', [driver.matricule]) : tr('{0} · Gamme {1}{2}', [driver.matricule, gammesLisibles(driver), driver.vip ? tr(' · Top Driver') : ''])}
        right={<>
          <LinkPill app={app} />
          {!verre && <BellButton count={unread} onClick={openNotices} />}
          <button className="dv-hero-photo" onClick={() => onTab('profile')} aria-label={tr('Mon profil')}>
            {photo ? <img src={photo} alt="" /> : driver.name.charAt(0).toUpperCase()}
          </button>
        </>}
      >
        <div className="dv-hero-kpis">
          <div className="dv-hero-kpi"><strong>{history?.today.rides ?? 0}</strong><span>{livreur ? tr('Livraisons du jour') : tr('Courses du jour')}</span></div>
          <div className="dv-hero-kpi"><strong>★ {driver.ratingCount ? driver.ratingAvg.toFixed(2) : '—'}</strong><span>{tr('{0} avis', [driver.ratingCount])}</span></div>
          <div className="dv-hero-kpi"><strong>{acceptance === null ? '—' : pct(acceptance)}</strong><span>{tr('Acceptation')}</span></div>
        </div>
      </PageHeader>

      {/* Le véhicule du chauffeur sur sa scène, et l'interrupteur de service. */}
      <div className="dv-go-card">
        <div className={`dv-stage${driver.category === 'moto' ? ' moto' : ''}${online || onTrip ? ' on' : ' off'}`}>
          {online && <><span className="dv-onde" /><span className="dv-onde b" /><span className="dv-onde c" /></>}
          <span className="dv-stage-tag dv-pill">{driver.vehicleModel ?? (driver.category === 'moto' ? tr('Scooter électrique') : tr('Gamme {0}', [TIER_LABEL[driver.category] ?? driver.category]))}{driver.vehiclePlate ? ` · ${driver.vehiclePlate}` : ''}</span>
          <VehiculeChauffeur category={driver.category} largeur={180} />
        </div>
        <div className="dv-go-row">
          <span className="grow">
            <span className="dv-go-titre">{onTrip ? (livreur ? tr('En livraison') : tr('En course')) : online ? tr('En ligne') : paused ? tr('En pause') : tr('Hors ligne')}</span>
            <span className="dv-go-detail">
              {onTrip ? tr('Mission en cours')
                : online ? (livreur ? tr('Recherche de livraisons autour de vous…') : queue?.inQueue && queue.position ? tr('Recherche de courses · {0}ᵉ sur {1} en file', [queue.position, queue.total]) : tr('Recherche de courses autour de vous…'))
                  : disabledReason ?? (livreur
                    ? (paused ? tr('Touchez pour reprendre les livraisons') : tr('Touchez pour recevoir des livraisons'))
                    : (paused ? tr('Touchez pour reprendre les courses') : tr('Touchez pour recevoir des courses')))}
            </span>
          </span>
          <button className={`dv-switch${online ? ' on' : paused ? ' paused' : ''}`} role="switch" aria-checked={online} aria-label={tr('En ligne')}
            onClick={toggle} disabled={onTrip || app.busy || (!online && disabledReason !== null)} />
        </div>
      </div>

      <LienAppClient live={app.live} />
      {(app.gps === 'refus' || app.gps === 'desactive') && (
        // Sans localisation, le chauffeur n'apparaît pas aux clients et ne reçoit aucune course.
        <Banner tone="danger" icon={<IconPin size={18} />} title={app.gps === 'refus' ? tr('Localisation refusée') : tr('Localisation désactivée')}>
          {tr('Sans votre position, les clients ne vous voient pas et vous ne recevez aucune course.')}
          {gpsNatif() && <> <button type="button" className="dv-link" onClick={ouvrirReglagesPosition}>{tr('Ouvrir les réglages')}</button></>}
        </Banner>
      )}
      {app.gps === 'real' && app.gpsPrecision !== null && app.gpsPrecision > 500 && (
        // Point des antennes plutôt que du GPS : le serveur ne le retient pas, les clients verraient le chauffeur ailleurs.
        <Banner tone="warn" icon={<IconPin size={18} />} title={tr('Position imprécise')}>
          {tr('Le téléphone ne donne qu’une position approximative')} (± {Math.round(app.gpsPrecision)} m). {tr('Sortez à l’air libre et activez la localisation haute précision : sinon les clients vous verraient au mauvais endroit.')}
        </Banner>
      )}
      <AutorisationsCourses />
      <Alerts app={app} onFixDossier={() => onTab('profile')} />
      {livreur && <KitLivreur />}

      {/* Raccourcis : les mêmes tuiles que l'accueil de l'app cliente, objets en volume. */}
      <div className="tuiles cinq">
        <Raccourci objet="location" rang={0} label={tr('Locations')} n={locations} onClick={() => onTab('rides')} />
        <Raccourci objet="bureau" rang={1} label={tr('Mon poste')} onClick={() => onTab('poste')} />
        <Raccourci objet="objectif" rang={2} label={tr('Activité')} onClick={() => onTab('activite')} />
        <Raccourci objet="eco" rang={3} label={tr('Éco')} onClick={() => onTab('green')} />
        <Raccourci objet="alertes-sos" rang={4} label={tr('SOS')} onClick={() => setConfirmSos(true)} />
      </div>

      {/* La carte d'ORION Pro sert aussi de GPS hors course : zones à forte demande, siège, lieu. En
          Style Verre elle est derrière tout l'écran ; le pod du véhicule prend sa place ici. */}
      {!verre && <div className="dv-home-map">{carteService}</div>}
      {verre && (
        <PodVehicule titre={driver.vehicleModel ?? (livreur ? tr('Scooter électrique') : tr('Véhicule ORION'))} hash={driver.vehiclePlate ?? driver.matricule} sousTitre={driver.matricule}
          vehicule={livreur ? 'scooter' : 'berline'} compact
          etat={onTrip ? { libelle: livreur ? tr('En livraison') : tr('En course'), ton: 'bleu' } : online ? { libelle: tr('En ligne'), ton: 'ok' } : paused ? { libelle: tr('En pause'), ton: 'alerte' } : { libelle: tr('Hors ligne'), ton: 'neutre' }}
          gps={app.gps === 'real' || app.gps === 'simulated'} reseau={app.link === 'online'} reseauLibelle="4G"
          carte={{ point: position, titre: zone ? zone.name : tr('Hors secteur tarifé'), adresse: ({ real: tr('GPS'), simulated: tr('GPS simulé'), attente: tr('Recherche du GPS…'), refus: tr('Localisation refusée'), desactive: tr('Localisation désactivée') } as const)[app.gps] }}
          ligneTemps={{ position: (new Date().getHours() * 60 + new Date().getMinutes()) / 1440 }} onOuvrir={onNaviguer} />
      )}

      {lockedZone && <Banner tone="info" icon={<IconPin size={18} />} title={tr('Cantonné au secteur {0}', [lockedZone.name])}>{tr('Décision ORION : vous ne recevez que des courses de ce secteur.')}</Banner>}
      {zone && (zone.driverBonus > 0 || zone.minStandard || zone.surgeManual) && (
        <div className="card dv-item">
          <div className="dv-item-ico"><Objet nom="lieu" taille={34} /></div>
          <div className="grow">
            <div className="dv-item-title">{tr('Secteur {0}', [zone.name])}</div>
            <div className="dv-item-sub">
              {zone.driverBonus > 0 && tr('Bonus +{0} par prise en charge', [fcfa(zone.driverBonus)])}
              {zone.minStandard && tr(' · Gamme {0} minimum', [TIER_LABEL[zone.minStandard]])}
              {zone.waitMaxMin && tr(' · Attente garantie {0} min', [zone.waitMaxMin])}
            </div>
          </div>
          {zone.minStandard && !meetsStandard(driver.category, zone.minStandard)
            ? <span className="dv-pill danger">{tr('Non éligible')}</span>
            : zone.surgeManual ? <span className="dv-pill gold">×{zone.surgeManual}</span> : <span className="dv-pill green">{tr('Éligible')}</span>}
        </div>
      )}

      <div className="dv-stats">
        <button type="button" className="dv-stat-bouton" onClick={() => onTab('prime')}>
          <Stat label={tr('Prime estimée')} value={prime ? fcfa(prime.montantEstime) : '—'} sub={prime ? tr('Ce mois · {0} course(s)', [prime.courses]) : tr('Prime de performance')} />
        </button>
        <Stat label={tr('Encaissé aujourd’hui')} value={fcfa(history?.today.gross ?? 0)} sub={tr('Note minimale {0} ★', [driverConfig.quality.minRating])} />
      </div>

      {offPeak && driverConfig.offPeak.bonus > 0 && (
        <Banner tone="success" icon={<IconLeaf size={18} />} title={tr('Heures creuses : +{0} à la recharge', [fcfa(driverConfig.offPeak.bonus)])}>
          {tr('Rechargez entre {0} h et {1} h pour soulager le réseau et toucher le bonus.', [driverConfig.offPeak.start, driverConfig.offPeak.end])}
        </Banner>
      )}
      {driver.engine !== 'hybrid' && driver.batteryPct !== undefined && driver.batteryPct < 25 && (
        <Banner tone="warn" icon={<IconBolt size={18} />} title={tr('Batterie faible : {0} %', [driver.batteryPct])}>{tr('Les longues courses ne vous seront pas proposées. Pensez à recharger.')}</Banner>
      )}

      <MeteoAccueil app={app} />

      <Section title={tr('Zones à forte demande')} right={<button type="button" className="dv-link" onClick={onNaviguer}>{tr('Voir la carte')}</button>}>
        <div className="dv-zone-liste">
          {(carte?.zones ?? []).slice(0, 3).map((z) => (
            <button key={z.id} type="button" className="dv-nav-ligne" onClick={() => allerVers(z)}>
              <span className={`dv-nav-pastille ${z.niveau}`} aria-hidden="true" />
              <span className="col grow" style={{ minWidth: 0, alignItems: 'flex-start' }}>
                <strong>{z.nom}</strong>
                <span className="faint">{z.distanceMeters !== null ? `${km(z.distanceMeters)} · ` : ''}{z.majorationPct > 0 ? tr('prix +{0} %', [z.majorationPct]) : tr('{0} demande(s), {1} chauffeur(s) libre(s)', [z.demande, z.offre])}</span>
              </span>
              <span className="dv-pill">{tr('Y aller')}</span>
            </button>
          ))}
          {carte && carte.zones.length === 0 && <div className="faint" style={{ fontSize: 13 }}>{tr('Demande calme pour le moment.')}</div>}
        </div>
      </Section>

      <Section title={tr('Règles du moment (console ORION)')}>
        <div className="card" style={{ padding: 14, display: 'grid', gap: 8, fontSize: 13.5 }}>
          <Rule icon={<IconClock size={16} />} label={tr('Délai pour accepter une offre')} value={`${driverConfig.offer.timeoutSec} s`} />
          <Rule icon={<IconClock size={16} />} label={tr('Attente offerte puis facturée')} value={`${driverConfig.wait.freeMinutes} min · ${fcfa(driverConfig.wait.feePerMin)}/min`} />
        </div>
      </Section>

      <button className="btn btn-danger" onClick={() => setConfirmSos(true)}>{tr('Urgence — alerter ORION et le SAMU')}</button>
      {confirmSos && (
        <Banner tone="danger" title={tr('Confirmer l’alerte SOS ?')} action={
          <div className="col" style={{ gap: 6 }}>
            <button className="dv-pill danger" onClick={() => { setConfirmSos(false); void app.actions.sos('Alerte depuis l’accueil chauffeur'); }}>{tr('Envoyer')}</button>
            <button className="dv-pill" onClick={() => setConfirmSos(false)}>{tr('Annuler')}</button>
          </div>
        }>{tr('Votre position part à la supervision ORION ; vous suivrez en direct la prise en charge.')}</Banner>
      )}
      </div>
    </div>
  );
}

/**
 * Serveur de test partagé : l'app chauffeur est reliée à l'app client du même téléphone
 * (ou à un onglet client de la page partagée). Le chauffeur sait alors que les courses
 * qu'il reçoit sont celles commandées dans l'app client, et non des courses simulées.
 */
function LienAppClient({ live }: { live: boolean }) {
  const [relie, setRelie] = useState(false);
  useEffect(() => {
    if (live) return;
    return suivreBus((e) => setRelie(e.disponible && (Capacitor.isNativePlatform() || e.clients.some(clientRecent))), 4000);
  }, [live]);
  if (!relie) return null;
  return (
    <div className="dv-lien-client" role="status">
      <span className="dv-lien-point" aria-hidden />
      <span><strong>{tr('Relié à l’app client ORION')}</strong>{tr('Les courses commandées dans l’app client de ce téléphone arrivent ici. Passez en ligne pour les recevoir.')}</span>
    </div>
  );
}

/** Raccourci de l'accueil : objet en volume (palette de l'accueil de l'app cliente) sur sa pastille, nom dessous. */
function Raccourci({ objet, label, n = 0, rang, onClick }: { objet: ObjetService | Icone3D; label: string; n?: number; rang: number; onClick: () => void }) {
  return (
    <button className="tuile ronde" style={{ '--i': rang } as CSSProperties} onClick={onClick}>
      <span className="tuile-fond"><Objet nom={objet} taille={64} volume />{n > 0 && <span className="dv-quick-n">{n}</span>}</span>
      <strong className="tuile-nom">{label}</strong>
    </button>
  );
}

function Rule({ icon, label, value }: { icon: JSX.Element; label: string; value: string }) {
  return (
    <div className="row between">
      <span className="row muted" style={{ gap: 8 }}>{icon}{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

/** Indicateur du lien temps réel avec ORION. */
export function LinkPill({ app }: { app: ScreenProps['app'] }) {
  if (!app.live) return <span className="dv-link connecting"><i />{tr('Démo')}</span>;
  const label = app.link === 'online' ? tr('Synchro') : app.link === 'connecting' ? tr('Connexion…') : tr('Hors ligne');
  return <span className={`dv-link ${app.link}`}><i />{label}</span>;
}



/**
 * NOTIFICATIONS ET AFFICHAGE PAR-DESSUS (app installée) : sans elles, une course qui arrive
 * pendant que le chauffeur utilise Waze, un appel ou la musique passe inaperçue. Le bandeau
 * reste tant que l'une manque ; il se revérifie au retour des réglages.
 */
function AutorisationsCourses() {
  const [etat, setEtat] = useState<{ notif: boolean | null; dessus: boolean | null }>({ notif: null, dessus: null });
  useEffect(() => {
    const lire = async () => setEtat({ notif: await notificationsAutorisees(), dessus: await affichageParDessus() });
    void lire();
    const auRetour = () => { if (!document.hidden) void lire(); };
    document.addEventListener('visibilitychange', auRetour);
    return () => document.removeEventListener('visibilitychange', auRetour);
  }, []);
  const manque = etat.notif === false || etat.dessus === false;
  if (!manque) return null;
  const autoriser = async () => {
    if (etat.notif === false) await preparerNotifications();
    const notif = await notificationsAutorisees();
    if (etat.dessus === false && notif !== false) demanderAffichageParDessus();
    setEtat((e) => ({ ...e, notif }));
  };
  return (
    <Banner tone="warn" icon={<IconBell size={18} />} title={tr('Notifications et affichage par-dessus')}
      action={<button type="button" className="dv-pill" onClick={() => void autoriser()}>{tr('Autoriser')}</button>}>
      {tr('Autorisez-les pour qu’une nouvelle course s’affiche même quand vous utilisez une autre application (GPS, appel, musique).')}
    </Banner>
  );
}


/**
 * AVANT DE PARTIR (livreurs) : les trois vérifications d'un livreur moto, comme dans les apps de
 * livraison de référence. Le colis voyage fermé, le livreur roule casqué, la batterie tient la tournée.
 */
function KitLivreur() {
  const lignes = [tr('Sac de livraison propre et fermé'), tr('Casque attaché, gilet visible'), tr('Batterie au-dessus de 30 %')];
  return (
    <div className="card dv-kit">
      <div className="dv-kit-titre">{tr('Avant de partir')}</div>
      <ul>{lignes.map((l) => <li key={l}><span aria-hidden="true" />{l}</li>)}</ul>
      <div className="faint" style={{ fontSize: 12 }}>{tr('À la livraison, demandez toujours le code de remise au destinataire.')}</div>
    </div>
  );
}
