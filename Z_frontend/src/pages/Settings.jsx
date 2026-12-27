// Photo et bio attendent la validation. Les interrupteurs sont enregistrés immédiatement.
import React, { useState } from 'react'
import { FaSpotify } from 'react-icons/fa'
import { go } from '../utils'
import { Avatar, Photo } from '../components/Common'

export default function Settings({
  me,
  patch
}) {
  const [photo, setPhoto] = useState(me.photo);
  return <form className="card grid gap-4" onSubmit={e => {
    e.preventDefault();
    patch({
      photo,
      bio: e.target.bio.value.trim()
    });
    go('profil/' + me.id);
  }}>
    <div className="row"><Avatar u={{
      ...me,
      photo
    }} /><Photo set={setPhoto} />Changer ma photo</div>
    <label>Biographie<textarea className="field" name="bio" maxLength="160" defaultValue={me.bio} /></label>
    <label className="row"><input type="checkbox" checked={!!me.away} onChange={() => patch({
      away: !me.away
    })} />Mode vacances</label>
    <small>Les notifications restent consultables. Le badge est masqué.</small>
    <button type="button" onClick={() => patch({
      spotify: !me.spotify
    })}><FaSpotify className="text-green-600" />{me.spotify ? 'Déconnecter' : 'Connecter'} Spotify (simulation)</button>
    <button className="primary">Enregistrer le profil</button>
  </form>;
}
