// Marquer une alerte ou toutes celles du compte connecté comme lues.
import React from 'react'
import { Avatar } from '../components/Common'

export default function Notifications({ state, update, user, id, notes }) {
  // TODO Socket.IO : écouter notification:new après connexion, enlever l’écouteur à la déconnexion.
  const read = key => update({
    notes: state.notes.map(n => n.to === id && (!key || key === n.id) ? {
      ...n,
      read: true
    } : n)
  });
  return <section className="card">
    <button className="accent" onClick={() => read()}>Tout marquer comme lu</button>
    {!notes.length && <p>Aucune notification</p>}
    {notes.map(n => <div className="row py-4" key={n.id}>
      <Avatar u={user(n.from)} />
      <a className={n.read ? 'text-slate-500' : 'font-bold'} onClick={() => read(n.id)} href={'#/' + (n.post ? 'tweet/' + n.post : 'profil/' + n.from)}>
        {user(n.from).name}{' '}
        {n.action}
      </a>
    </div>)}
  </section>;
}
