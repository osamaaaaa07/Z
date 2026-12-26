// Éléments partagés par plusieurs écrans.
import React from 'react'
import { FiFeather, FiImage } from 'react-icons/fi'
import { readPhoto } from '../data'

export const logo = <a href="#/" className="flex items-center gap-2 text-3xl font-black tracking-tighter"><i className="brand"><FiFeather /></i>écho<span className="text-violet-600">.</span></a>;
// On transforme uniquement les mentions et hashtags en liens React, sans injecter de HTML.
export function Rich({
  text
}) {
  return text.split(/([@#][\p{L}\d_]+)/gu).map((s, i) => /^[@#]/.test(s) ? <a key={i} className="accent" href={'#/' + (s[0] === '#' ? 'explorer/' : 'profil/') + s.slice(1).toLowerCase()}>{s}</a> : s);
}
// Sans photo, afficher les initiales du profil.
export function Avatar({
  u
}) {
  return <a href={'#/profil/' + u.id} className="avatar" style={{
    background: u.color
  }}>{u.photo ? <img alt={u.name} src={u.photo} /> : u.name.split(' ').map(x => x[0]).join('').slice(0, 2)}</a>;
}
// Le parent reçoit la photo traitée via sa fonction set.
export function Photo({
  set
}) {
  return <label title="Ajouter une photo" className="cursor-pointer">
    <FiImage />
    <input aria-label="Photo" className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => readPhoto(e.target.files[0], set)} />
  </label>;
}
