import React, { useState } from 'react'
import { request } from '../data'
import { logo } from '../components/Common'

export default function Auth({ register, login }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setPending(true)
    const fields = Object.fromEntries(new FormData(event.target))
    try {
      const path = register ? '/auth/register' : '/auth/login'
      const result = await request(path, 'POST', fields)
      login(result.token)
    } catch (error) {
      setError(error.message)
      setPending(false)
    }
  }

  return <main className="auth">
    {logo}
    <form className="card grid gap-4" onSubmit={submit}>
      <small>Z · Réseau étudiant</small>
      <h1>{register ? 'Créer un compte' : 'Connexion'}</h1>
      {register && <>
        <input name="name" placeholder="Nom complet" maxLength={80} required />
        <input name="email" type="email" placeholder="E-mail" required />
      </>}
      <input name="username" required pattern="[a-zA-Z0-9_]{3,30}" placeholder="Pseudo" title="3 à 30 lettres, chiffres ou _" />
      <input name="password" type="password" required minLength={8} placeholder="Mot de passe (8 caractères minimum)" />
      {error && <p role="alert">{error}</p>}
      <button disabled={pending} className="primary">Continuer</button>
      <a className="accent" href={register ? '#/connexion' : '#/inscription'}>{register ? 'Déjà inscrit ?' : 'Créer un compte'}</a>
    </form>
  </main>
}
