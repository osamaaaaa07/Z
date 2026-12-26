// Les deux listes inversent le sens de la relation entre abonné et compte suivi.
import React from 'react'

export default function Profile({ state, id, param, sectionName, profile, person, list }) {
  const base = '#/profil/' + param;
  const followers = state.users.filter(u => state.follows.some(([a, b]) => a === u.id && b === param));
  const following = state.users.filter(u => state.follows.some(([a, b]) => b === u.id && a === param));
  return <>
    <div className="card">
      {person(profile)}
      <p>{profile.bio}</p>
      <div className="row mt-4 flex-wrap">
        <a href={base}>Publications</a>
        <a href={base + '/abonnes'}>{followers.length} abonnés</a>
        <a href={base + '/abonnements'}>{following.length} abonnements</a>
        {id === param && <a href="#/parametres" className="accent">Modifier</a>}
      </div>
    </div>
    {sectionName ? <div className="card">
      <b>{sectionName === 'abonnes' ? 'Abonnés' : 'Abonnements'}</b>
      {(sectionName === 'abonnes' ? followers : following).map(u => person(u))}
    </div> : list(state.posts.filter(p => p.author === param || state.reposts.some(([a, b]) => a === param && b === p.id)))}
  </>;
}
