// Marquer une alerte ou toutes celles du compte connecté comme lues.
import React from 'react'
import { Avatar } from '../components/Common'

export default function Notifications({ update, user, notes }) {
  const read = key => update(key ? '/notifications/' + key + '/read' : '/notifications/read-all', 'PUT')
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
