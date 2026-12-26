// Navigation et mise en page. Les écrans se trouvent dans pages et les éléments réutilisables dans components.
import React, { useState, useEffect } from 'react'
import { FiArrowLeft, FiBell, FiHash, FiHome, FiLogOut, FiPlus, FiSearch, FiSettings, FiShield, FiUser } from 'react-icons/fi'
import { load } from './data'
import { go, tags } from './utils'
import { Avatar, logo } from './components/Common'

import Home from './pages/Home'
import Explore from './pages/Explore'
import Profile from './pages/Profile'
import Discussion from './pages/Discussion'
import Notifications from './pages/Notifications'
import Admin from './pages/Admin'
import Auth from './pages/Auth'
import Settings from './pages/Settings'
import { createCards } from './components/Cards'
import { createActions } from './actions'

export default function App() {
  const [state, setState] = useState(load),
    [hash, setHash] = useState(location.hash),
    [search, setSearch] = useState(''),
    [filter, setFilter] = useState('Tous');
  // Réinitialiser les filtres lors du changement de page et détacher l’écouteur au démontage.
  useEffect(() => {
    const move = () => {
      setHash(location.hash);
      setSearch('');
      setFilter('Tous');
      window.scrollTo(0, 0);
    };
    addEventListener('hashchange', move);
    return () => removeEventListener('hashchange', move);
  }, []);
  // Exemple : #/profil/lina/abonnes donne profil, lina et abonnes.
  const [page = '', param = '', sectionName = ''] = hash.slice(2).split('/').map(x => {
    try {
      return decodeURIComponent(x);
    } catch {
      return '';
    }
  });
  // Garder en mémoire la session même si le stockage du navigateur est plein.
  function update(changes) {
    const next = {
      ...state,
      ...changes
    };
    try {
      localStorage.setItem('echo-campus-v2', JSON.stringify(next));
    } catch {
      alert('Stockage local saturé. Vos modifications restent en mémoire.');
    }
    setState(next);
  }
  const user = id => state.users.find(x => x.id === id),
    id = state.session,
    me = user(id);
  // Garde visuelle uniquement. Vérifier le JWT et le rôle côté serveur à chaque requête.
  if (!me || ['connexion', 'inscription'].includes(page)) return <Auth register={page === 'inscription'} state={state} update={update} />;
  const actions = createActions(state, update, page, me)
  const { patch, has, badge } = actions
  const cards = createCards({ state, id, me, user, ...actions })
  const { person } = cards
  const trending = [...new Set(state.posts.flatMap(p => tags(p.text)))].map(tag => [tag, state.posts.filter(p => tags(p.text).includes(tag)).length]).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const nav = [['', 'Accueil', FiHome],
  ['explorer', 'Explorer', FiHash],
  ['notifications', 'Notifications', FiBell],
  ['profil/' + id, 'Mon profil', FiUser],
  ['parametres', 'Paramètres', FiSettings], ...(me.admin ? [['admin', 'Administration', FiShield]] : [])];
  let title = nav.find(([r]) => r.split('/')[0] === page)?.[1],
    body;
  const post = state.posts.find(p => p.id === param),
    profile = user(param);
  // Chaque page extrait uniquement les propriétés dont elle a besoin.
  const view = {
    state, update, me, user, id, param, sectionName, search, setSearch,
    filter, setFilter, profile, post, ...actions, ...cards
  }
  if (!page) {
    title = 'Fil d’actualité'
    body = <Home {...view} />
  }
  if (page === 'explorer') {
    body = <Explore {...view} />
  }
  if (page === 'profil' && profile) {
    title = 'Profil'
    body = <Profile {...view} />
  }
  if (page === 'tweet' && post) {
    title = 'Discussion'
    body = <Discussion {...view} />
  }
  if (page === 'notifications') {
    body = <Notifications {...view} />
  }
  if (page === 'admin' && me.admin) {
    body = <Admin {...view} />
  }
  if (page === 'parametres') body = <Settings me={me} patch={patch} />
  if (!body) {
    title = page === 'admin' ? 'Accès refusé' : 'Page introuvable';
    body = <a className="accent" href="#/">Retour à l’accueil</a>;
  }
  return <div className="layout">
    <aside>
      {logo}
      <nav>{nav.map(([route, label, Icon]) => <a key={route} href={'#/' + route} title={label} aria-label={label} className={page === route.split('/')[0] ? 'active' : ''}>
        <Icon />
        <span>{label}</span>
        {route === 'notifications' && badge && <i className="dot" />}
      </a>)}</nav>
      <button className="primary w-full mt-6 hidden! md:flex!" onClick={() => {
        go('');
        setTimeout(() => document.querySelector('textarea')?.focus(), 80);
      }}><FiPlus />Publier</button>
      <button title="Déconnexion" className="logout" onClick={() => {
        update({
          session: null
        });
        go('connexion');
      }}>
        <FiLogOut />
        <span>Déconnexion</span>
      </button>
    </aside>
    <main className="min-w-0 space-y-4 pb-24">
      <header className="row mb-6">
        {page && <a href="#/" title="Accueil"><FiArrowLeft /></a>}
        <h1 className="flex-1">{title}</h1>
        <Avatar u={me} />
      </header>
      {body}
    </main>
    <section className="hidden lg:block space-y-5">
      <a href="#/explorer" className="row bg-white p-4 rounded-2xl text-slate-500"><FiSearch />Rechercher sur Écho</a>
      <div className="card">
        <h2>Tendances du campus</h2>
        {trending.map(([tag, n], i) => <a className="row mt-5" key={tag} href={'#/explorer/' + tag.slice(1)}>
          <i className="rank">0{i + 1}</i>
          <div>
            <b>{tag}</b>
            <small className="block">{n} publication{n > 1 ? 's' : ''}</small>
          </div>
        </a>)}
      </div>
      <div className="card">
        <h2>À découvrir</h2>
        {state.users.filter(u => u.id !== id && !has('follows', u.id)).slice(0, 3).map(u => person(u))}
        <a className="accent" href="#/explorer">Voir les étudiants →</a>
      </div>
      <small>Écho Campus · Démo locale</small>
    </section>
  </div>;
}
