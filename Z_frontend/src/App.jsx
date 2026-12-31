// Navigation et mise en page. Les écrans se trouvent dans pages et les éléments réutilisables dans components.
import React, { useState, useEffect, useRef, useCallback } from 'react'
import { FiArrowLeft, FiBell, FiBookmark, FiHome, FiLogOut, FiPlus, FiSearch, FiSettings, FiShield, FiUser } from 'react-icons/fi'
import { io } from 'socket.io-client'
import { load, request } from './data'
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
  const [token, setToken] = useState(sessionStorage.getItem('token'))
  const [error, setError] = useState('')
  const [state, setState] = useState(null),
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
  // Ignorer les réponses arrivées après une actualisation plus récente.
  const version = useRef(0)
  const refresh = useCallback(async () => {
    const current = ++version.current
    try {
      const data = await load()
      if (version.current === current) {
        setState(data)
        setError('')
      }
    } catch (error) {
      if (version.current === current) setError(error.message)
    }
  }, [])

  useEffect(() => {
    if (!token) return
    async function start() {
      if (location.pathname === '/spotify/callback') {
        const params = Object.fromEntries(new URLSearchParams(location.search))
        history.replaceState(null, '', '/#/parametres')
        setHash(location.hash)
        try {
          await request('/spotify/callback', 'POST', params)
        } catch (error) { alert(error.message) }
      }
      refresh()
    }
    start()
    const socket = io({ auth: { token }, transports: ['websocket', 'polling'], tryAllTransports: true })
    socket.io.on('reconnect', refresh)
    socket.on('notification:new', refresh)
    socket.on('disconnect', reason => {
      if (reason === 'io server disconnect') refresh()
    })
    window.addEventListener('focus', refresh)
    return () => {
      version.current++
      socket.io.off('reconnect', refresh)
      socket.disconnect()
      window.removeEventListener('focus', refresh)
    }
  }, [token, refresh])

  // En vacances, le serveur conserve les alertes sans émettre de signal.
  useEffect(() => {
    if (token && page === 'notifications') refresh()
  }, [page, token, refresh])

  function login(value) {
    sessionStorage.setItem('token', value)
    setToken(value)
    go('')
  }
  function logout() {
    sessionStorage.removeItem('token')
    setToken(null)
    setState(null)
    setError('')
    go('connexion')
  }

  if (!token) return <Auth key={page} register={page === 'inscription'} login={login} />
  if (!state) return <main className="card">{error || 'Chargement…'}
    {error && <button onClick={refresh}>Réessayer</button>}</main>
  const user = id => state.users.find(x => x.id === id),
    id = state.session,
    me = user(id);
  if (!me) return <button onClick={logout}>Se reconnecter</button>
  const actions = createActions(state, refresh, page, me)
  const { update, has, badge } = actions
  const cards = createCards({ state, id, me, user, update, ...actions })
  const { person } = cards
  const trending = [...new Set(state.posts.flatMap(p => tags(p.text)))].map(tag => [tag, state.posts.filter(p => tags(p.text).includes(tag)).length]).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const nav = [['', 'Accueil', FiHome],
  ['explorer', 'Explorer', FiSearch],
  ['notifications', 'Notifications', FiBell],
  ['signets', 'Signets', FiBookmark],
  ['profil/' + id, 'Profil', FiUser],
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
    title = profile.name
    body = <Profile {...view} />
  }
  if (page === 'tweet' && post) {
    title = 'Post'
    body = <Discussion {...view} />
  }
  if (page === 'notifications') {
    body = <Notifications {...view} />
  }
  if (page === 'admin' && me.admin) {
    body = <Admin {...view} />
  }
  if (page === 'parametres') body = <Settings me={me} update={update} />
  if (page === 'signets') {
    // Les signets sont privés et appartiennent au profil connecté.
    const saved = state.posts.filter(p => (me.saved || []).includes(p.id))
    body = saved.length ? cards.list(saved) : <div className="card"><h2>Enregistrez des posts pour plus tard</h2><p>Utilisez le signet sous un post pour le retrouver ici.</p></div>
  }
  if (!body) {
    title = page === 'admin' ? 'Accès refusé' : 'Page introuvable';
    body = <a className="accent" href="#/">Retour à l’accueil</a>;
  }

  function compose() {
    go('')
    setTimeout(() => document.querySelector('textarea')?.focus(), 100)
  }


  return <div className="layout">
    <aside>
      {logo}
      <nav aria-label="Navigation principale">
        {nav.map(([route,label,Icon]) => <a key={route} href={'#/'+route}
          title={label} aria-label={label} aria-current={page===route.split('/')[0]?'page':undefined}>
          <Icon/><span>{label}</span>
          {route==='notifications' && badge && <i className="dot"/>}
        </a>)}
        <button title="Poster" aria-label="Poster" className="quick-post" onClick={compose}><FiPlus/></button>
      </nav>
      <button className="primary compose" title="Poster" onClick={compose}><FiPlus/><span>Poster</span></button>
      <button className="account" title="Déconnexion" onClick={logout}>
        <span className="avatar" style={{background:me.color}}>{me.photo?<img src={me.photo} alt=""/>:me.name.slice(0,1)}</span>
        <span className="identity">{me.name}<small>@{id}</small></span><FiLogOut/>
      </button>
    </aside>
    <main className="timeline">
      {page ? <header className="row">
        <a href="#/" title="Accueil"><FiArrowLeft/></a><h1>{title}</h1>
      </header> : <div className="mobile-head"><Avatar u={me}/>{logo}<button onClick={logout} title="Déconnexion"><FiLogOut/></button></div>}
      {error && <button onClick={refresh}>{error} Réessayer</button>}
      {body}
    </main>
    <section className="rail">
      <a className="search" href="#/explorer"><FiSearch/>Chercher</a>
      <section>
        <h2>Ce qui se passe</h2>
        {trending.map(([tag,n]) => <a className="trend" key={tag} href={'#/explorer/'+tag.slice(1)}>
          <small>Tendances · Campus</small><b>{tag}</b>
          <small>{n} post{n>1?'s':''}</small>
        </a>)}
        <a className="more" href="#/explorer">Voir plus</a>
      </section>
      <section>
        <h2>Suggestions</h2>
        {state.users.filter(u=>u.id!==id&&!has('follows',u.id)).slice(0,3).map(u=>person(u))}
        <a className="more" href="#/explorer">Voir plus</a>
      </section>
      <small>© Z · Réseau étudiant</small>
    </section>
  </div>
}
