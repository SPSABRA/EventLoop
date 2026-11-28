import { Routes, Route } from 'react-router-dom'
import MainLayout from './layouts/MainLayout.jsx'
import Home from './pages/Home.jsx'
import PlannedRoutePage from './pages/PlannedRoutePage.jsx'
import RentalsPage from './pages/RentalsPage.jsx'
import BundleBuilderPage from './pages/BundleBuilderPage.jsx'

function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        {/* Shared Foundation & Homepage */}
        <Route path="/" element={<Home />} />
        <Route
          path="/how-it-works"
          element={<PlannedRoutePage routeKey="how-it-works" />}
        />

        {/* Module 1: Marketplace Catalogue & Categories */}
        <Route
          path="/marketplace"
          element={<PlannedRoutePage routeKey="marketplace" />}
        />
        <Route
          path="/categories"
          element={<PlannedRoutePage routeKey="categories" />}
        />

        {/* Module 2: Equipment Rentals & Event Bundle Builder */}
        <Route
          path="/rentals"
          element={<RentalsPage />}
        />
        <Route
          path="/bundle-builder"
          element={<BundleBuilderPage />}
        />

        {/* Module 3: Supplier Management Portal */}
        <Route
          path="/suppliers"
          element={<PlannedRoutePage routeKey="suppliers" />}
        />

        {/* Module 4: Authentication & Account Onboarding */}
        <Route
          path="/login"
          element={<PlannedRoutePage routeKey="login" />}
        />
        <Route
          path="/register"
          element={<PlannedRoutePage routeKey="register" />}
        />

        {/* Router Fallback (404 Not Found) */}
        <Route
          path="*"
          element={<PlannedRoutePage routeKey="not-found" />}
        />
      </Route>
    </Routes>
  )
}

export default App
