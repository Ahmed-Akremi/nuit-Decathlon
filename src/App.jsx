import React, { lazy, Suspense } from 'react'
import { StoreProvider, useStore } from './store'
import { CartDrawer, Footer, Header, InfoPage, SearchOverlay, Toast } from './components/Layout'
import { QuickViewModal } from './components/UI'
import AccessibilityPanel, { SkipToContent } from './components/AccessibilityPanel'

const Home = lazy(() => import('./pages/Home'))
const Twin = lazy(() => import('./pages/Twin'))
const TryOn = lazy(() => import('./pages/TryOn'))
const BikeFit = lazy(() => import('./pages/BikeFit'))
const Products = lazy(() => import('./pages/Products'))
const Stylist = lazy(() => import('./pages/Stylist'))
const Profile = lazy(() => import('./pages/Profile'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))

const pageRoutes = {
  '/': Home,
  '/twin': Twin,
  '/try-on': TryOn,
  '/bike-fit': BikeFit,
  '/products': Products,
  '/stylist': Stylist,
  '/profile': Profile,
  '/product': ProductDetail,
}

function AppContent() {
  const { route } = useStore()
  const Page = pageRoutes[route.path]
  return (
    <div className="app">
      <SkipToContent />
      <Header />
      <div className="route-view" key={route.path}>
        <Suspense fallback={<div className="route-loading" aria-label="Loading page" />}>
          {Page ? <Page /> : <InfoPage />}
        </Suspense>
      </div>
      <Footer />
      <CartDrawer />
      <SearchOverlay />
      <QuickViewModal />
      <Toast />
      <AccessibilityPanel />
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
