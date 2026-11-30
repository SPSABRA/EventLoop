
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
        {/* Homepage */}
        <Route path="/" element={<Home />} />

        <Route
          path="/how-it-works"
          element={<PlannedRoutePage routeKey="how-it-works" />}
        />

        {/* M04 - Product Catalogue */}
        <Route path="/marketplace" element={<ProductCataloguePage />} />
        <Route path="/categories" element={<ProductCataloguePage />} />
        <Route path="/products/:productId" element={<ProductDetailsPage />} />

        {/* Rentals and Bundle Builder */}
        <Route path="/rentals" element={<RentalsPage />} />
        <Route path="/bundle-builder" element={<BundleBuilderPage />} />

        {/* Cart, Checkout and Orders */}
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route
          path="/order-confirmation"
          element={<OrderConfirmationPage />}
        />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/orders" element={<OrdersPage />} />

        {/* Supplier Dashboard */}
        <Route path="/suppliers" element={<SupplierDashboardPage />} />

        {/* Admin Dashboard */}
        <Route path="/admin" element={<AdminDashboardPage />} />

        {/* Authentication */}
        <Route
          path="/login"
          element={<PlannedRoutePage routeKey="login" />}
        />
        <Route
          path="/register"
          element={<PlannedRoutePage routeKey="register" />}
        />

        {/* 404 */}
        <Route
          path="*"
          element={<PlannedRoutePage routeKey="not-found" />}
        />
      </Route>
    </Routes>
  )
}

export default App
