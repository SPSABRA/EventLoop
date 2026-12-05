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
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import ProtectedRoute from './components/auth/ProtectedRoute.jsx'
import { USER_ROLES } from './services/authService.js'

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
        <Route
          path="/account"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER]}>
              <AccountPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.CUSTOMER]}>
              <OrdersPage />
            </ProtectedRoute>
          }
        />

        {/* Module 3: Supplier Management Portal (dashboard) */}
        <Route
          path="/suppliers"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.SUPPLIER]}>
              <SupplierDashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Module 3: Administrator Dashboard */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Module 4 (M09 — Authentication & User Management) */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.CUSTOMER,
                USER_ROLES.SUPPLIER,
                USER_ROLES.ADMIN,
              ]}
            >
              <ProfilePage />
            </ProtectedRoute>
          }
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
