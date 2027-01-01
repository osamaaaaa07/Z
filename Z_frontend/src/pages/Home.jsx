// Le fil des abonnements inclut les publications personnelles et les partages des comptes suivis.
import React from 'react'
import Editor from '../components/Editor'

export default function Home({ state, savePost, me, id, filter, setFilter, list, has }) {
  return <>
    <div className="tabs">
      {['Tous','Abonnements'].map(t=><button key={t} className={filter===t?'selected':''} onClick={()=>setFilter(t)}>
        {t==='Tous'?'Pour vous':t}
      </button>)}
    </div>
    <Editor me={me} save={async data => {
      const saved = await savePost(data)
      if (saved) setFilter('Tous')
      return saved
    }} />

    {list(state.posts.filter(p => filter === 'Tous' || has('follows', p.author) || p.author === id || state.reposts.some(([a, b]) => b === p.id && has('follows', a))))}
  </>;
}
