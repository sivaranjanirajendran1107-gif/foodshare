import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createFoodRequest } from '../services/foodshareService';
import {
  AppPage,
  FoodDonation,
  LIMITS,
  RequestFoodCategory,
} from '../types/foodshare';

interface RequestFoodPageProps {
  selectedDonation: FoodDonation | null;
  onClearSelectedDonation: () => void;
  onOpenAuth: () => void;
  onNavigate: (page: AppPage) => void;
}

export function RequestFoodPage({
  selectedDonation,
  onClearSelectedDonation,
  onOpenAuth,
  onNavigate,
}: RequestFoodPageProps) {
  const { firebaseUser, profile, privateInfo } = useAuth();

  const [receiverName, setReceiverName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [foodRequired, setFoodRequired] = useState('');
  const [category, setCategory] = useState<RequestFoodCategory>('Veg');
  const [quantityRequired, setQuantityRequired] = useState('');
  const [peopleCount, setPeopleCount] = useState<string>('10');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [requiredDate, setRequiredDate] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState('');

  useEffect(() => {
    const tomorrow = new Date(Date.now() + 3600 * 1000 * 4).toISOString().slice(0, 16);
    if (!requiredDate) setRequiredDate(tomorrow);
  }, []);

  useEffect(() => {
    if (profile?.displayName && !receiverName) setReceiverName(profile.displayName);
    if ((privateInfo?.email || firebaseUser?.email) && !email) {
      setEmail(privateInfo?.email || firebaseUser?.email || '');
    }
    if (privateInfo?.phone && !phone) setPhone(privateInfo.phone);
    if (privateInfo?.address && !deliveryAddress) setDeliveryAddress(privateInfo.address);
  }, [profile, privateInfo, firebaseUser]);

  useEffect(() => {
    if (selectedDonation) {
      setFoodRequired(selectedDonation.foodName);
      setCategory(selectedDonation.category);
      setQuantityRequired(selectedDonation.quantity);
      setPeopleCount(String(selectedDonation.servings));
    }
  }, [selectedDonation]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!firebaseUser) {
      onOpenAuth();
      return;
    }

    if (!firebaseUser.emailVerified) {
      setError('Please verify your email address before submitting a food request.');
      onOpenAuth();
      return;
    }

    if (
      !receiverName.trim() ||
      !phone.trim() ||
      !email.trim() ||
      !foodRequired.trim() ||
      !quantityRequired.trim() ||
      !deliveryAddress.trim() ||
      !requiredDate
    ) {
      setError('Please complete all required fields.');
      return;
    }

    if (phone.trim().length < 5) {
      setError('Please enter a valid contact phone number.');
      return;
    }

    const parsedPeople = Number(peopleCount);
    if (!Number.isFinite(parsedPeople) || parsedPeople < 1 || parsedPeople > LIMITS.MAX_SERVINGS) {
      setError('Number of people must be between 1 and 10,000.');
      return;
    }

    setSubmitting(true);
    try {
      const id = await createFoodRequest({
        receiverId: firebaseUser.uid,
        donationId: selectedDonation?.id || '',
        donationTitle: selectedDonation?.foodName || '',
        donorId: selectedDonation?.donorId || '',
        receiverName,
        phone,
        email,
        foodRequired,
        category,
        quantityRequired,
        peopleCount: parsedPeople,
        deliveryAddress,
        requiredDate,
        notes,
      });
      setSubmittedId(id);
      onClearSelectedDonation();
      setNotes('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit food request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2 pb-6 border-b border-[#E5DEC9]">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C2520]">
          Request Food Support
        </h1>
        <p className="text-sm sm:text-base text-[#4A554E]">
          Request an available listing or submit a community meal need for shelters, charities, or
          households.
        </p>
      </div>

      {!firebaseUser && (
        <div className="p-5 rounded-2xl bg-[#EDF3EE] border border-[#C8DEC9] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#1E5B3A]">Sign in to submit a food request</h2>
            <p className="text-xs text-[#4A554E] mt-0.5">
              Signed-in receivers can track approvals and receive pickup coordinates in real time.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-4 py-2 rounded-lg bg-[#1E5B3A] text-white text-xs font-medium hover:bg-[#17482E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign In / Register
          </button>
        </div>
      )}

      {selectedDonation && (
        <div className="p-4 rounded-xl bg-[#FFF7ED] border border-[#F5CBA7] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#C25E1B]">Requesting Specific Listing</p>
            <p className="text-sm font-medium text-[#1C2520] mt-0.5">
              {selectedDonation.foodName} · {selectedDonation.quantity} · {selectedDonation.locationCity}
            </p>
          </div>
          <button
            type="button"
            onClick={onClearSelectedDonation}
            aria-label="Clear selected donation"
            className="p-1.5 rounded-lg text-[#4A554E] hover:bg-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {submittedId && (
        <div className="p-6 rounded-2xl bg-[#EDF3EE] border border-[#B5D6BC] space-y-3 animate-fade-up">
          <div className="flex items-center gap-2.5 text-[#1E5B3A]">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <h2 className="font-display text-lg font-semibold">Food Request Submitted</h2>
          </div>
          <p className="text-sm text-[#1C2520]">
            Your request is now pending review. Track approval updates and pickup instructions in
            your Receiver Dashboard.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-4 py-2 rounded-lg bg-[#1E5B3A] text-white text-xs font-medium hover:bg-[#17482E] cursor-pointer"
            >
              Open Receiver Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('listings')}
              className="px-4 py-2 rounded-lg bg-white border border-[#B5D6BC] text-[#1E5B3A] text-xs font-medium hover:bg-[#F7FBF8] cursor-pointer"
            >
              Browse More Listings
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E5DEC9] rounded-2xl p-6 sm:p-8 space-y-7"
      >
        <div className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#1C2520]">
            01. Receiver Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Receiver Name *
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.NAME_MAX}
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                placeholder="Sunrise Community Shelter"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Phone Number *
              </label>
              <input
                type="tel"
                required
                maxLength={LIMITS.PHONE_MAX}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 701-2234"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                required
                maxLength={LIMITS.EMAIL_MAX}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="coordinator@shelter.org"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 pt-6 border-t border-[#F0EAE0]">
          <h2 className="font-display text-xl font-semibold text-[#1C2520]">
            02. Food &amp; Delivery Requirements
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Food Required *
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.FOOD_NAME_MAX}
                value={foodRequired}
                onChange={(e) => setFoodRequired(e.target.value)}
                placeholder="Cooked Rice, Curry, or Ready Meal Boxes"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Food Category *
              </label>
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#F3EFE6] rounded-lg">
                {(['Veg', 'Non-Veg', 'Vegan', 'Any'] as RequestFoodCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      category === cat
                        ? 'bg-white text-[#1E5B3A] shadow-xs'
                        : 'text-[#4A554E] hover:text-[#1C2520]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Quantity Required *
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.QUANTITY_MAX}
                value={quantityRequired}
                onChange={(e) => setQuantityRequired(e.target.value)}
                placeholder="e.g., 25 meal packs or 4 catering trays"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Number of People *
              </label>
              <input
                type="number"
                required
                min={1}
                max={LIMITS.MAX_SERVINGS}
                value={peopleCount}
                onChange={(e) => setPeopleCount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm font-mono-nums focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Delivery / Pickup Location Address *
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.ADDRESS_MAX}
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="140 Meadowbrook St, Community Hall"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Required Date &amp; Time *
              </label>
              <input
                type="datetime-local"
                required
                value={requiredDate}
                onChange={(e) => setRequiredDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Additional Requirements or Dietary Notes
            </label>
            <textarea
              rows={3}
              maxLength={LIMITS.NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Allergy restrictions, pickup volunteer details, or utensil needs..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
            />
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-[#FFF4ED] border border-[#FCD9BD] text-sm text-[#C2410C] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('listings')}
            className="px-5 py-2.5 rounded-lg border border-[#D5CCB4] text-sm font-medium text-[#1C2520] hover:bg-[#F3EFE6] cursor-pointer"
          >
            Browse Listings
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-lg bg-[#1E5B3A] text-white text-sm font-medium hover:bg-[#17482E] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Submitting Request...' : 'Submit Food Request'}
          </button>
        </div>
      </form>
    </div>
  );
}
