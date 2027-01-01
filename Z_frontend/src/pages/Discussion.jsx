// Les commentaires sont filtrés par identifiant du tweet ouvert.
import React from 'react'
import { FiEdit2, FiSend, FiTrash2 } from 'react-icons/fi'
import { go } from '../utils'
import { Avatar, Rich } from '../components/Common'
import Editor from '../components/Editor'

export default function Discussion({ state, update, me, user, id, param, sectionName, post, card, savePost }) {
  const comments = state.comments.filter(c => c.post === param);
  return sectionName === 'modifier' ? post.author === id ? <Editor post={post} me={me} save={async data => {
    const saved = await savePost(data, param)
    if (saved) go('tweet/' + param)
    return saved
  }} /> : <p>Accès refusé</p> : <>
    {card(post)}
    <section className="card">
      <h2>Commentaires · {comments.length}</h2>
      <form className="row my-4" onSubmit={async e => {
        e.preventDefault();
        const text = e.target.message.value.trim();
        if (!text) return;
        if (await update('/tweets/' + param + '/comments', 'POST', { content: text })) e.target.reset();
      }}>
        <input name="message" maxLength="280" required placeholder="Ajouter un commentaire" />
        <button className="primary" title="Envoyer"><FiSend /></button>
      </form>
      {comments.map(c => <div key={c.id} className="row py-3">
        <Avatar u={user(c.author)} />
        <div className="flex-1">
          <b>{user(c.author).name}</b>
          <p><Rich text={c.text} /></p>
        </div>
        {id === c.author && <button title="Modifier" onClick={() => {
          const text = prompt('Commentaire (280 caractères maximum)', c.text)?.trim();
          if (text && text.length <= 280) update('/comments/' + c.id, 'PUT', { content: text });
        }}><FiEdit2 /></button>}
        {(id === c.author || me.admin) && <button title="Supprimer" onClick={() => confirm('Supprimer ce commentaire ?') && update('/comments/' + c.id, 'DELETE')}><FiTrash2 /></button>}
      </div>)}
    </section>
  </>;
}
