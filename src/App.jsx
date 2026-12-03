import React from 'react'
import { StoreProvider, useStore } from './store'
import { CartDrawer, Footer, Header, InfoPage, SearchOverlay, Toast } from './components/Layout'
import { QuickViewModal } from './components/UI'
import Home from './pages/Home'
import Twin from './pages/Twin'
import TryOn from './pages/TryOn'
import BikeFit from './pages/BikeFit'
import Products from './pages/Products'
import Stylist from './pages/Stylist'
import Profile from './pages/Profile'

const pageRoutes = {
  '/': Home,
  '/twin': Twin,
  '/try-on': TryOn,
  '/bike-fit': BikeFit,
  '/products': Products,
  '/stylist': Stylist,
  '/profile': Profile,
}

function AppContent() {
  const { route } = useStore()
  const Page = pageRoutes[route.path]
  return (
    <div className="app">
      <Header />
      <div className="route-view" key={route.path}>
        {Page ? <Page /> : <InfoPage />}
      </div>
      <Footer />
      <CartDrawer />
      <SearchOverlay />
      <QuickViewModal />
      <Toast />
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  )
}
