/**
 * APPARENCE — thème et couleur de l'application (app cliente et app chauffeur).
 *
 *  - Thème : trois vignettes (Clair, Sombre, Système) qui montrent l'écran tel qu'il sera :
 *    une carte, deux lignes de texte, un point de la couleur choisie. « Système » suit le
 *    téléphone (la vignette est coupée en diagonale). La vignette choisie est cerclée.
 *  - Couleur : huit palettes sur deux rangées de quatre. « Blanc » garde les thèmes clair et
 *    sombre purs (aucune teinte dans les fonds) ; les sept autres teintent légèrement l'app.
 */
import { ACCENTS, useTheme, type Accent, type ThemeMode } from '../theme';
import { definirEconomie, reglageEconomie, useEconomie } from '../economieDonnees';
import { STYLES, type StyleApp } from '../styleApp';
import { IconCheck } from '../icons';

export function ChoixTheme({ libelles }: { libelles: Record<ThemeMode, string> }) {
  const { mode, setMode, style } = useTheme();
  // Le Style Verre est sombre par construction : pas de choix de thème tant qu'il est actif.
  if (style === 'verre') return null;
  const ordre: ThemeMode[] = ['light', 'dark', 'system'];
  return (
    <div className="theme-choix" role="radiogroup" aria-label={libelles.system}>
      {ordre.map((m) => (
        <button key={m} type="button" role="radio" aria-checked={mode === m} className={`theme-option${mode === m ? ' active' : ''}`} onClick={() => setMode(m)}>
          <span className={`theme-vignette theme-${m}`} aria-hidden="true">
            <span className="theme-ecran">
              <i className="theme-ligne longue" /><i className="theme-ligne" /><i className="theme-point" />
            </span>
            {m === 'system' && (
              <span className="theme-moitie">
                <span className="theme-ecran">
                  <i className="theme-ligne longue" /><i className="theme-ligne" /><i className="theme-point" />
                </span>
              </span>
            )}
          </span>
          <span className="theme-nom">{libelles[m]}</span>
        </button>
      ))}
    </div>
  );
}

/** Une ligne de réglage : titre, explication, interrupteur iOS. */
function Interrupteur({ titre, detail, actif, onChange }: { titre: string; detail: string; actif: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="reglage-interrupteur">
      <span className="col grow"><strong>{titre}</strong><small>{detail}</small></span>
      <button type="button" className={`toggle${actif ? ' on' : ''}`} role="switch" aria-checked={actif} aria-label={titre} onClick={() => onChange(!actif)}><span /></button>
    </div>
  );
}

/**
 * « Mêler les couleurs » : sous les pastilles, dans les deux styles. Activé, la couleur choisie
 * teinte légèrement les fonds, les surfaces et le haut de l'accueil (comme en version 2.6) ;
 * désactivé, l'app reste en blanc pur (ou noir pur en sombre).
 */
export function MelerCouleurs({ titre, detail }: { titre: string; detail: string }) {
  const { meler, setMeler, style } = useTheme();
  if (style === 'verre') return null;
  return <Interrupteur titre={titre} detail={detail} actif={meler} onChange={setMeler} />;
}

/** « Style Orion » : le dessin de la version 2.6.0 (icônes au trait, tuiles…), avec les tons de la 2.7. */
export function StyleOrion({ titre, detail }: { titre: string; detail: string }) {
  const { styleOrion, setStyleOrion } = useTheme();
  return <Interrupteur titre={titre} detail={detail} actif={styleOrion} onChange={setStyleOrion} />;
}

/**
 * DESSIN DE L'APP : trois vignettes — « Verre » (2.8 : nuit, verre fumé, télémétrie), « Apple »
 * (2.7 : blanc pur, couleurs système) et « Orion » (2.6 : tuiles, icônes au trait). Chaque
 * vignette montre le dessin qu'elle donne ; celle choisie est cerclée.
 */
export function ChoixStyle({ titre, detail, libelles }: { titre: string; detail: string; libelles: Record<StyleApp, string> }) {
  const { style, setStyle } = useTheme();
  return (
    <div className="reglage-style">
      <span className="col grow"><strong>{titre}</strong><small>{detail}</small></span>
      <div className="style-choix" role="radiogroup" aria-label={titre}>
        {STYLES.map((s) => (
          <button key={s} type="button" role="radio" aria-checked={style === s} className={`style-option style-${s}${style === s ? ' active' : ''}`} onClick={() => setStyle(s)}>
            <span className="style-vignette" aria-hidden="true">
              <span className="style-ecran"><i className="style-carte" /><i className="style-ligne longue" /><i className="style-ligne" /><i className="style-point" /></span>
            </span>
            <span className="style-nom">{libelles[s]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function ChoixCouleur({ libelle, titre }: { libelle: (a: Accent) => string; titre: string }) {
  const { accent, setAccent } = useTheme();
  return (
    <div className="accent-choix huit" role="radiogroup" aria-label={titre}>
      {ACCENTS.map((a) => (
        <button key={a} type="button" role="radio" aria-checked={accent === a} className={`accent-option${accent === a ? ' active' : ''}`} onClick={() => setAccent(a)}>
          <span className={`accent-pastille accent-${a}`}>{accent === a && <IconCheck size={15} />}</span>
          <span>{libelle(a)}</span>
        </button>
      ))}
    </div>
  );
}

/** « Économie de données » : carte légère (fond vectoriel) au lieu du satellite et du relief. */
export function EconomieDonnees({ titre, detail }: { titre: string; detail: string }) {
  const actif = useEconomie();
  // Interrupteur explicite : le choix de l'utilisateur l'emporte sur la détection du réseau.
  return <Interrupteur titre={titre} detail={reglageEconomie() === null && actif ? `${detail} ✓` : detail} actif={actif} onChange={(v) => definirEconomie(v)} />;
}
