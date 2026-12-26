// Un hashtag dans l’adresse a priorité sur la recherche libre.
import React from 'react'
import { tags } from '../utils'

export default function Explore({ state, param, search, setSearch, person, list }) {
  const query = (param ? '#' + param : search).toLowerCase().trim();
  return <>
    {param ? <a href="#/explorer" className="accent">#{param} ×</a> : <input placeholder="Rechercher un étudiant, un mot ou #hashtag" value={search} onChange={e => setSearch(e.target.value)} />}
    {!param && <section className="card">{state.users.filter(u => (u.name + ' @' + u.id).toLowerCase().includes(query)).map(u => person(u))}</section>}
    {list(state.posts.filter(p => param ? tags(p.text.toLowerCase()).includes(query) : p.text.toLowerCase().includes(query)))}
  </>;
}
