// Les boutons appellent ces actions. Remplacer progressivement les simulations par request().
// update reçoit uniquement les listes modifiées pour préserver le reste de la session.
import { uid, go } from './utils'
export function createActions(state, update, page, me) {
  const id = me.id
  // Seuls les champs fournis remplacent les anciennes valeurs du profil.
  const patch = (fields, target = id) => update({
    users: state.users.map(u => u.id === target ? {
      ...u,
      ...fields
    } : u)
  });
  const notes = state.notes.filter(n => n.to === id),
    badge = !me.away && notes.some(n => !n.read);
  // Une action sur son propre contenu ne génère aucune notification.
  const notify = (to, action, post) => to === id ? state.notes : [{
    id: uid(),
    from: id,
    to,
    action,
    post
  }, ...state.notes];
  // Une relation est un couple [utilisateur, cible]. La cible peut être un compte ou un tweet.
  const has = (key, target) => state[key].some(([a, b]) => a === id && b === target);
  const count = (key, target) => state[key].filter(x => x[1] === target).length;
  // Un deuxième clic annule le like, le partage ou l’abonnement.
  function toggle(key, target, action, p) {
    const active = has(key, target);
    update({
      [key]: active ? state[key].filter(([a, b]) => a !== id || b !== target) : [[id, target], ...state[key]],
      notes: active ? state.notes : notify(p?.author || target, action, p?.id)
    });
  }
  // En production la cascade est assurée par le service de suppression Express.
  function remove(post, account) {
    if (!confirm('Confirmer la suppression définitive dans la démo ?')) return;
    const posts = state.posts.filter(p => p.id !== post && p.author !== account);
    const exists = k => posts.some(p => p.id === k);
    const rel = list => list.filter(([a, b]) => a !== account && exists(b));
    update({
      posts,
      users: state.users.filter(u => u.id !== account),
      likes: rel(state.likes),
      reposts: rel(state.reposts),
      follows: state.follows.filter(r => !r.includes(account)),
      comments: state.comments.filter(c => c.author !== account && exists(c.post)),
      notes: state.notes.filter(n => n.from !== account && n.to !== account && (!n.post || exists(n.post)))
    });
    if (page === 'tweet') go('');
  }
  return { patch, notes, badge, notify, has, count, toggle, remove }
}
