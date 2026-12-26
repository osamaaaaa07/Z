// Les commentaires sont filtrés par identifiant du tweet ouvert.
import React from 'react'
import { FiEdit2, FiSend, FiTrash2 } from 'react-icons/fi'
import { go, uid } from '../utils'
import { Avatar, Rich } from '../components/Common'
import Editor from '../components/Editor'

export default function Discussion({ state, update, me, user, id, param, sectionName, post, card, notify }) {
  const comments = state.comments.filter(c => c.post === param);
  return sectionName === 'modifier' ? post.author === id ? <Editor post={post} me={me} save={data => {
    update({
      posts: state.posts.map(p => p === post ? {
        ...p,
        ...data,
        art: p.art && !data.photo
      } : p)
    });
    go('tweet/' + param);
  }} /> : <p>Accès refusé</p> : <>
    {card(post)}
    <section className="card">
      <h2>Commentaires · {comments.length}</h2>
      <form className="row my-4" onSubmit={e => {
        e.preventDefault();
        const text = e.target.message.value.trim();
        if (!text) return;
        update({
          comments: [...state.comments, {
            id: uid(),
            post: param,
            author: id,
            text
          }],
          notes: notify(post.author, 'a commenté votre publication', param)
        });
        e.target.reset();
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
          if (text && text.length <= 280) update({
            comments: state.comments.map(x => x === c ? {
              ...x,
              text
            } : x)
          });
        }}><FiEdit2 /></button>}
        {(id === c.author || me.admin) && <button title="Supprimer" onClick={() => confirm('Supprimer ce commentaire ?') && update({
          comments: state.comments.filter(x => x !== c)
        })}><FiTrash2 /></button>}
      </div>)}
    </section>
  </>;
}
