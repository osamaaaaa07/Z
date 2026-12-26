// Point d'entrée de Vite. React affiche App dans la div #root de index.html.
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './style.css'

createRoot(document.getElementById('root')).render(<App />)
