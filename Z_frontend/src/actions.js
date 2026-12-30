import { go } from './utils'
import { request, formWithPhoto } from './data'

export function createActions(state, refresh, page, me) {
  const notes = state.notes
  const badge = !me.away && notes.some(n => !n.read)
  const has = (key, target) => state[key].some(([a, b]) => a === me.id && b === target)
  const count = (key, target) => state[key].filter(x => x[1] === target).length

  async function update(path, method, data) {
    try {
      await request(path, method, data)
    } catch (error) {
      alert(error.message)
      return false
    }
    await refresh()
    return true
  }

  function savePost({ text, photo, track }, id) {
    const form = formWithPhoto({ content: text, spotifyTrackId: track }, photo)
    return id ? update('/tweets/' + id, 'PUT', form) : update('/tweets', 'POST', form)
  }

  function toggle(key, target) {
    const method = has(key, target) ? 'DELETE' : 'POST'
    if (key === 'follows') return update('/users/' + target + '/follow', method)
    const action = key === 'likes' ? 'likes' : 'retweets'
    return update('/tweets/' + target + '/' + action, method)
  }

  async function remove(post, account) {
    if (!confirm('Confirmer la suppression définitive ?')) return
    const path = account ? '/admin/users/' + account : '/tweets/' + post
    if (await update(path, 'DELETE') && page === 'tweet') go('')
  }

  return { notes, badge, has, count, toggle, remove, savePost, update }
}
