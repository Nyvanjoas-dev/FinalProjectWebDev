import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

// Public pages
import HomePage from './pages/HomePage';
import ExplorePage from './pages/ExplorePage';
import ItemDetailPage from './pages/ItemDetailPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

// Authentication
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Buyer and seller pages
import MessagesPage from './pages/MessagesPage';
import SellerApplicationPage from './pages/SellerApplicationPage';
import SellerDashboardPage from './pages/SellerDashboardPage';
import CreateItemPage from './pages/CreateItemPage';
import EditItemPage from './pages/EditItemPage';

// Admin pages
import AdminSellerApplicationsPage from './pages/AdminSellerApplicationsPage';
import AdminUsersPage from './pages/AdminUsersPage';
import AdminItemsPage from './pages/AdminItemsPage';

const PARTICIPANTS = ['BUYER', 'SELLER'];

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Public */}
        <Route index element={<HomePage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="items/:itemId" element={<ItemDetailPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="profile/:userId" element={<ProfilePage />} />

        {/* Authentication */}
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />

        {/* Registered buyers and sellers */}
        <Route
          path="messages"
          element={
            <ProtectedRoute roles={PARTICIPANTS}>
              <MessagesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="messages/:conversationId"
          element={
            <ProtectedRoute roles={PARTICIPANTS}>
              <MessagesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="seller/apply"
          element={
            <ProtectedRoute roles={PARTICIPANTS}>
              <SellerApplicationPage />
            </ProtectedRoute>
          }
        />

        {/* Approved sellers only */}
        <Route
          path="seller"
          element={
            <ProtectedRoute sellerOnly>
              <SellerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="seller/items/new"
          element={
            <ProtectedRoute sellerOnly>
              <CreateItemPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="seller/items/:itemId/edit"
          element={
            <ProtectedRoute sellerOnly>
              <EditItemPage />
            </ProtectedRoute>
          }
        />

        {/* Administrators only */}
        <Route path="admin" element={<Navigate to="/admin/seller-applications" replace />} />
        <Route
          path="admin/seller-applications"
          element={
            <ProtectedRoute adminOnly>
              <AdminSellerApplicationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/users"
          element={
            <ProtectedRoute adminOnly>
              <AdminUsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/items"
          element={
            <ProtectedRoute adminOnly>
              <AdminItemsPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
