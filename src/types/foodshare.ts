export type UserRole = 'donor' | 'receiver' | 'admin';
export type AccountStatus = 'active' | 'suspended';
export type FoodCategory = 'Veg' | 'Non-Veg' | 'Vegan';
export type RequestFoodCategory = FoodCategory | 'Any';
export type DonationStatus = 'Available' | 'Reserved' | 'Completed';
export type RequestStatus = 'Pending' | 'Approved' | 'Rejected' | 'Fulfilled';
export type NotificationType = 'donation_confirmed' | 'request_update' | 'expiry_alert';

// Validation constraints synchronized verbatim with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  NAME_MAX: 100,
  EMAIL_MAX: 120,
  PHONE_MAX: 30,
  ADDRESS_MAX: 250,
  CITY_MAX: 80,
  ORG_MAX: 120,
  FOOD_NAME_MAX: 120,
  QUANTITY_MAX: 80,
  PICKUP_WINDOW_MAX: 80,
  DATETIME_MAX: 40,
  DESCRIPTION_MAX: 600,
  NOTES_MAX: 500,
  IMAGE_URL_MAX: 500,
  SUBJECT_MAX: 150,
  MESSAGE_MAX: 1000,
  MAX_SERVINGS: 10000,
} as const;

export const ADMIN_EMAIL = 'sivaranjanirajendran1107@gmail.com';

export const CURATED_FOOD_IMAGES: Record<FoodCategory, { label: string; url: string }[]> = {
  Veg: [
    {
      label: 'Vegetarian Meal Thali',
      url: '/src/assets/images/food_veg_thali_1797576784528.jpg',
    },
    {
      label: 'Artisan Bakery Assortment',
      url: '/src/assets/images/food_bakery_pastries_1797576785225.jpg',
    },
  ],
  Vegan: [
    {
      label: 'Plant-Based Harvest Bowls',
      url: '/src/assets/images/food_vegan_bowls_1797576786232.jpg',
    },
  ],
  'Non-Veg': [
    {
      label: 'Herb-Roasted Chicken & Rice',
      url: '/src/assets/images/food_grilled_chicken_1797576786305.jpg',
    },
  ],
};

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  organization?: string;
  city?: string;
  status: AccountStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  address?: string;
  updatedAt: unknown;
}

export interface FoodDonation {
  id: string;
  donorId: string;
  donorName: string;
  foodName: string;
  category: FoodCategory;
  quantity: string;
  servings: number;
  preparedAt: string;
  expiresAt: string;
  locationCity: string;
  pickupWindow: string;
  description?: string;
  imageUrl?: string;
  safetyConfirmed: boolean;
  status: DonationStatus;
  reservedBy?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface DonationContact {
  donorId: string;
  email: string;
  phone: string;
  pickupAddress: string;
  updatedAt: unknown;
}

export interface FoodRequest {
  id: string;
  receiverId: string;
  donationId?: string;
  donationTitle?: string;
  donorId?: string;
  receiverName: string;
  phone: string;
  email: string;
  foodRequired: string;
  category: RequestFoodCategory;
  quantityRequired: string;
  peopleCount: number;
  deliveryAddress: string;
  requiredDate: string;
  notes?: string;
  status: RequestStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface UserNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  createdAt: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: unknown;
}

export type AppPage =
  | 'home'
  | 'listings'
  | 'donate'
  | 'request'
  | 'dashboard'
  | 'about'
  | 'contact';

export function generateSafeId(prefix = 'fs'): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${randomPart}`;
}

export function getExpiryStatus(expiresAt: string): {
  isExpired: boolean;
  isExpiringSoon: boolean;
  label: string;
} {
  const expiryTime = new Date(expiresAt).getTime();
  if (Number.isNaN(expiryTime)) {
    return { isExpired: false, isExpiringSoon: false, label: expiresAt };
  }
  const now = Date.now();
  const diffMs = expiryTime - now;
  const diffHours = diffMs / (1000 * 60 * 60);

  if (diffMs <= 0) {
    return { isExpired: true, isExpiringSoon: false, label: 'Expired' };
  }
  if (diffHours <= 6) {
    const mins = Math.max(1, Math.round(diffMs / (1000 * 60)));
    const text = mins < 60 ? `${mins}m left` : `${Math.round(diffHours)}h left`;
    return { isExpired: false, isExpiringSoon: true, label: `Expiring soon · ${text}` };
  }
  if (diffHours < 48) {
    return { isExpired: false, isExpiringSoon: false, label: `${Math.round(diffHours)}h remaining` };
  }
  const days = Math.round(diffHours / 24);
  return { isExpired: false, isExpiringSoon: false, label: `${days}d remaining` };
}
