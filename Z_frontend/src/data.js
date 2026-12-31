import { useEffect, useState } from 'react'

export async function request(path, method = 'GET', body) {
  const token = sessionStorage.getItem('token')
  const headers = {}
  if (token) headers.Authorization = 'Bearer ' + token
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(body)
  }
  const response = await fetch('/api' + path, { method, headers, body })
  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 413) throw new Error('Envoi trop volumineux. Choisissez une image plus petite.')
    if (response.status === 401 && token && token === sessionStorage.getItem('token')) {
      sessionStorage.removeItem('token')
      location.replace('/#/connexion')
      location.reload()
    }
    const message = data?.message
    if (message === 'SPOTIFY_UNAVAILABLE') throw new Error('Spotify indisponible. Vous pouvez poster sans musique.')
    throw new Error(message || 'Serveur inaccessible.')
  }
  return data
}

// Pour ce petit réseau, on charge les pages afin de garder la recherche locale.
async function all(path) {
  const results = []
  for (let page = 1; ; page++) {
    const items = await request(path + '?limit=100&page=' + page)
    results.push(...items)
    if (items.length < 100) return results
  }
}

const labels = {
  LIKE: 'a aimé votre publication',
  COMMENT: 'a commenté votre publication',
  RETWEET: 'a republié votre publication',
  MENTION: 'vous a mentionné',
  FOLLOW: 'vous suit'
}

// Les liens de profil utilisent le pseudo, les relations MongoDB utilisent le _id.
export async function load() {
  const [me, tweets, comments, notes] = await Promise.all([
    request('/auth/me'), all('/tweets'), all('/comments'), all('/notifications')
  ])
  const people = await all('/users')
  const names = new Map(people.map(u => [u._id, u.username]))
  const users = people.map(u => ({
    id: u.username, key: u._id, name: u.name || u.username,
    bio: u.bio, photo: u.avatarUrl, admin: u.role === 'ADMIN', color: '#6140db',
    ...(u._id === me._id && { saved: me.bookmarks, away: me.vacationMode, spotify: me.spotifyConnected })
  }))
  return {
    session: me.username, users,
    posts: tweets.filter(p => names.has(p.author)).map(p => ({
      id: p._id, author: names.get(p.author), text: p.content, photo: p.imageUrl,
      time: Date.parse(p.createdAt), track: p.spotifyTrack
    })),
    follows: people.flatMap(u => u.following.map(id => [u.username, names.get(id)])),
    likes: tweets.flatMap(p => p.likedBy.map(id => [names.get(id), p._id])),
    reposts: tweets.flatMap(p => p.repostedBy.map(id => [names.get(id), p._id])),
    comments: comments.filter(c => names.has(c.author)).map(c => ({
      id: c._id, author: names.get(c.author), post: c.tweet, text: c.content
    })),
    notes: notes.filter(n => names.has(n.actor)).map(n => ({
      id: n._id, from: names.get(n.actor), post: n.tweet, action: labels[n.type], read: n.isRead
    }))
  }
}

export function readPhoto(file, done) {
  if (!file) return
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5242880) {
    return alert('JPEG, PNG ou WebP de 5 Mo maximum.')
  }
  done(file)
}

export function usePreview(photo) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!(photo instanceof File)) return
    const preview = URL.createObjectURL(photo)
    setUrl(preview)
    return () => URL.revokeObjectURL(preview)
  }, [photo])
  return photo instanceof File ? url : photo
}

export function formWithPhoto(fields, photo) {
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) form.set(key, value)
  if (photo instanceof File) form.set('image', photo)
  if (photo === null) form.set('removeImage', 'true')
  return form
}
