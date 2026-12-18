import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  deleteContactMessage,
  deleteDonation,
  fetchAllUsersForAdmin,
  fetchContactMessagesForAdmin,
  getDonationContact,
  markNotificationRead,
  seedSampleDonations,
  subscribeUserRequests,
  updateDonationStatus,
  updateRequestStatus,
  updateUserByAdmin,
} from '../services/foodshareService';
import {
  AccountStatus,
  AppPage,
  ContactMessage,
  DonationContact,
  DonationStatus,
  FoodDonation,
  FoodRequest,
  getExpiryStatus,
  UserNotification,
  UserProfile,
  UserRole,
} from '../types/foodshare';

interface DashboardPageProps {
  donations: FoodDonation[];
  notifications: UserNotification[];
  onNavigate: (page: AppPage) => void;
  onOpenAuth: () => void;
}

type DashboardTab = 'donor' | 'receiver' | 'admin' | 'profile';

export function DashboardPage({
  donations,
  notifications,
  onNavigate,
  onOpenAuth,
}: DashboardPageProps) {
  const {
    firebaseUser,
    profile,
    privateInfo,
    isAdmin,
    updateUserProfile,
    signOutUser,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<DashboardTab>('donor');
  const [donorRequests, setDonorRequests] = useState<FoodRequest[]>([]);
  const [receiverRequests, setReceiverRequests] = useState<FoodRequest[]>([]);
  const [adminRequests, setAdminRequests] = useState<FoodRequest[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  const [revealedContacts, setRevealedContacts] = useState<Record<string, DonationContact>>({});
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  // Profile edit state
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<'donor' | 'receiver'>('donor');
  const [editOrg, setEditOrg] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');

  useEffect(() => {
    if (profile) {
      setEditName(profile.displayName || '');
      setEditRole(profile.role === 'receiver' ? 'receiver' : 'donor');
      setEditOrg(profile.organization || '');
      setEditCity(profile.city || '');
      if (isAdmin) {
        setActiveTab('admin');
      } else if (profile.role === 'receiver') {
        setActiveTab('receiver');
      } else {
        setActiveTab('donor');
      }
    }
    if (privateInfo) {
      setEditPhone(privateInfo.phone || '');
      setEditAddress(privateInfo.address || '');
    }
  }, [profile?.uid, isAdmin]);

  // Real-time request streams scoped by role
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    const unsubReceiver = subscribeUserRequests(firebaseUser.uid, 'receiver', setReceiverRequests);
    const unsubDonor = subscribeUserRequests(firebaseUser.uid, 'donor', setDonorRequests);
    let unsubAdmin = () => {};
    if (isAdmin) {
      unsubAdmin = subscribeUserRequests(firebaseUser.uid, 'admin', setAdminRequests);
    }
    return () => {
      unsubReceiver();
      unsubDonor();
      unsubAdmin();
    };
  }, [firebaseUser?.uid, firebaseUser?.emailVerified, isAdmin]);

  async function loadAdminCollections() {
    if (!isAdmin) return;
    setLoadingAdminData(true);
    try {
      const [usersList, msgsList] = await Promise.all([
        fetchAllUsersForAdmin(),
        fetchContactMessagesForAdmin(),
      ]);
      setAdminUsers(usersList);
      setContactMessages(msgsList);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load admin records.');
    } finally {
      setLoadingAdminData(false);
    }
  }

  useEffect(() => {
    if (isAdmin && activeTab === 'admin') {
      loadAdminCollections();
    }
  }, [isAdmin, activeTab]);

  const myDonations = useMemo(
    () => donations.filter((d) => d.donorId === firebaseUser?.uid),
    [donations, firebaseUser?.uid]
  );

  const myExpiryAlerts = useMemo(
    () =>
      myDonations.filter((d) => {
        if (d.status === 'Completed') return false;
        const exp = getExpiryStatus(d.expiresAt);
        return exp.isExpired || exp.isExpiringSoon;
      }),
    [myDonations]
  );

  const expiredAllDonations = useMemo(
    () => donations.filter((d) => getExpiryStatus(d.expiresAt).isExpired),
    [donations]
  );

  if (!firebaseUser) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-5">
        <h1 className="font-display text-3xl font-semibold text-[#1C2520]">
          Sign In to Access Your Dashboard
        </h1>
        <p className="text-sm text-[#4A554E] max-w-md mx-auto">
          Manage your food donations, track incoming or outgoing meal requests, view expiry alerts,
          and coordinate safe pickups.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="px-6 py-3 rounded-lg bg-[#1E5B3A] text-white text-sm font-medium hover:bg-[#17482E] cursor-pointer"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  if (!firebaseUser.emailVerified) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-5">
        <h1 className="font-display text-3xl font-semibold text-[#1C2520]">
          Verify Your Email to Continue
        </h1>
        <p className="text-sm text-[#4A554E] max-w-md mx-auto">
          Please open the verification link sent to <strong>{firebaseUser.email}</strong> or sign in
          with Google for instant access.
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-5 py-2.5 rounded-lg bg-[#1E5B3A] text-white text-sm font-medium cursor-pointer"
          >
            Check Verification Status
          </button>
          <button
            type="button"
            onClick={() => signOutUser()}
            className="px-5 py-2.5 rounded-lg border border-[#D5CCB4] text-sm font-medium text-[#1C2520] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  async function handleRevealContact(donationId: string) {
    setErrorMessage('');
    try {
      const contact = await getDonationContact(donationId);
      if (contact) {
        setRevealedContacts((prev) => ({ ...prev, [donationId]: contact }));
      } else {
        setErrorMessage('Pickup contact details are not available for this listing.');
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to view pickup contact details.'
      );
    }
  }

  async function handleDeleteExpired() {
    if (expiredAllDonations.length === 0) return;
    setBusyAction(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      for (const item of expiredAllDonations) {
        await deleteDonation(item.id);
      }
      setStatusMessage(`Removed ${expiredAllDonations.length} expired food listing(s).`);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to remove expired listings.');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleSeedSamples() {
    if (!firebaseUser) return;
    setBusyAction(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const count = await seedSampleDonations(
        firebaseUser.uid,
        profile?.displayName || 'FoodShare Partner Kitchen',
        firebaseUser.email || 'admin@foodshare.community'
      );
      setStatusMessage(`Added ${count} sample community food donations to Firestore.`);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to seed sample donations.');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusyAction(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await updateUserProfile({
        displayName: editName,
        role: editRole,
        organization: editOrg,
        city: editCity,
        phone: editPhone,
        address: editAddress,
      });
      setStatusMessage('Profile and contact preferences saved.');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setBusyAction(false);
    }
  }

  const unreadNotifs = notifications.filter((n) => !n.read);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Workspace Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E5DEC9]">
        <div>
          <p className="text-xs font-medium text-[#1E5B3A]">
            {isAdmin
              ? 'Administrator Workspace'
              : profile?.role === 'receiver'
              ? 'Receiver Workspace'
              : 'Donor Workspace'}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1C2520] mt-0.5">
            Welcome, {profile?.displayName || firebaseUser.displayName || 'Member'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('donate')}
            className="px-4 py-2 rounded-lg bg-[#E06D2B] text-white text-xs font-medium hover:bg-[#C85A1B] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Donate Food
          </button>
          <button
            type="button"
            onClick={() => onNavigate('request')}
            className="px-4 py-2 rounded-lg bg-[#1E5B3A] text-white text-xs font-medium hover:bg-[#17482E] cursor-pointer whitespace-nowrap"
          >
            Request Food
          </button>
          <button
            type="button"
            onClick={() => signOutUser()}
            className="px-3.5 py-2 rounded-lg border border-[#D5CCB4] text-xs font-medium text-[#1C2520] hover:bg-[#F3EFE6] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Role Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE6] rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('donor')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'donor'
                ? 'bg-white text-[#1E5B3A] shadow-xs'
                : 'text-[#4A554E] hover:text-[#1C2520]'
            }`}
          >
            Donor Dashboard ({myDonations.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('receiver')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'receiver'
                ? 'bg-white text-[#1E5B3A] shadow-xs'
                : 'text-[#4A554E] hover:text-[#1C2520]'
            }`}
          >
            Receiver Dashboard ({receiverRequests.length})
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'admin'
                  ? 'bg-white text-[#1E5B3A] shadow-xs'
                  : 'text-[#4A554E] hover:text-[#1C2520]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'profile'
                ? 'bg-white text-[#1E5B3A] shadow-xs'
                : 'text-[#4A554E] hover:text-[#1C2520]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            Notifications &amp; Profile
            {unreadNotifs.length > 0 && (
              <span className="font-mono-nums text-[#E06D2B]">({unreadNotifs.length})</span>
            )}
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-[#EDF3EE] border border-[#C8DEC9] text-sm text-[#1E5B3A] flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {statusMessage}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage('')}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-[#FFF4ED] border border-[#FCD9BD] text-sm text-[#C2410C] flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {errorMessage}
          </span>
          <button
            type="button"
            onClick={() => setErrorMessage('')}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* DONOR DASHBOARD */}
      {activeTab === 'donor' && (
        <div className="space-y-8">
          {myExpiryAlerts.length > 0 && (
            <div className="p-5 rounded-2xl bg-[#FFF7ED] border border-[#F5CBA7] space-y-2">
              <div className="flex items-center gap-2 text-[#C25E1B] text-sm font-semibold">
                <AlertTriangle className="w-4 h-4" />
                <span>Food Expiry Alerts ({myExpiryAlerts.length})</span>
              </div>
              <div className="space-y-1.5 text-xs text-[#1C2520]">
                {myExpiryAlerts.map((d) => {
                  const exp = getExpiryStatus(d.expiresAt);
                  return (
                    <div key={d.id} className="flex items-center justify-between gap-4">
                      <span>
                        <strong>{d.foodName}</strong> · {exp.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteDonation(d.id)}
                        className="text-[#B91C1C] hover:underline cursor-pointer"
                      >
                        Remove listing
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Incoming Requests for Donor's Food */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#1C2520]">
              Incoming Pickup Requests ({donorRequests.length})
            </h2>
            {donorRequests.length === 0 ? (
              <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 text-sm text-[#4A554E]">
                No incoming requests on your listings yet.
              </div>
            ) : (
              <div className="bg-white border border-[#E5DEC9] rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5DEC9] text-xs text-[#4A554E] bg-[#FDFBF7]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Receiver</th>
                      <th className="py-3 px-4 font-medium">Food Requested</th>
                      <th className="py-3 px-4 font-medium text-right">People</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EAE0]">
                    {donorRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-[#FDFBF7]">
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#1C2520]">{req.receiverName}</div>
                          <div className="text-xs text-[#6B756E]">{req.phone}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-[#1C2520]">{req.foodRequired}</div>
                          <div className="text-xs text-[#6B756E]">{req.quantityRequired}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-nums">{req.peopleCount}</td>
                        <td className="py-3 px-4 text-xs font-medium">{req.status}</td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            {req.status === 'Pending' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => updateRequestStatus(req, 'Approved')}
                                  className="px-2.5 py-1 rounded bg-[#1E5B3A] text-white text-xs cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateRequestStatus(req, 'Rejected')}
                                  className="px-2.5 py-1 rounded border border-[#D5CCB4] text-xs text-[#B91C1C] cursor-pointer"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {req.status === 'Approved' && (
                              <button
                                type="button"
                                onClick={() => updateRequestStatus(req, 'Fulfilled')}
                                className="px-2.5 py-1 rounded bg-[#E06D2B] text-white text-xs cursor-pointer"
                              >
                                Mark Completed
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Donor's Donation History */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#1C2520]">
                Your Donation History ({myDonations.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('donate')}
                className="text-xs font-medium text-[#E06D2B] hover:underline cursor-pointer"
              >
                + Post New Donation
              </button>
            </div>

            {myDonations.length === 0 ? (
              <div className="bg-white border border-[#E5DEC9] rounded-2xl p-8 text-center space-y-3">
                <p className="text-sm text-[#4A554E]">
                  You have not posted any food donations yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('donate')}
                  className="px-5 py-2.5 rounded-lg bg-[#E06D2B] text-white text-xs font-medium cursor-pointer"
                >
                  Donate Food Now
                </button>
              </div>
            ) : (
              <div className="bg-white border border-[#E5DEC9] rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E5DEC9] text-xs text-[#4A554E] bg-[#FDFBF7]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Food Name</th>
                      <th className="py-3 px-4 font-medium">Category</th>
                      <th className="py-3 px-4 font-medium text-right">Servings</th>
                      <th className="py-3 px-4 font-medium">Expiry</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EAE0]">
                    {myDonations.map((item) => {
                      const exp = getExpiryStatus(item.expiresAt);
                      return (
                        <tr key={item.id} className="hover:bg-[#FDFBF7]">
                          <td className="py-3 px-4">
                            <div className="font-medium text-[#1C2520]">{item.foodName}</div>
                            <div className="text-xs text-[#6B756E]">{item.quantity}</div>
                          </td>
                          <td className="py-3 px-4 text-xs">{item.category}</td>
                          <td className="py-3 px-4 text-right font-mono-nums">{item.servings}</td>
                          <td
                            className={`py-3 px-4 text-xs ${
                              exp.isExpired
                                ? 'text-[#B91C1C] font-medium'
                                : exp.isExpiringSoon
                                ? 'text-[#C25E1B] font-medium'
                                : 'text-[#4A554E]'
                            }`}
                          >
                            {exp.label}
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={item.status}
                              disabled={item.status === 'Completed'}
                              onChange={(e) =>
                                updateDonationStatus(item.id, e.target.value as DonationStatus)
                              }
                              aria-label={`Status for ${item.foodName}`}
                              className="px-2.5 py-1 rounded border border-[#D5CCB4] bg-white text-xs"
                            >
                              <option value="Available">Available</option>
                              <option value="Reserved">Reserved</option>
                              <option value="Completed">Completed</option>
                            </select>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => deleteDonation(item.id)}
                              aria-label={`Delete ${item.foodName}`}
                              className="p-1.5 rounded text-[#B91C1C] hover:bg-[#FFF4ED] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* RECEIVER DASHBOARD */}
      {activeTab === 'receiver' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#1C2520]">
              Your Food Requests ({receiverRequests.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('listings')}
              className="text-xs font-medium text-[#1E5B3A] hover:underline cursor-pointer"
            >
              Browse Available Food →
            </button>
          </div>

          {receiverRequests.length === 0 ? (
            <div className="bg-white border border-[#E5DEC9] rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm text-[#4A554E]">
                You have not submitted any food requests yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('request')}
                className="px-5 py-2.5 rounded-lg bg-[#1E5B3A] text-white text-xs font-medium cursor-pointer"
              >
                Submit a Food Request
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {receiverRequests.map((req) => {
                const revealed = req.donationId ? revealedContacts[req.donationId] : undefined;
                return (
                  <div
                    key={req.id}
                    className="bg-white border border-[#E5DEC9] rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#4A554E]">
                          {req.category} · <span className="font-mono-nums">{req.peopleCount} people</span>
                        </p>
                        <h3 className="font-display text-lg font-semibold text-[#1C2520] mt-0.5">
                          {req.foodRequired}
                        </h3>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          req.status === 'Approved' || req.status === 'Fulfilled'
                            ? 'text-[#1E5B3A]'
                            : req.status === 'Rejected'
                            ? 'text-[#B91C1C]'
                            : 'text-[#C25E1B]'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>

                    <p className="text-xs text-[#4A554E]">
                      Quantity: {req.quantityRequired} · Required by {req.requiredDate.replace('T', ' ')}
                    </p>
                    <p className="text-xs text-[#6B756E] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {req.deliveryAddress}
                    </p>

                    {req.donationId && (req.status === 'Approved' || req.status === 'Fulfilled') && (
                      <div className="pt-2 border-t border-[#F0EAE0]">
                        {revealed ? (
                          <div className="p-3 rounded-lg bg-[#EDF3EE] text-xs text-[#1C2520] space-y-1">
                            <p className="font-semibold text-[#1E5B3A]">Approved Pickup Contact</p>
                            <p>Address: {revealed.pickupAddress}</p>
                            <p>
                              Phone: {revealed.phone} · Email: {revealed.email}
                            </p>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRevealContact(req.donationId!)}
                            className="text-xs font-medium text-[#1E5B3A] hover:underline cursor-pointer"
                          >
                            View Approved Pickup Address &amp; Phone
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ADMIN DASHBOARD */}
      {activeTab === 'admin' && isAdmin && (
        <div className="space-y-10">
          {/* Admin KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-4">
              <p className="text-xs text-[#4A554E]">Total Food Donations</p>
              <p className="font-mono-nums text-2xl font-semibold text-[#1C2520] mt-1">
                {donations.length}
              </p>
            </div>
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-4">
              <p className="text-xs text-[#4A554E]">Available Food</p>
              <p className="font-mono-nums text-2xl font-semibold text-[#1E5B3A] mt-1">
                {donations.filter((d) => d.status === 'Available').length}
              </p>
            </div>
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-4">
              <p className="text-xs text-[#4A554E]">Completed Donations</p>
              <p className="font-mono-nums text-2xl font-semibold text-[#1C2520] mt-1">
                {donations.filter((d) => d.status === 'Completed').length}
              </p>
            </div>
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-4">
              <p className="text-xs text-[#4A554E]">Total Requests</p>
              <p className="font-mono-nums text-2xl font-semibold text-[#1C2520] mt-1">
                {adminRequests.length}
              </p>
            </div>
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-4">
              <p className="text-xs text-[#4A554E]">Pending Requests</p>
              <p className="font-mono-nums text-2xl font-semibold text-[#E06D2B] mt-1">
                {adminRequests.filter((r) => r.status === 'Pending').length}
              </p>
            </div>
          </div>

          {/* Admin Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#EDF3EE] border border-[#C8DEC9] rounded-2xl p-4">
            <div className="text-sm text-[#1C2520]">
              <strong>Operations Bar:</strong>{' '}
              <span className="font-mono-nums">{expiredAllDonations.length}</span> expired listing(s)
              detected.
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={busyAction || expiredAllDonations.length === 0}
                onClick={handleDeleteExpired}
                className="px-4 py-2 rounded-lg bg-[#B91C1C] text-white text-xs font-medium hover:bg-[#991B1B] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Expired Food Listings
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={handleSeedSamples}
                className="px-4 py-2 rounded-lg bg-[#1E5B3A] text-white text-xs font-medium hover:bg-[#17482E] disabled:opacity-50 cursor-pointer"
              >
                Seed 4 Sample Donations
              </button>
              <button
                type="button"
                disabled={loadingAdminData}
                onClick={loadAdminCollections}
                className="px-3.5 py-2 rounded-lg bg-white border border-[#C8DEC9] text-xs font-medium text-[#1E5B3A] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminData ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          {/* Manage Requests */}
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#1C2520]">
              Manage Food Requests
            </h2>
            <div className="bg-white border border-[#E5DEC9] rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5DEC9] text-xs text-[#4A554E] bg-[#FDFBF7]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Receiver</th>
                    <th className="py-3 px-4 font-medium">Food Required</th>
                    <th className="py-3 px-4 font-medium text-right">People</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EAE0]">
                  {adminRequests.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 px-4 text-center text-xs text-[#6B756E]">
                        No food requests submitted yet.
                      </td>
                    </tr>
                  ) : (
                    adminRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-[#FDFBF7]">
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#1C2520]">{req.receiverName}</div>
                          <div className="text-xs text-[#6B756E]">
                            {req.email} · {req.phone}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-[#1C2520]">{req.foodRequired}</div>
                          <div className="text-xs text-[#6B756E]">
                            {req.category} · {req.quantityRequired}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-nums">{req.peopleCount}</td>
                        <td className="py-3 px-4 text-xs font-semibold">{req.status}</td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateRequestStatus(req, 'Approved')}
                              title="Approve request"
                              className="px-2.5 py-1 rounded bg-[#1E5B3A] text-white text-xs inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => updateRequestStatus(req, 'Rejected')}
                              title="Reject request"
                              className="px-2.5 py-1 rounded border border-[#D5CCB4] text-xs text-[#B91C1C] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => updateRequestStatus(req, 'Fulfilled')}
                              className="px-2.5 py-1 rounded bg-[#E06D2B] text-white text-xs cursor-pointer"
                            >
                              Complete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Manage Food Donations */}
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#1C2520]">
              Manage All Food Donations
            </h2>
            <div className="bg-white border border-[#E5DEC9] rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5DEC9] text-xs text-[#4A554E] bg-[#FDFBF7]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Food &amp; Donor</th>
                    <th className="py-3 px-4 font-medium">Location</th>
                    <th className="py-3 px-4 font-medium text-right">Servings</th>
                    <th className="py-3 px-4 font-medium">Expiry</th>
                    <th className="py-3 px-4 font-medium">Availability</th>
                    <th className="py-3 px-4 font-medium text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EAE0]">
                  {donations.map((d) => {
                    const exp = getExpiryStatus(d.expiresAt);
                    return (
                      <tr key={d.id} className="hover:bg-[#FDFBF7]">
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#1C2520]">{d.foodName}</div>
                          <div className="text-xs text-[#6B756E]">
                            {d.donorName} · {d.category}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#4A554E]">{d.locationCity}</td>
                        <td className="py-3 px-4 text-right font-mono-nums">{d.servings}</td>
                        <td
                          className={`py-3 px-4 text-xs ${
                            exp.isExpired ? 'text-[#B91C1C] font-semibold' : 'text-[#4A554E]'
                          }`}
                        >
                          {exp.label}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={d.status}
                            onChange={(e) =>
                              updateDonationStatus(d.id, e.target.value as DonationStatus)
                            }
                            aria-label={`Availability for ${d.foodName}`}
                            className="px-2.5 py-1 rounded border border-[#D5CCB4] bg-white text-xs"
                          >
                            <option value="Available">Available</option>
                            <option value="Reserved">Reserved</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => deleteDonation(d.id)}
                            aria-label={`Delete ${d.foodName}`}
                            className="p-1.5 rounded text-[#B91C1C] hover:bg-[#FFF4ED] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Manage Donors & Receivers */}
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#1C2520]">
              Manage Donors &amp; Receivers ({adminUsers.length})
            </h2>
            <div className="bg-white border border-[#E5DEC9] rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5DEC9] text-xs text-[#4A554E] bg-[#FDFBF7]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Member Name</th>
                    <th className="py-3 px-4 font-medium">Organization / City</th>
                    <th className="py-3 px-4 font-medium">Role</th>
                    <th className="py-3 px-4 font-medium">Account Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EAE0]">
                  {adminUsers.map((u) => (
                    <tr key={u.uid} className="hover:bg-[#FDFBF7]">
                      <td className="py-3 px-4 font-medium text-[#1C2520]">{u.displayName}</td>
                      <td className="py-3 px-4 text-xs text-[#4A554E]">
                        {u.organization || '—'} · {u.city || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.role}
                          onChange={async (e) => {
                            await updateUserByAdmin(u.uid, { role: e.target.value as UserRole });
                            loadAdminCollections();
                          }}
                          aria-label={`Role for ${u.displayName}`}
                          className="px-2.5 py-1 rounded border border-[#D5CCB4] bg-white text-xs"
                        >
                          <option value="donor">donor</option>
                          <option value="receiver">receiver</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.status}
                          onChange={async (e) => {
                            await updateUserByAdmin(u.uid, {
                              status: e.target.value as AccountStatus,
                            });
                            loadAdminCollections();
                          }}
                          aria-label={`Status for ${u.displayName}`}
                          className="px-2.5 py-1 rounded border border-[#D5CCB4] bg-white text-xs"
                        >
                          <option value="active">active</option>
                          <option value="suspended">suspended</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Contact Inquiries */}
          {contactMessages.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-2xl font-semibold text-[#1C2520]">
                Contact Messages ({contactMessages.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {contactMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="bg-white border border-[#E5DEC9] rounded-xl p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[#1C2520]">{msg.subject}</h3>
                        <p className="text-xs text-[#6B756E]">
                          {msg.name} · {msg.email}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteContactMessage(msg.id);
                          loadAdminCollections();
                        }}
                        className="p-1 text-[#B91C1C] hover:bg-[#FFF4ED] rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#4A554E] leading-relaxed">{msg.message}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* PROFILE & NOTIFICATIONS */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#1C2520]">
              Notifications &amp; Confirmation Alerts
            </h2>
            {notifications.length === 0 ? (
              <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 text-sm text-[#4A554E]">
                No notifications yet. Confirmations and alerts appear here automatically.
              </div>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 rounded-xl border ${
                      n.read
                        ? 'bg-white border-[#E5DEC9]'
                        : 'bg-[#EDF3EE] border-[#B5D6BC]'
                    } flex items-start justify-between gap-3`}
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#1C2520]">{n.title}</p>
                      <p className="text-xs text-[#4A554E]">{n.message}</p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-xs font-medium text-[#1E5B3A] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            <form
              onSubmit={handleSaveProfile}
              className="bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2 text-[#1E5B3A]">
                <UserCheck className="w-5 h-5" />
                <h2 className="font-display text-xl font-semibold text-[#1C2520]">
                  Member Profile &amp; Saved Address
                </h2>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A554E] mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm"
                />
              </div>

              {!isAdmin && (
                <div>
                  <label className="block text-xs font-medium text-[#4A554E] mb-1">
                    Primary Role
                  </label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as 'donor' | 'receiver')}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm"
                  >
                    <option value="donor">Food Donor</option>
                    <option value="receiver">Food Receiver</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#4A554E] mb-1">
                    Kitchen / Organization
                  </label>
                  <input
                    type="text"
                    value={editOrg}
                    onChange={(e) => setEditOrg(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A554E] mb-1">
                    Neighborhood / City
                  </label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    placeholder="Midtown"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A554E] mb-1">
                  Phone Number (Private)
                </label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A554E] mb-1">
                  Default Pickup / Delivery Address (Private)
                </label>
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="Street address"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={busyAction}
                className="w-full py-2.5 px-4 rounded-lg bg-[#1E5B3A] text-white text-sm font-medium hover:bg-[#17482E] transition-colors cursor-pointer disabled:opacity-60"
              >
                {busyAction ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
