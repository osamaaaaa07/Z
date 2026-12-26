// Formulaire commun à la création et à la modification. Le parent fournit save.
import React, { useState } from 'react'
import { FiHash, FiMusic, FiX } from 'react-icons/fi'
import { tracks } from '../data'
import { Avatar, Photo } from '../components/Common'

export default function Editor({
  post = {},
  save,
  me
}) {
  const [text, setText] = useState(post.text || ''),
    [photo, setPhoto] = useState(post.photo),
    [track, setTrack] = useState(post.track || ''),
    [music, setMusic] = useState(!!post.track);
  return <form className="card editor" onSubmit={e => {
    e.preventDefault();
    if (!text.trim()) return;
    // Le parent décide de créer un tweet ou de mettre à jour celui qui est ouvert.
    save({
      text: text.trim(),
      photo,
      track
    });
    setText('');
    setPhoto(null);
    setTrack('');
    setMusic(false);
  }}>
    <div className="flex gap-3">
      <Avatar u={me} />
      <textarea aria-label="Publication" rows="2" maxLength={280} required value={text} onChange={e => setText(e.target.value)} placeholder="Quoi de neuf ?" />
    </div>
    {photo && <button type="button" onClick={() => setPhoto(null)}><img className="h-20" src={photo} alt="Aperçu" /> Retirer <FiX /></button>}
    {music && (me.spotify ? <select value={track} onChange={e => setTrack(e.target.value)}>
      <option value="">Sans musique</option>
      {tracks.map(t => <option key={t}>{t}</option>)}
    </select> : <a className="accent" href="#/parametres">Connecter Spotify dans les paramètres</a>)}
    <div className="row tools">
      <Photo set={setPhoto} />
      <button type="button" title="Musique" onClick={() => setMusic(!music)}><FiMusic /></button>
      <button type="button" title="Hashtag" onClick={() => setText((text + ' #').slice(0, 280))}><FiHash /></button>
      <small className="ml-auto">{text.length>0?280-text.length:""}</small>
      <button className="primary" disabled={!text.trim()}>
        {post.id ? 'Enregistrer' : 'Poster'}

      </button>
    </div>
  </form>;
}
