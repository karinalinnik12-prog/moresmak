import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { CartProvider } from './cart/CartContext'
import { loadData } from './data/repository'
import './styles/global.css'

// Дані завантажуються до першого рендера, щоб компоненти читали їх синхронно.
loadData().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter>
        <CartProvider>
          <App />
        </CartProvider>
      </BrowserRouter>
    </StrictMode>,
  )
})
