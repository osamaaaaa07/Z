// Connexion et inscription fictives. Le paramètre register sélectionne le formulaire.
import React from 'react'
import { go } from '../utils'
import { logo } from '../components/Common'

export default function Auth({
  register,
  state,
  update
}) {
  // TODO POST /auth/login ou /auth/register. Aucun mot de passe conservé dans la démo.
  return <main className="auth">
    {logo}
    <form className="card grid gap-4" onSubmit={e => {
      e.preventDefault();
      const {
        username,
        email,
        name
      } = Object.fromEntries(new FormData(e.target));
      const id = username.trim().toLowerCase(),
        u = state.users.find(x => x.id === id);
      if (register ? u : !u) return alert(register ? 'Pseudo déjà pris' : 'Pseudo inconnu');
      if (register && state.users.some(x => x.email === email)) return alert('Adresse déjà utilisée');
      update({
        session: id,
        users: register ? [...state.users, {
          id,
          email,
          name: name.trim() || id,
          bio: '',
          color: '#6140db'
        }] : state.users
      });
      go('');
    }}>
      <small>Z · Démonstration étudiante</small>
      <h1>{register ? 'Créer un compte' : 'Connexion'}</h1>
      {register && <>
        <input name="name" placeholder="Nom complet" required />
        <input name="email" type="email" placeholder="E-mail" required />
      </>}
      <input name="username" required pattern="[a-zA-Z0-9_]{2,24}" placeholder="Pseudo" title="2 à 24 lettres, chiffres ou _" />
      <input type="password" required minLength={6} placeholder="Mot de passe fictif" />
      <button className="primary">Continuer</button>
      <a className="accent" href={register ? '#/connexion' : '#/inscription'}>{register ? 'Déjà inscrit ?' : 'Créer un compte'}</a>
      <small>Démo locale · mot de passe fictif de 6 caractères minimum, non vérifié.</small>
      {state.users.filter(x => ['nora', 'mehdi'].includes(x.id)).map(u => <button type="button" key={u.id} onClick={() => {
        update({
          session: u.id
        });
        go('');
      }}>Entrer comme {u.name} {u.admin ? '(admin)' : ''}</button>)}
    </form>
  </main>;
}
