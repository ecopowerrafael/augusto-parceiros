import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import './staging.css'
import App from './App'
import { BrandProvider } from './brand/BrandProvider'

createRoot(document.getElementById('root')!).render(<StrictMode><BrandProvider><App /></BrandProvider></StrictMode>)
