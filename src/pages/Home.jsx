// Le fil des abonnements inclut les publications personnelles et les partages des comptes suivis.
import React from 'react'
import { uid } from '../utils'
import Editor from '../components/Editor'

export default function Home({ state, update, me, id, filter, setFilter, list, has }) {
  return <>
    <Editor me={me} save={data => {
      const p = {
        ...data,
        id: uid(),
        author: id,
        time: Date.now()
      };
      // Une seule alerte par personne citée, même si le pseudo apparaît plusieurs fois.
      const mentions = state.users.filter(u => u.id !== id && data.text.toLowerCase().match(/@[\w]+/g)?.includes('@' + u.id));
      update({
        posts: [p, ...state.posts],
        notes: [...mentions.map(u => ({
          id: uid(),
          from: id,
          to: u.id,
          post: p.id,
          action: 'vous a mentionné'
        })), ...state.notes]
      });
      setFilter('Tous');
    }} />
    <div className="row tabs">{['Tous', 'Abonnements'].map(t => <button key={t} className={filter === t ? 'selected' : ''} onClick={() => setFilter(t)}>{t}</button>)}</div>
    {list(state.posts.filter(p => filter === 'Tous' || has('follows', p.author) || p.author === id || state.reposts.some(([a, b]) => b === p.id && has('follows', a))))}
  </>;
}
