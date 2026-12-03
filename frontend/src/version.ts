declare const __VERSION_WEB__: string;

/** Numéro de version affiché dans l'app client et l'app chauffeur (aligné sur Android et iOS). */
export const VERSION_APP = '2.8.2';

/**
 * Version web réellement en cours d'exécution : celle fixée à la construction officielle (APK ou
 * paquet à chaud, par exemple « 2.8.0-2612021900 ») ; en développement, le numéro ci-dessus.
 * Affichée dans les réglages des trois apps : c'est elle qui dit si une mise à jour s'est bien
 * installée sur le téléphone.
 */
export const VERSION_EN_COURS: string = typeof __VERSION_WEB__ === 'string' && __VERSION_WEB__ !== 'dev' ? __VERSION_WEB__ : VERSION_APP;
