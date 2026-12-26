// Données fictives. Les relations utilisent les identifiants, jamais une copie du tweet.
export const tracks = ['Sunset Lover · Petit Biscuit', 'Intro · The xx', 'Nights · Frank Ocean'];
export const seed = {
  session: 'nora',
  users: ['Nora Mansour', 'Lina Amrani', 'Adam Bennani', 'Sara El Idrissi', 'Mehdi Alaoui'].map((name, i) => ({
    name,
    id: name.split(' ')[0].toLowerCase(),
    bio: ['Sciences • Club étudiant', 'Architecture & photographie', 'Informatique • Club code', 'Design graphique', 'Sciences économiques'][i],
    color: ['#573de0', '#e66342', '#166965', '#bb4471', '#335aba'][i],
    admin: i === 4
  })),
  follows: [['nora', 'lina'], ['adam', 'nora'], ['sara', 'lina']],
  posts: [{
    id: '1',
    author: 'lina',
    text: 'Le campus à l’heure dorée, juste après les cours. Qui vient dessiner avec nous jeudi sur les marches de la bibliothèque ? #Croquis #Campus',
    art: true,
    time: Date.now() - 720000
  }, {
    id: '2',
    author: 'adam',
    text: 'On cherche une personne à l’aise avec React pour le hackathon de Rabat. On se retrouve au foyer à 17 h ! #Hackathon #DevWeb',
    time: Date.now() - 3600000
  }, {
    id: '3',
    author: 'sara',
    text: 'Ma bande-son pour finir les planches de demain. Vous écoutez quoi pendant les révisions ? #Campus',
    track: tracks[0],
    time: Date.now() - 7200000
  }, {
    id: '4',
    author: 'nora',
    text: 'Première séance du club aéronautique ce vendredi en B12. Venez avec vos questions ! #Campus #Aéro',
    time: Date.now() - 86400000
  }],
  likes: [['adam', '1'], ['sara', '1'], ['lina', '4']],
  reposts: [['sara', '2']],
  comments: [{
    id: '5',
    post: '1',
    author: 'adam',
    text: 'Je prends les feutres !'
  }],
  notes: [{
    id: '6',
    to: 'nora',
    from: 'adam',
    action: 'vous suit'
  }, {
    id: '7',
    to: 'nora',
    from: 'lina',
    action: 'a aimé votre publication',
    post: '4'
  }]
};
// Au premier lancement, on charge les exemples. Ensuite, on relit la session locale.
export function load() {
  try {
    // À la première ouverture de Z, récupérer les données de la version précédente.
    const saved = localStorage.getItem('z-campus-v2') ?? localStorage.getItem('echo-campus-v2')
    return JSON.parse(saved) || seed
  } catch {
    return seed;
  }
}
// TODO API : remplacer les mutations locales par des requêtes puis recharger les listes.
// Ne jamais passer le JWT à Spotify. Le serveur gère les secrets et les jetons OAuth.
export async function request(path, method = 'GET', body, token) {
  const multipart = body instanceof FormData;
  const response = await fetch('/api' + path, {
    method,
    headers: {
      ...(token ? {
        Authorization: 'Bearer ' + token
      } : {}),
      ...(!multipart && body ? {
        'Content-Type': 'application/json'
      } : {})
    },
    body: multipart ? body : JSON.stringify(body)
  });
  const result = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(result?.message || 'Erreur ' + response.status);
  return result;
}
export function readPhoto(file, done) {
  if (!file) return;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5242880) return alert('JPEG, PNG ou WebP de 5 Mo maximum.');
  // Compression pour la démo locale uniquement. Envoyer le File via FormData à Express.
  const img = new Image(),
    url = URL.createObjectURL(file);
  img.onload = () => {
    URL.revokeObjectURL(url);
    const canvas = document.createElement('canvas'),
      scale = Math.min(1, 1200 / Math.max(img.width, img.height));
    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    done(canvas.toDataURL('image/webp', .8));
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    alert('Image illisible');
  };
  img.src = url;
}
