import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { profile } from './content/profile';
import { AboutMePage } from './pages/AboutMePage';
import { AboutPage } from './pages/AboutPage';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { BakeDetailPage } from './pages/BakeDetailPage';
import { BakesPage } from './pages/BakesPage';
import { BasketPage } from './pages/BasketPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ControlPage } from './pages/ControlPage';
import { HomePage } from './pages/HomePage';
import { InboxMessagePage, InboxPage } from './pages/InboxPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OrderPage } from './pages/OrderPage';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        {profile && <Route path="about-me" element={<AboutMePage profile={profile} />} />}
        <Route path="bakes" element={<BakesPage />} />
        <Route path="bakes/:slug" element={<BakeDetailPage />} />
        <Route path="basket" element={<BasketPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="orders/:number" element={<OrderPage />} />
        <Route path="inbox" element={<InboxPage />} />
        <Route path="inbox/:id" element={<InboxMessagePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="control" element={<ControlPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
