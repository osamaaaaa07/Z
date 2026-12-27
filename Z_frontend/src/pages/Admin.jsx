// La page est réservée aux administrateurs. Express devra aussi vérifier les autorisations.
import React from 'react'

export default function Admin({ state, person }) {
  return <div className="card">
    <h2>Gestion des comptes</h2>
    {state.users.map(u => person(u, true))}
    <small>Pour modérer une publication ou un commentaire, ouvrez sa discussion.</small>
  </div>;
}
