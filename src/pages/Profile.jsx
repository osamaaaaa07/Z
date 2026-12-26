// Les deux listes inversent le sens de la relation entre abonné et compte suivi.
import React from 'react'
import { Avatar } from '../components/Common'

export default function Profile({ state, id, param, sectionName, profile, person, list, has, toggle }) {
  const base = '#/profil/' + param;
  const followers = state.users.filter(u => state.follows.some(([a, b]) => a === u.id && b === param));
  const following = state.users.filter(u => state.follows.some(([a, b]) => b === u.id && a === param));

  const posts = state.posts.filter(p=>p.author===param||state.reposts.some(([a,b])=>a===param&&b===p.id))
  return <>
    <div className="cover"/>
    <section className="profile">
      <div className="row justify-between">
        <Avatar u={profile}/>
        {id===param ? <a className="outline-btn" href="#/parametres">Éditer le profil</a> :
          <button className="soft" onClick={()=>toggle('follows',param,'vous suit')}>{has('follows',param)?'Abonné':'Suivre'}</button>}
      </div>
      <h2>{profile.name}</h2><small>@{param}</small>
      <p>{profile.bio}</p>
      <div className="row">
        <a href={base+'/abonnements'}><b>{following.length}</b> abonnement{following.length>1?'s':''}</a>
        <a href={base+'/abonnes'}><b>{followers.length}</b> abonnés</a>
      </div>
    </section>
    <div className="tabs">{[['','Posts'],['reponses','Réponses'],['medias','Médias'],['jaime',"J’aime"]].map(([route,label])=>
      <a key={route} href={base+(route?'/'+route:'')} className={sectionName===route?'selected':''}>{label}</a>)}</div>
    {['abonnes','abonnements'].includes(sectionName) ? <section className="card">
      <h2>{sectionName==='abonnes'?'Abonnés':'Abonnements'}</h2>
      {(sectionName==='abonnes'?followers:following).map(u=>person(u))}
    </section> : sectionName==='reponses' ? <section className="card">
      {state.comments.filter(c=>c.author===param).map(c=><a className="block py-3" key={c.id} href={'#/tweet/'+c.post}>{c.text}</a>)}
      {!state.comments.some(c=>c.author===param)&&'Aucune réponse.'}
    </section> : list(sectionName==='medias'?posts.filter(p=>p.art||p.photo):sectionName==='jaime'?state.posts.filter(p=>state.likes.some(([a,b])=>a===param&&b===p.id)):posts)}
  </>
}
