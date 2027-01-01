// Changer le fragment de l’adresse déclenche hashchange dans App.
export const go = route => location.hash = '/' + route;
// Les lettres accentuées sont acceptées dans les hashtags.
export const tags = text => text.match(/#[\p{L}\d_]+/gu) || [];
