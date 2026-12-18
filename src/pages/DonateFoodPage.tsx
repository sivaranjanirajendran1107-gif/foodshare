import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ImagePlus, ShieldCheck, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createDonation, uploadFoodImage } from '../services/foodshareService';
import {
  AppPage,
  CURATED_FOOD_IMAGES,
  FoodCategory,
  LIMITS,
} from '../types/foodshare';

interface DonateFoodPageProps {
  onOpenAuth: () => void;
  onNavigate: (page: AppPage) => void;
}

export function DonateFoodPage({ onOpenAuth, onNavigate }: DonateFoodPageProps) {
  const { firebaseUser, profile, privateInfo } = useAuth();

  const [donorName, setDonorName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [foodName, setFoodName] = useState('');
  const [category, setCategory] = useState<FoodCategory>('Veg');
  const [quantity, setQuantity] = useState('');
  const [servings, setServings] = useState<string>('15');
  const [preparedAt, setPreparedAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [locationCity, setLocationCity] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupWindow, setPickupWindow] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(CURATED_FOOD_IMAGES.Veg[0].url);
  const [safetyConfirmed, setSafetyConfirmed] = useState(false);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadNotice, setUploadNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successId, setSuccessId] = useState('');

  useEffect(() => {
    const now = new Date();
    const prepDefault = new Date(now.getTime() - 60 * 60 * 1000).toISOString().slice(0, 16);
    const expDefault = new Date(now.getTime() + 14 * 60 * 60 * 1000).toISOString().slice(0, 16);
    if (!preparedAt) setPreparedAt(prepDefault);
    if (!expiresAt) setExpiresAt(expDefault);
  }, []);

  useEffect(() => {
    if (profile?.displayName && !donorName) setDonorName(profile.displayName);
    if ((privateInfo?.email || firebaseUser?.email) && !email) {
      setEmail(privateInfo?.email || firebaseUser?.email || '');
    }
    if (privateInfo?.phone && !phone) setPhone(privateInfo.phone);
    if (profile?.city && !locationCity) setLocationCity(profile.city);
    if (privateInfo?.address && !pickupAddress) setPickupAddress(privateInfo.address);
  }, [profile, privateInfo, firebaseUser]);

  async function handleImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!firebaseUser) {
      onOpenAuth();
      return;
    }

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be under 5 MB.');
      return;
    }

    setError('');
    setUploadNotice('');
    setUploadingImage(true);
    try {
      const url = await uploadFoodImage(file, firebaseUser.uid);
      setImageUrl(url);
      setUploadNotice('Photo uploaded to Firebase Storage.');
    } catch {
      setUploadNotice(
        'Direct Firebase Storage upload is currently restricted on this project; using your selected verified dish illustration instead.'
      );
    } finally {
      setUploadingImage(false);
    }
  }

  function handleCategoryChange(nextCat: FoodCategory) {
    setCategory(nextCat);
    const isUsingDefault = Object.values(CURATED_FOOD_IMAGES)
      .flat()
      .some((img) => img.url === imageUrl);
    if (isUsingDefault) {
      setImageUrl(CURATED_FOOD_IMAGES[nextCat][0].url);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!firebaseUser) {
      onOpenAuth();
      return;
    }

    if (!firebaseUser.emailVerified) {
      setError('Please verify your email address before posting a food donation.');
      onOpenAuth();
      return;
    }

    if (!donorName.trim() || !email.trim() || !phone.trim() || !foodName.trim()) {
      setError('Please complete all required donor and food fields.');
      return;
    }

    if (phone.trim().length < 5) {
      setError('Please enter a valid contact phone number.');
      return;
    }

    const parsedServings = Number(servings);
    if (!Number.isFinite(parsedServings) || parsedServings < 1 || parsedServings > LIMITS.MAX_SERVINGS) {
      setError('Number of people served must be between 1 and 10,000.');
      return;
    }

    if (!preparedAt || !expiresAt) {
      setError('Please specify both food preparation and expiry date/time.');
      return;
    }

    if (new Date(expiresAt).getTime() <= new Date(preparedAt).getTime()) {
      setError('Expiry date and time must be after the preparation date and time.');
      return;
    }

    if (!locationCity.trim() || !pickupAddress.trim() || !pickupWindow.trim()) {
      setError('Please fill in pickup city/area, pickup address, and pickup window.');
      return;
    }

    if (!safetyConfirmed) {
      setError('Please confirm the Food Safety Confirmation checkbox before publishing.');
      return;
    }

    setSubmitting(true);
    try {
      const id = await createDonation({
        donorId: firebaseUser.uid,
        donorName,
        email,
        phone,
        foodName,
        category,
        quantity,
        servings: parsedServings,
        preparedAt,
        expiresAt,
        locationCity,
        pickupAddress,
        pickupWindow,
        description,
        imageUrl,
        safetyConfirmed: true,
      });
      setSuccessId(id);
      setFoodName('');
      setQuantity('');
      setDescription('');
      setSafetyConfirmed(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to publish donation.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2 pb-6 border-b border-[#E5DEC9]">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C2520]">
          Donate Surplus Food
        </h1>
        <p className="text-sm sm:text-base text-[#4A554E]">
          Share freshly prepared or surplus food with verified local receivers. Exact pickup
          addresses remain private until a pickup is approved.
        </p>
      </div>

      {!firebaseUser && (
        <div className="p-5 rounded-2xl bg-[#EDF3EE] border border-[#C8DEC9] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#1E5B3A]">Sign in to publish your donation</h2>
            <p className="text-xs text-[#4A554E] mt-0.5">
              Authentication protects donor contact details and enables real-time request alerts.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-4 py-2 rounded-lg bg-[#1E5B3A] text-white text-xs font-medium hover:bg-[#17482E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign In / Register
          </button>
        </div>
      )}

      {successId && (
        <div className="p-6 rounded-2xl bg-[#EDF3EE] border border-[#B5D6BC] space-y-3 animate-fade-up">
          <div className="flex items-center gap-2.5 text-[#1E5B3A]">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <h2 className="font-display text-lg font-semibold">
              Donation Published Successfully
            </h2>
          </div>
          <p className="text-sm text-[#1C2520]">
            Your listing is now live on FoodShare and a confirmation notification has been added to
            your dashboard.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('listings')}
              className="px-4 py-2 rounded-lg bg-[#1E5B3A] text-white text-xs font-medium hover:bg-[#17482E] cursor-pointer"
            >
              View Live Listings
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-4 py-2 rounded-lg bg-white border border-[#B5D6BC] text-[#1E5B3A] text-xs font-medium hover:bg-[#F7FBF8] cursor-pointer"
            >
              Open Donor Dashboard
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E5DEC9] rounded-2xl p-6 sm:p-8 space-y-8"
      >
        {/* Section 1: Donor Details */}
        <div className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#1C2520]">
            01. Donor Contact Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Donor Name *
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.NAME_MAX}
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="Green Hearth Kitchen"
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
                placeholder="kitchen@example.com"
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
                placeholder="+1 (555) 234-8910"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Food Details */}
        <div className="space-y-4 pt-6 border-t border-[#F0EAE0]">
          <h2 className="font-display text-xl font-semibold text-[#1C2520]">
            02. Food &amp; Freshness Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Food Name *
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.FOOD_NAME_MAX}
                value={foodName}
                onChange={(e) => setFoodName(e.target.value)}
                placeholder="Saffron Rice & Spiced Vegetable Trays"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Food Category *
              </label>
              <div className="grid grid-cols-3 gap-2 p-1 bg-[#F3EFE6] rounded-lg">
                {(['Veg', 'Non-Veg', 'Vegan'] as FoodCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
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
                Food Quantity *
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.QUANTITY_MAX}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g., 10 sealed meal boxes or 6 kg"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Number of People Served *
              </label>
              <input
                type="number"
                required
                min={1}
                max={LIMITS.MAX_SERVINGS}
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm font-mono-nums focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Food Preparation Date &amp; Time *
              </label>
              <input
                type="datetime-local"
                required
                value={preparedAt}
                onChange={(e) => setPreparedAt(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Expiry Date &amp; Time *
              </label>
              <input
                type="datetime-local"
                required
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Food Description &amp; Allergen Notes
            </label>
            <textarea
              rows={3}
              maxLength={LIMITS.DESCRIPTION_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include ingredients, packaging style, storage temperature, and any allergens (nuts, dairy, gluten)."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
            />
          </div>
        </div>

        {/* Section 3: Pickup Logistics */}
        <div className="space-y-4 pt-6 border-t border-[#F0EAE0]">
          <h2 className="font-display text-xl font-semibold text-[#1C2520]">
            03. Pickup Address &amp; Schedule
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Neighborhood / City Area *
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.CITY_MAX}
                value={locationCity}
                onChange={(e) => setLocationCity(e.target.value)}
                placeholder="Midtown District"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Available Pickup Time *
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.PICKUP_WINDOW_MAX}
                value={pickupWindow}
                onChange={(e) => setPickupWindow(e.target.value)}
                placeholder="Today 5:30 PM – 8:30 PM"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
              Exact Pickup Street Address *
            </label>
            <input
              type="text"
              required
              maxLength={LIMITS.ADDRESS_MAX}
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              placeholder="412 Oakwood Avenue, Loading Dock B"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
            />
          </div>
        </div>

        {/* Section 4: Image Upload */}
        <div className="space-y-4 pt-6 border-t border-[#F0EAE0]">
          <h2 className="font-display text-xl font-semibold text-[#1C2520]">
            04. Upload Food Image
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            <div className="sm:col-span-5 aspect-4/3 rounded-xl overflow-hidden border border-[#E5DEC9] bg-[#F3EFE6]">
              <img
                src={imageUrl}
                alt="Food preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="sm:col-span-7 space-y-3">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F3EFE6] hover:bg-[#E7E0D0] text-sm font-medium text-[#1C2520] transition-colors cursor-pointer">
                {uploadingImage ? (
                  <Upload className="w-4 h-4 animate-spin" />
                ) : (
                  <ImagePlus className="w-4 h-4 text-[#1E5B3A]" />
                )}
                <span>{uploadingImage ? 'Uploading photo...' : 'Upload Food Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  disabled={uploadingImage}
                  className="hidden"
                />
              </label>

              {uploadNotice && <p className="text-xs text-[#1E5B3A]">{uploadNotice}</p>}

              <div>
                <p className="text-xs text-[#6B756E] mb-2">
                  Or choose a verified category photo:
                </p>
                <div className="flex flex-wrap gap-2">
                  {Object.values(CURATED_FOOD_IMAGES)
                    .flat()
                    .map((item) => (
                      <button
                        key={item.url}
                        type="button"
                        onClick={() => setImageUrl(item.url)}
                        className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                          imageUrl === item.url
                            ? 'border-[#1E5B3A] bg-[#EDF3EE] text-[#1E5B3A] font-medium'
                            : 'border-[#D5CCB4] text-[#4A554E] hover:bg-[#F3EFE6]'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 5: Food Safety Confirmation */}
        <div className="pt-6 border-t border-[#F0EAE0] space-y-4">
          <label className="flex items-start gap-3 p-4 rounded-xl bg-[#EDF3EE] border border-[#C8DEC9] cursor-pointer">
            <input
              type="checkbox"
              checked={safetyConfirmed}
              onChange={(e) => setSafetyConfirmed(e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#1E5B3A] shrink-0"
            />
            <span className="text-sm text-[#1C2520] leading-relaxed">
              <strong className="inline-flex items-center gap-1.5 text-[#1E5B3A]">
                <ShieldCheck className="w-4 h-4" />
                Food Safety Confirmation:
              </strong>{' '}
              I confirm this food was prepared hygienically, kept in clean food-grade containers at
              safe temperature, has not been previously served, and is safe for human consumption
              until the stated expiry time.
            </span>
          </label>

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
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingImage}
              className="px-6 py-2.5 rounded-lg bg-[#E06D2B] text-white text-sm font-medium hover:bg-[#C85A1B] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Publishing Donation...' : 'Publish Food Donation'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
