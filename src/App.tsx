/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { MobileBottomBar } from './components/MobileBottomBar';
import { Navbar } from './components/Navbar';
import { LodgeProvider, useLodge } from './context/LodgeContext';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AboutPage } from './pages/public/AboutPage';
import { AuthPage } from './pages/public/AuthPage';
import { BookingPage } from './pages/public/BookingPage';
import { BranchPage } from './pages/public/BranchPage';
import { ContactPage } from './pages/public/ContactPage';
import { CustomerProfilePage } from './pages/public/CustomerProfilePage';
import { GalleryPage } from './pages/public/GalleryPage';
import { HomePage } from './pages/public/HomePage';
import { MyBookingsPage } from './pages/public/MyBookingsPage';
import { RoomDetailsPage } from './pages/public/RoomDetailsPage';
import { StaffDashboard } from './pages/staff/StaffDashboard';
import { StaffLoginPage } from './pages/staff/StaffLoginPage';

function LodgeShell() {
  const { page } = useLodge();

  const renderPage = () => {
    switch (page) {
      case 'home':
        return <HomePage />;
      case 'about':
        return <AboutPage />;
      case 'dhankawadi':
        return <BranchPage branchId="dhankawadi" />;
      case 'nahre':
        return <BranchPage branchId="nahre" />;
      case 'room-details':
        return <RoomDetailsPage />;
      case 'gallery':
        return <GalleryPage />;
      case 'booking':
        return <BookingPage />;
      case 'contact':
        return <ContactPage />;
      case 'customer-register':
        return <AuthPage initialMode="register" />;
      case 'customer-login':
        return <AuthPage initialMode="login" />;
      case 'customer-profile':
        return <CustomerProfilePage />;
      case 'my-bookings':
        return <MyBookingsPage />;
      case 'staff-login':
        return <StaffLoginPage />;
      case 'staff-dashboard':
        return <StaffDashboard />;
      case 'admin-login':
        return <AdminLoginPage />;
      case 'admin-dashboard':
        return <AdminDashboard />;
      default:
        return <HomePage />;
    }
  };

  const isPortalView = page === 'staff-dashboard' || page === 'admin-dashboard';

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#FAF8F5] text-[#161412] dark:bg-[#11100E] dark:text-[#F4EFE6] ${
        !isPortalView ? 'pb-[64px] lg:pb-0' : ''
      }`}
    >
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      {!isPortalView && <Footer />}
      <MobileBottomBar />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LodgeProvider>
        <LodgeShell />
      </LodgeProvider>
    </ErrorBoundary>
  );
}
