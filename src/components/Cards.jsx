// Les listes réutilisent les mêmes cartes pour le profil, le fil et la discussion.
import React from 'react'
import { FiEdit2, FiHeart, FiMessageCircle, FiRepeat, FiTrash2 } from 'react-icons/fi'
import { FaSpotify } from 'react-icons/fa'
import { Avatar, Rich } from './Common'

export function createCards({ state, id, me, user, patch, has, count, toggle, remove }) {
  const person = (u, admin = false) => <div className="row my-4" key={u.id}>
    <Avatar u={u} />
    <a className="min-w-0 flex-1" href={'#/profil/' + u.id}>
      <b className="block truncate">{u.name}</b>
      <small>@{u.id}</small>
    </a>
    {u.id !== id && (admin ? <>
      <button className="soft" onClick={() => patch({
        admin: !u.admin
      }, u.id)}>{u.admin ? 'Rétrograder' : 'Promouvoir'}</button>
      <button title="Supprimer le compte" onClick={() => remove(null, u.id)}><FiTrash2 /></button>
    </> : <button className="soft" onClick={() => toggle('follows', u.id, 'vous suit')}>{has('follows', u.id) ? 'Abonné' : 'Suivre'}</button>)}
  </div>;
  // Les compteurs et les liens pointent toujours vers le tweet original.
  const card = p => {
    const u = user(p.author),
      url = '#/tweet/' + p.id,
      elapsed = Math.max(1, Math.floor((Date.now() - p.time) / 60000));
    return <article className="card" key={p.id}>
      <div className="row">
        <Avatar u={u} />
        <a className="flex-1" href={'#/profil/' + u.id}>
          <b>{u.name}</b>
          <small className="block">@{u.id} · {elapsed < 60 ? elapsed + ' min' : elapsed < 1440 ? Math.floor(elapsed / 60) + ' h' : Math.floor(elapsed / 1440) + ' j'}</small>
        </a>
        {id === u.id && <a title="Modifier" href={url + '/modifier'}><FiEdit2 /></a>}
        {(id === u.id || me.admin) && <button title="Supprimer" onClick={() => remove(p.id)}><FiTrash2 /></button>}
      </div>
      <p className="my-4 whitespace-pre-wrap"><Rich text={p.text} /></p>
      {(p.art || p.photo) && <a href={url}><img className="rounded-2xl w-full max-h-96 object-cover" alt={p.art ? 'Bibliothèque au soleil couchant' : 'Photo de la publication'} src={p.photo || '/campus.svg'} /></a>}
      {p.track && <div className="row rounded-xl bg-emerald-50 p-4">
        <FaSpotify />
        {p.track}
      </div>}
      <div className="row mt-4 text-slate-500 gap-7!">
        <button title="Aimer" className={has('likes', p.id) ? 'text-rose-500' : ''} onClick={() => toggle('likes', p.id, 'a aimé votre publication', p)}>
          <FiHeart fill={has('likes', p.id) ? 'currentColor' : 'none'} />
          {count('likes', p.id)}
        </button>
        <a className="row" href={url} title="Commentaires">
          <FiMessageCircle />
          {state.comments.filter(c => c.post === p.id).length}
        </a>
        <button className={has('reposts', p.id) ? 'text-teal-600' : ''} title="Republier" onClick={() => toggle('reposts', p.id, 'a republié votre publication', p)}>
          <FiRepeat />
          {count('reposts', p.id)}
        </button>
        <a className="ml-auto text-xs" href={url}>Voir le fil →</a>
      </div>
    </article>;
  };
  const list = posts => posts.length ? posts.map(card) : <p className="card">Aucune publication ici. <a className="accent" href="#/explorer">Explorer le campus</a></p>;
  return { person, card, list }
}
