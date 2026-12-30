// Photo et bio attendent la validation. Les interrupteurs sont enregistrés immédiatement.
import React, { useState } from 'react'
import { FaSpotify } from 'react-icons/fa'
import { request, formWithPhoto, usePreview } from '../data'
import { go } from '../utils'
import { Avatar, Photo } from '../components/Common'

export default function Settings({
  me,
  update
}) {
  const [photo, setPhoto] = useState(me.photo);
  const preview = usePreview(photo)
  async function connect() {
    if (me.spotify) return update('/spotify/connection', 'DELETE')
    try {
      const { url } = await request('/spotify/auth-url')
      location.assign(url)
    } catch (error) { alert(error.message) }
  }
  return <form className="card grid gap-4" onSubmit={async e => {
    e.preventDefault();
    const form = formWithPhoto({ bio: e.target.bio.value.trim() }, photo)
    if (await update('/users/me', 'PUT', form)) go('profil/' + me.id);
  }}>
    <div className="row"><Avatar u={{
      ...me,
      photo: preview
    }} /><Photo set={setPhoto} />Changer ma photo</div>
    <label>Biographie<textarea className="field" name="bio" maxLength="160" defaultValue={me.bio} /></label>
    <label className="row"><input type="checkbox" checked={!!me.away} onChange={() => update('/users/me/vacation-mode', 'PUT', { vacationMode: !me.away })} />Mode vacances</label>
    <small>Les notifications restent consultables. Le badge est masqué.</small>
    <button type="button" onClick={connect}><FaSpotify className="text-green-600" />{me.spotify ? 'Déconnecter' : 'Connecter'} Spotify</button>
    <button className="primary">Enregistrer le profil</button>
  </form>;
}
