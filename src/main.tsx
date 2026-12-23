import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import '@fontsource-variable/onest'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/geist-mono'
import './styles/app.css'
import App from './App'
createRoot(document.getElementById('root')!).render(<><App /><Analytics /></>)
