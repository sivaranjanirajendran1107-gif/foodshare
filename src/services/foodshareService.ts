import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from '../lib/firebase';
import {
  AccountStatus,
  ContactMessage,
  CURATED_FOOD_IMAGES,
  DonationContact,
  DonationStatus,
  FoodCategory,
  FoodDonation,
  FoodRequest,
  generateSafeId,
  LIMITS,
  RequestFoodCategory,
  RequestStatus,
  UserNotification,
  UserProfile,
  UserRole,
} from '../types/foodshare';

function clamp(val: string | undefined, max: number): string {
  return (val || '').trim().slice(0, max);
}

export async function uploadFoodImage(file: File, uid: string): Promise<string> {
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const storageRef = ref(storage, `food-images/${uid}/${Date.now()}_${cleanName}`);
  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type || 'image/jpeg',
  });
  return getDownloadURL(snapshot.ref);
}

function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts) {
    return Number((ts as { seconds: number }).seconds) * 1000;
  }
  return 0;
}

export function subscribePublicDonations(
  onData: (donations: FoodDonation[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, 'donations'),
    where('safetyConfirmed', '==', true),
    limit(60)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => d.data() as FoodDonation)
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'donations');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeUserRequests(
  uid: string,
  roleFilter: 'receiver' | 'donor' | 'admin',
  onData: (requests: FoodRequest[]) => void,
  onError?: (err: Error) => void
) {
  const baseCol = collection(db, 'requests');
  const q =
    roleFilter === 'admin'
      ? query(baseCol, orderBy('createdAt', 'desc'), limit(100))
      : roleFilter === 'donor'
      ? query(baseCol, where('donorId', '==', uid), limit(60))
      : query(baseCol, where('receiverId', '==', uid), limit(60));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => d.data() as FoodRequest)
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'requests');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeNotifications(
  uid: string,
  onData: (notifications: UserNotification[]) => void
) {
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', uid),
    limit(30)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => d.data() as UserNotification)
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    }
  );
}

export interface CreateDonationInput {
  donorId: string;
  donorName: string;
  email: string;
  phone: string;
  foodName: string;
  category: FoodCategory;
  quantity: string;
  servings: number;
  preparedAt: string;
  expiresAt: string;
  locationCity: string;
  pickupAddress: string;
  pickupWindow: string;
  description: string;
  imageUrl: string;
  safetyConfirmed: boolean;
}

export async function createDonation(input: CreateDonationInput): Promise<string> {
  const donationId = generateSafeId('don');
  const notifId = generateSafeId('ntf');
  const batch = writeBatch(db);

  const donationRef = doc(db, 'donations', donationId);
  const contactRef = doc(db, 'donations', donationId, 'private', 'contact');
  const notifRef = doc(db, 'notifications', notifId);

  const fallbackImg = CURATED_FOOD_IMAGES[input.category][0].url;
  const resolvedImage = clamp(input.imageUrl || fallbackImg, LIMITS.IMAGE_URL_MAX);

  batch.set(donationRef, {
    id: donationId,
    donorId: input.donorId,
    donorName: clamp(input.donorName, LIMITS.NAME_MAX),
    foodName: clamp(input.foodName, LIMITS.FOOD_NAME_MAX),
    category: input.category,
    quantity: clamp(input.quantity, LIMITS.QUANTITY_MAX),
    servings: Math.max(1, Math.min(LIMITS.MAX_SERVINGS, Math.round(Number(input.servings) || 1))),
    preparedAt: clamp(input.preparedAt, LIMITS.DATETIME_MAX),
    expiresAt: clamp(input.expiresAt, LIMITS.DATETIME_MAX),
    locationCity: clamp(input.locationCity, LIMITS.CITY_MAX),
    pickupWindow: clamp(input.pickupWindow, LIMITS.PICKUP_WINDOW_MAX),
    description: clamp(input.description, LIMITS.DESCRIPTION_MAX),
    imageUrl: resolvedImage,
    safetyConfirmed: true,
    status: 'Available' as DonationStatus,
    reservedBy: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(contactRef, {
    donorId: input.donorId,
    email: clamp(input.email, LIMITS.EMAIL_MAX),
    phone: clamp(input.phone, LIMITS.PHONE_MAX),
    pickupAddress: clamp(input.pickupAddress, LIMITS.ADDRESS_MAX),
    updatedAt: serverTimestamp(),
  });

  batch.set(notifRef, {
    id: notifId,
    userId: input.donorId,
    title: 'Donation Published',
    message: `Your donation "${clamp(input.foodName, 60)}" is now live for local pickup.`,
    type: 'donation_confirmed',
    read: false,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return donationId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `donations/${donationId}`);
  }
}

export interface CreateRequestInput {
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
}

export async function createFoodRequest(input: CreateRequestInput): Promise<string> {
  const requestId = generateSafeId('req');
  const notifId = generateSafeId('ntf');
  const batch = writeBatch(db);

  const reqRef = doc(db, 'requests', requestId);
  const notifRef = doc(db, 'notifications', notifId);

  batch.set(reqRef, {
    id: requestId,
    receiverId: input.receiverId,
    donationId: clamp(input.donationId, LIMITS.ID_MAX),
    donationTitle: clamp(input.donationTitle, LIMITS.FOOD_NAME_MAX),
    donorId: clamp(input.donorId, LIMITS.ID_MAX),
    receiverName: clamp(input.receiverName, LIMITS.NAME_MAX),
    phone: clamp(input.phone, LIMITS.PHONE_MAX),
    email: clamp(input.email, LIMITS.EMAIL_MAX),
    foodRequired: clamp(input.foodRequired, LIMITS.FOOD_NAME_MAX),
    category: input.category,
    quantityRequired: clamp(input.quantityRequired, LIMITS.QUANTITY_MAX),
    peopleCount: Math.max(1, Math.min(LIMITS.MAX_SERVINGS, Math.round(Number(input.peopleCount) || 1))),
    deliveryAddress: clamp(input.deliveryAddress, LIMITS.ADDRESS_MAX),
    requiredDate: clamp(input.requiredDate, LIMITS.DATETIME_MAX),
    notes: clamp(input.notes, LIMITS.NOTES_MAX),
    status: 'Pending' as RequestStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(notifRef, {
    id: notifId,
    userId: input.receiverId,
    title: 'Food Request Submitted',
    message: `Your request for "${clamp(input.foodRequired, 60)}" has been logged and is awaiting confirmation.`,
    type: 'request_update',
    read: false,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return requestId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `requests/${requestId}`);
  }
}

export async function updateDonationStatus(
  donationId: string,
  status: DonationStatus,
  reservedBy?: string
) {
  const payload: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (reservedBy !== undefined) {
    payload.reservedBy = clamp(reservedBy, LIMITS.ID_MAX);
  }
  try {
    await updateDoc(doc(db, 'donations', donationId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `donations/${donationId}`);
  }
}

export async function deleteDonation(donationId: string) {
  try {
    await deleteDoc(doc(db, 'donations', donationId, 'private', 'contact')).catch(() => undefined);
    await deleteDoc(doc(db, 'donations', donationId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `donations/${donationId}`);
  }
}

export async function getDonationContact(donationId: string): Promise<DonationContact | null> {
  try {
    const snap = await getDoc(doc(db, 'donations', donationId, 'private', 'contact'));
    return snap.exists() ? (snap.data() as DonationContact) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `donations/${donationId}/private/contact`);
  }
}

export async function updateRequestStatus(
  reqItem: FoodRequest,
  newStatus: RequestStatus
) {
  try {
    await updateDoc(doc(db, 'requests', reqItem.id), {
      status: newStatus,
      updatedAt: serverTimestamp(),
    });

    if (reqItem.donationId) {
      if (newStatus === 'Approved') {
        await updateDoc(doc(db, 'donations', reqItem.donationId), {
          status: 'Reserved',
          reservedBy: reqItem.receiverId,
          updatedAt: serverTimestamp(),
        });
      } else if (newStatus === 'Fulfilled') {
        await updateDoc(doc(db, 'donations', reqItem.donationId), {
          status: 'Completed',
          updatedAt: serverTimestamp(),
        });
      } else if (newStatus === 'Rejected') {
        await updateDoc(doc(db, 'donations', reqItem.donationId), {
          status: 'Available',
          reservedBy: '',
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `requests/${reqItem.id}`);
  }
}

export async function markNotificationRead(notificationId: string) {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function createContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const id = generateSafeId('msg');
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      id,
      name: clamp(input.name, LIMITS.NAME_MAX),
      email: clamp(input.email, LIMITS.EMAIL_MAX),
      subject: clamp(input.subject, LIMITS.SUBJECT_MAX),
      message: clamp(input.message, LIMITS.MESSAGE_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `contactMessages/${id}`);
  }
}

export async function fetchAllUsersForAdmin(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function updateUserByAdmin(
  uid: string,
  updates: { role?: UserRole; status?: AccountStatus }
) {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function fetchContactMessagesForAdmin(): Promise<ContactMessage[]> {
  try {
    const q = query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ContactMessage);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'contactMessages');
  }
}

export async function deleteContactMessage(id: string) {
  try {
    await deleteDoc(doc(db, 'contactMessages', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `contactMessages/${id}`);
  }
}

export async function seedSampleDonations(
  adminUid: string,
  donorName: string,
  email: string
): Promise<number> {
  const now = new Date();
  const prep1 = new Date(now.getTime() - 2 * 3600 * 1000).toISOString().slice(0, 16);
  const exp1 = new Date(now.getTime() + 18 * 3600 * 1000).toISOString().slice(0, 16);
  const exp2 = new Date(now.getTime() + 4 * 3600 * 1000).toISOString().slice(0, 16);
  const exp3 = new Date(now.getTime() + 26 * 3600 * 1000).toISOString().slice(0, 16);
  const exp4 = new Date(now.getTime() + 10 * 3600 * 1000).toISOString().slice(0, 16);

  const samples: Array<CreateDonationInput> = [
    {
      donorId: adminUid,
      donorName: donorName || 'Green Hearth Kitchen',
      email,
      phone: '+1 (555) 234-8910',
      foodName: 'Saffron Basmati & Spiced Vegetable Thali Trays',
      category: 'Veg',
      quantity: '12 sealed catering trays',
      servings: 36,
      preparedAt: prep1,
      expiresAt: exp1,
      locationCity: 'Midtown District',
      pickupAddress: '412 Oakwood Avenue, Midtown Kitchen Loading Bay',
      pickupWindow: 'Today 5:30 PM – 8:30 PM',
      description:
        'Freshly cooked paneer vegetable curry, fragrant saffron basmati rice, whole-wheat rotis, and cucumber herb salad packed in food-grade insulated containers.',
      imageUrl: '/src/assets/images/food_veg_thali_1797576784528.jpg',
      safetyConfirmed: true,
    },
    {
      donorId: adminUid,
      donorName: 'Harvest Table Bistro',
      email,
      phone: '+1 (555) 390-4421',
      foodName: 'Roasted Sweet Potato & Quinoa Nourish Bowls',
      category: 'Vegan',
      quantity: '18 individual bowls',
      servings: 18,
      preparedAt: prep1,
      expiresAt: exp2,
      locationCity: 'Riverside Commons',
      pickupAddress: '88 Riverside Plaza, Rear Courtyard',
      pickupWindow: 'Today 4:00 PM – 7:00 PM',
      description:
        'Plant-based bowls with roasted sweet potatoes, spiced chickpeas, baby spinach, sliced avocado, and tahini dressing stored under refrigeration.',
      imageUrl: '/src/assets/images/food_vegan_bowls_1797576786232.jpg',
      safetyConfirmed: true,
    },
    {
      donorId: adminUid,
      donorName: 'Morning Crust Bakery',
      email,
      phone: '+1 (555) 612-7740',
      foodName: 'Artisan Sourdough Loaves, Croissants & Muffins',
      category: 'Veg',
      quantity: '4 large kraft bakery boxes',
      servings: 28,
      preparedAt: prep1,
      expiresAt: exp3,
      locationCity: 'Old Town Square',
      pickupAddress: '19 Market Lane, Suite B',
      pickupWindow: 'Today 6:00 PM – 9:00 PM',
      description:
        'Same-day baked seeded sourdough boules, butter croissants, and blueberry muffins neatly boxed and sealed at closing.',
      imageUrl: '/src/assets/images/food_bakery_pastries_1797576785225.jpg',
      safetyConfirmed: true,
    },
    {
      donorId: adminUid,
      donorName: 'Community Event Catering',
      email,
      phone: '+1 (555) 842-1193',
      foodName: 'Herb-Roasted Chicken, Garlic Rice & Green Beans',
      category: 'Non-Veg',
      quantity: '6 full-size foil catering pans',
      servings: 45,
      preparedAt: prep1,
      expiresAt: exp4,
      locationCity: 'Northgate Civic Center',
      pickupAddress: '205 Civic Drive, East Entrance',
      pickupWindow: 'Today 5:00 PM – 8:00 PM',
      description:
        'Unserved conference banquet trays kept at safe holding temperature: rosemary roasted chicken breast, herbed pilaf, and toasted almond green beans.',
      imageUrl: '/src/assets/images/food_grilled_chicken_1797576786305.jpg',
      safetyConfirmed: true,
    },
  ];

  for (const sample of samples) {
    await createDonation(sample);
  }
  return samples.length;
}
