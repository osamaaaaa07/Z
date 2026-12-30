// Les listes réutilisent les mêmes cartes pour le profil, le fil et la discussion.
import React from 'react'
import { FiBookmark, FiUpload, FiMoreHorizontal, FiEdit2, FiHeart, FiMessageCircle, FiRepeat, FiTrash2 } from 'react-icons/fi'
import { FaSpotify } from 'react-icons/fa'
import { Avatar, Rich } from './Common'

export function createCards({ state, id, me, user, update, has, count, toggle, remove }) {
  const person = (u, admin = false) => <div className="row person my-4" key={u.id}>
    <Avatar u={u} />
    <a className="min-w-0 flex-1" href={'#/profil/' + u.id}>
      <b className="block truncate">{u.name}</b>
      <small>@{u.id}</small>
    </a>
    {u.id !== id && (admin ? <>
      <button className="soft" onClick={() => update('/admin/users/' + u.key + '/role', 'PUT', { role: u.admin ? 'USER' : 'ADMIN' })}>{u.admin ? 'Rétrograder' : 'Promouvoir'}</button>
      <button title="Supprimer le compte" onClick={() => remove(null, u.key)}><FiTrash2 /></button>
    </> : <button className="soft" onClick={() => toggle('follows', u.id)}>{has('follows', u.id) ? 'Abonné' : 'Suivre'}</button>)}
  </div>;
  // Les compteurs et les liens pointent toujours vers le tweet original.
  const card = p => {
    const u = user(p.author),
      url = '#/tweet/' + p.id,
      elapsed = Math.max(1, Math.floor((Date.now() - p.time) / 60000));

    const saved = me.saved || []
    const marked = saved.includes(p.id)
    const liked = has('likes',p.id)
    const shared = has('reposts',p.id)
    const replies = state.comments.filter(c=>c.post===p.id).length
    const time = elapsed<60 ? elapsed+' min' : elapsed<1440 ? Math.floor(elapsed/60)+' h' : Math.floor(elapsed/1440)+' j'

    // Le lien reste utilisable si le navigateur interdit l’accès au presse-papiers.
    async function copyLink() {
      const link = new URL(url,location.href).href
      try { await navigator.clipboard.writeText(link); alert('Lien copié') }
      catch { prompt('Copier le lien',link) }
    }
    return <article className="post" key={p.id}>
      <Avatar u={u}/>
      <div className="min-w-0 flex-1">
        <div className="post-head">
          <a href={'#/profil/'+u.id}><b>{u.name}</b></a>
          <small>@{u.id}</small><a href={url}>· {time}</a>
          <details>
            <summary aria-label="Plus d’options"><FiMoreHorizontal/></summary>
            <div className="menu">
              <button onClick={copyLink}><FiUpload/>Copier le lien</button>
              {id===u.id && <a href={url+'/modifier'}><FiEdit2/>Modifier</a>}
              {(id===u.id||me.admin) && <button className="text-red-600" onClick={()=>remove(p.id)}><FiTrash2/>Supprimer</button>}
            </div>
          </details>
        </div>
        <p className="whitespace-pre-wrap"><Rich text={p.text}/></p>
        {(p.art||p.photo)&&<a href={url}><img className="media" alt="Illustration du post" src={p.photo||'/campus.svg'}/></a>}
        {p.track&&<div className="row music"><FaSpotify/><a href={p.track.spotifyUrl} target="_blank" rel="noreferrer">{p.track.name} · {p.track.artistName}</a></div>}
        <div className="actions">
          <a href={url} title="Répondre"><FiMessageCircle/>{replies||''}</a>
          <button title="Republier" aria-pressed={shared} className="repost" onClick={()=>toggle('reposts',p.id)}><FiRepeat/>{count('reposts',p.id)||''}</button>
          <button title="Aimer" aria-pressed={liked} className="like" onClick={()=>toggle('likes',p.id)}><FiHeart fill={liked?'currentColor':'none'}/>{count('likes',p.id)||''}</button>
          <div className="row">
            <button title="Signet" aria-pressed={marked} onClick={()=>update('/tweets/' + p.id + '/bookmarks', marked ? 'DELETE' : 'POST')}><FiBookmark fill={marked?'currentColor':'none'}/></button>
            <button title="Partager" onClick={copyLink}><FiUpload/></button>
          </div>
        </div>
      </div>
    </article>
  }
  const list = posts => posts.length ? posts.map(card) : <p className="card">Aucun post. <a className="accent" href="#/explorer">Explorer le campus</a></p>
  return {person,card,list}
}
