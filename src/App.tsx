import { useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { ChatbotWidget } from './components/ChatbotWidget';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AboutContactPage } from './pages/AboutContactPage';
import { DashboardPage } from './pages/DashboardPage';
import { DonateFoodPage } from './pages/DonateFoodPage';
import { FoodListingsPage } from './pages/FoodListingsPage';
import { HomePage } from './pages/HomePage';
import { RequestFoodPage } from './pages/RequestFoodPage';
import {
  subscribeNotifications,
  subscribePublicDonations,
  subscribeUserRequests,
} from './services/foodshareService';
import { AppPage, FoodDonation, FoodRequest, UserNotification } from './types/foodshare';

function FoodShareAppShell() {
  const { firebaseUser } = useAuth();
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [donations, setDonations] = useState<FoodDonation[]>([]);
  const [loadingDonations, setLoadingDonations] = useState(true);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [userRequests, setUserRequests] = useState<FoodRequest[]>([]);
  const [selectedDonationForRequest, setSelectedDonationForRequest] =
    useState<FoodDonation | null>(null);

  useEffect(() => {
    setLoadingDonations(true);
    const unsub = subscribePublicDonations(
      (items) => {
        setDonations(items);
        setLoadingDonations(false);
      },
      () => {
        setLoadingDonations(false);
      }
    );
    return unsub;
  }, []);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setNotifications([]);
      setUserRequests([]);
      return;
    }
    const unsubNotifs = subscribeNotifications(firebaseUser.uid, setNotifications);
    const unsubReqs = subscribeUserRequests(firebaseUser.uid, 'receiver', setUserRequests);
    return () => {
      unsubNotifs();
      unsubReqs();
    };
  }, [firebaseUser?.uid, firebaseUser?.emailVerified]);

  function handleNavigate(page: AppPage) {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleRequestFood(donation: FoodDonation) {
    setSelectedDonationForRequest(donation);
    handleNavigate('request');
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-[#1C2520]">
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onOpenAuth={() => setAuthModalOpen(true)}
        unreadCount={unreadCount}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            donations={donations}
            loadingDonations={loadingDonations}
            onNavigate={handleNavigate}
            onRequestFood={handleRequestFood}
          />
        )}

        {currentPage === 'listings' && (
          <FoodListingsPage
            donations={donations}
            loading={loadingDonations}
            onRequestFood={handleRequestFood}
            onNavigateDonate={() => handleNavigate('donate')}
          />
        )}

        {currentPage === 'donate' && (
          <DonateFoodPage
            onOpenAuth={() => setAuthModalOpen(true)}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'request' && (
          <RequestFoodPage
            selectedDonation={selectedDonationForRequest}
            onClearSelectedDonation={() => setSelectedDonationForRequest(null)}
            onOpenAuth={() => setAuthModalOpen(true)}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'dashboard' && (
          <DashboardPage
            donations={donations}
            notifications={notifications}
            onNavigate={handleNavigate}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}

        {(currentPage === 'about' || currentPage === 'contact') && (
          <AboutContactPage
            initialTab={currentPage === 'contact' ? 'contact' : 'about'}
            onNavigate={handleNavigate}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />

      <ChatbotWidget donations={donations} userRequests={userRequests} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <FoodShareAppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
