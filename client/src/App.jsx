import { Routes, Route } from 'react-router-dom'
import MainLayout from './layouts/MainLayout.jsx'
import Home from './pages/Home.jsx'
import PlannedRoutePage from './pages/PlannedRoutePage.jsx'
import ProductCataloguePage from './pages/ProductCataloguePage.jsx'
import ProductDetailsPage from './pages/ProductDetailsPage.jsx'
import RentalsPage from './pages/RentalsPage.jsx'
import BundleBuilderPage from './pages/BundleBuilderPage.jsx'
import CartPage from './pages/CartPage.jsx'
import CheckoutPage from './pages/CheckoutPage.jsx'
import OrderConfirmationPage from './pages/OrderConfirmationPage.jsx'
import AccountPage from './pages/AccountPage.jsx'
import OrdersPage from './pages/OrdersPage.jsx'
import SupplierDashboardPage from './pages/SupplierDashboardPage.jsx'
import AdminDashboardPage from './pages/AdminDashboardPage.jsx'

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
        <Route path="/marketplace" element={<ProductCataloguePage />} />
        <Route path="/categories" element={<ProductCataloguePage />} />
        <Route path="/products/:productId" element={<ProductDetailsPage />} />

        {/* Module 2: Equipment Rentals & Event Bundle Builder */}
        <Route
          path="/rentals"
          element={<RentalsPage />}
        />
        <Route
          path="/bundle-builder"
          element={<BundleBuilderPage />}
        />

        {/* Module 3 (M03 — Frontend Developer): Cart, Checkout & Orders */}
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route
          path="/order-confirmation"
          element={<OrderConfirmationPage />}
        />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/orders" element={<OrdersPage />} />

        {/* Module 3: Supplier Management Portal (dashboard) */}
        <Route
          path="/suppliers"
          element={<SupplierDashboardPage />}
        />

        {/* Module 3: Administrator Dashboard */}
        <Route path="/admin" element={<AdminDashboardPage />} />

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
