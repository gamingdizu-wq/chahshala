import { Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthProvider'
import { AdvancedOrderingProvider } from '@/context/AdvancedOrderingProvider'
import { OrderingProvider } from '@/context/OrderingProvider'
import { IntegrationsProvider } from '@/context/IntegrationsProvider'
import { OperationsProvider } from '@/context/OperationsProvider'
import { RetentionProvider } from '@/context/RetentionProvider'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { AppShell } from '@/components/layout/AppShell'
import { AdminDashboardPage } from '@/pages/AdminDashboardPage'
import { AdvancedOrderingPage } from '@/pages/AdvancedOrderingPage'
import { AuthPage } from '@/pages/AuthPage'
import { CheckoutPage } from '@/pages/CheckoutPage'
import { ComboBuilderPage } from '@/pages/ComboBuilderPage'
import { DeliveryDashboardPage } from '@/pages/DeliveryDashboardPage'
import { HomePage } from '@/pages/HomePage'
import { KitchenDashboardPage } from '@/pages/KitchenDashboardPage'
import { MenuPage } from '@/pages/MenuPage'
import { OrderTrackingPage } from '@/pages/OrderTrackingPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { QrOrderingPage } from '@/pages/QrOrderingPage'
import { RewardsWalletPage } from '@/pages/RewardsWalletPage'
import { SupportPage } from '@/pages/SupportPage'

export function App() {
  return (
    <AuthProvider>
      <OrderingProvider>
        <AdvancedOrderingProvider>
          <RetentionProvider>
            <OperationsProvider>
              <IntegrationsProvider>
                <AppShell>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/menu" element={<MenuPage />} />
                <Route path="/combos" element={<ComboBuilderPage />} />
                <Route path="/plans" element={<AdvancedOrderingPage />} />
                <Route path="/rewards" element={<RewardsWalletPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/track" element={<OrderTrackingPage />} />
                <Route path="/track/:orderId" element={<OrderTrackingPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/qr-order" element={<QrOrderingPage />} />
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/kitchen" element={<KitchenDashboardPage />} />
                <Route path="/delivery" element={<DeliveryDashboardPage />} />
                <Route path="/support" element={<SupportPage />} />
              </Routes>
              </AppShell>
              </IntegrationsProvider>
            </OperationsProvider>
          </RetentionProvider>
        </AdvancedOrderingProvider>
      </OrderingProvider>
    </AuthProvider>
  )
}

export default App
