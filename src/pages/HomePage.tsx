import { ArrowRight, CheckCircle2, HeartHandshake, ShieldCheck, Utensils } from 'lucide-react';
import { DonationCard } from '../components/DonationCard';
import { AppPage, FoodDonation, getExpiryStatus } from '../types/foodshare';

interface HomePageProps {
  donations: FoodDonation[];
  loadingDonations: boolean;
  onNavigate: (page: AppPage) => void;
  onRequestFood: (donation: FoodDonation) => void;
}

export function HomePage({
  donations,
  loadingDonations,
  onNavigate,
  onRequestFood,
}: HomePageProps) {
  const availableDonations = donations.filter(
    (d) => d.status === 'Available' && !getExpiryStatus(d.expiresAt).isExpired
  );
  const completedCount = donations.filter((d) => d.status === 'Completed').length;
  const totalMeals = donations.reduce((acc, d) => acc + (Number(d.servings) || 0), 0);
  const estimatedKgSaved = Math.round(totalMeals * 0.45);
  const uniqueLocations = new Set(donations.map((d) => d.locationCity).filter(Boolean)).size;

  const featured = availableDonations.slice(0, 3);

  const testimonials = [
    {
      name: 'Priya Nair',
      role: 'Operations Coordinator',
      org: 'Sunrise Community Kitchen',
      quote:
        'Before FoodShare, coordinating evening surplus pickups took hours of phone calls. Now we reserve verified vegetarian trays in under two minutes and serve 90+ warm dinners every week.',
    },
    {
      name: 'Marcus Delgado',
      role: 'Head Chef & Co-Owner',
      org: 'Harvest Table Bistro',
      quote:
        'Posting our leftover event portions takes sixty seconds with clear preparation and expiry tracking. Zero usable meals end up in compost bins at closing time.',
    },
    {
      name: 'Hannah Lindqvist',
      role: 'Volunteer Lead',
      org: 'Riverside Family Shelter',
      quote:
        'Real-time expiry alerts and instant approval notifications mean our drivers never make wasted trips and families receive fresh, safely stored food.',
    },
  ];

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-[#F5EFE2] to-[#FDFBF7] border-b border-[#E5DEC9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-sm font-medium text-[#1E5B3A]">
                Community Food Rescue &amp; Sharing Network
              </p>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold text-[#1C2520] leading-[1.1] tracking-tight [text-wrap:balance]">
                Good Food Deserves a Second Chance.
              </h1>

              <p className="text-base sm:text-lg text-[#4A554E] leading-relaxed max-w-xl">
                Every day, fresh meals from kitchens, bakeries, and events go uneaten while
                neighbors go hungry. FoodShare connects surplus food donors with local shelters
                and families through verified safety checks and real-time pickup coordination.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('donate')}
                  className="px-6 py-3 rounded-lg bg-[#E06D2B] text-white text-sm font-medium hover:bg-[#C85A1B] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  Donate Food
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('request')}
                  className="px-6 py-3 rounded-lg bg-[#1E5B3A] text-white text-sm font-medium hover:bg-[#17482E] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Request Food
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('listings')}
                  className="px-4 py-3 text-sm font-medium text-[#1E5B3A] hover:text-[#17482E] underline underline-offset-4 whitespace-nowrap cursor-pointer"
                >
                  Browse Available Meals
                </button>
              </div>
            </div>

            {/* Right Hero Media */}
            <div className="lg:col-span-6 relative">
              <div className="relative h-full min-h-[300px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-[#E5DEC9] bg-[#EDF3EE]">
                <img
                  src="/src/assets/images/hero_food_sharing_1797576784102.jpg"
                  alt="Community dining table prepared with fresh shared meals, sourdough bread, and roasted harvest bowls"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1C2520]/70 via-[#1C2520]/15 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
                  <div className="bg-[#FDFBF7]/95 backdrop-blur-xs border border-[#E5DEC9] rounded-xl px-4 py-3 max-w-xs animate-float-gentle">
                    <p className="text-xs font-medium text-[#1E5B3A]">Verified Safety Protocol</p>
                    <p className="text-sm font-semibold text-[#1C2520] mt-0.5">
                      Prep time, expiry alerts &amp; hygiene check on every listing
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column Impact Metrics Strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 pt-8 border-t border-[#E5DEC9]">
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-5">
              <p className="text-xs font-medium text-[#4A554E]">Total Donations</p>
              <p className="font-mono-nums text-2xl sm:text-3xl font-semibold text-[#1C2520] mt-1">
                {donations.length}
              </p>
              <p className="text-xs text-[#1E5B3A] mt-1">
                {availableDonations.length} active right now
              </p>
            </div>

            <div className="bg-white border border-[#E5DEC9] rounded-xl p-5">
              <p className="text-xs font-medium text-[#4A554E]">Meals Shared</p>
              <p className="font-mono-nums text-2xl sm:text-3xl font-semibold text-[#1C2520] mt-1">
                {totalMeals.toLocaleString()}
              </p>
              <p className="text-xs text-[#4A554E] mt-1">Portions pledged by donors</p>
            </div>

            <div className="bg-white border border-[#E5DEC9] rounded-xl p-5">
              <p className="text-xs font-medium text-[#4A554E]">Food Saved</p>
              <p className="font-mono-nums text-2xl sm:text-3xl font-semibold text-[#1E5B3A] mt-1">
                {estimatedKgSaved.toLocaleString()} kg
              </p>
              <p className="text-xs text-[#4A554E] mt-1">Diverted from landfill</p>
            </div>

            <div className="bg-white border border-[#E5DEC9] rounded-xl p-5">
              <p className="text-xs font-medium text-[#4A554E]">Neighborhoods &amp; Completed</p>
              <p className="font-mono-nums text-2xl sm:text-3xl font-semibold text-[#E06D2B] mt-1">
                {uniqueLocations} · {completedCount}
              </p>
              <p className="text-xs text-[#4A554E] mt-1">Areas served · Pickups done</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Available Food Donations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#1C2520]">
              Featured Available Food Donations
            </h2>
            <p className="text-sm text-[#4A554E] mt-1">
              Live surplus meals ready for immediate reservation and local pickup.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('listings')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E5B3A] hover:text-[#17482E] cursor-pointer whitespace-nowrap"
          >
            View all listings
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loadingDonations ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-96 rounded-2xl bg-[#F3EFE6] border border-[#E5DEC9] animate-pulse"
              />
            ))}
          </div>
        ) : featured.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featured.map((donation) => (
              <DonationCard
                key={donation.id}
                donation={donation}
                onRequestFood={onRequestFood}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#E5DEC9] rounded-2xl p-10 text-center space-y-4">
            <Utensils className="w-8 h-8 text-[#1E5B3A] mx-auto" />
            <h3 className="font-display text-xl font-semibold text-[#1C2520]">
              No active food donations posted yet
            </h3>
            <p className="text-sm text-[#4A554E] max-w-md mx-auto">
              Be the first kitchen, caterer, or neighbor to share surplus food today, or sign in as
              an administrator to load sample community listings.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('donate')}
                className="px-5 py-2.5 rounded-lg bg-[#E06D2B] text-white text-sm font-medium hover:bg-[#C85A1B] transition-colors cursor-pointer"
              >
                Post First Donation
              </button>
              <button
                type="button"
                onClick={() => onNavigate('request')}
                className="px-5 py-2.5 rounded-lg border border-[#D5CCB4] text-sm font-medium text-[#1C2520] hover:bg-[#F3EFE6] transition-colors cursor-pointer"
              >
                Submit a Food Request
              </button>
            </div>
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#EDF3EE] border border-[#D2E2D5] rounded-2xl p-8 sm:p-12 space-y-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-semibold text-[#1C2520]">
              How FoodShare Works
            </h2>
            <p className="text-sm sm:text-base text-[#4A554E] mt-2">
              Three transparent steps from surplus kitchen preparation to verified community
              distribution.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-[#FDFBF7] border border-[#D2E2D5] rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1E5B3A]">
                <span>01. List Surplus Meals</span>
                <Utensils className="w-4 h-4" />
              </div>
              <h3 className="font-display text-xl font-semibold text-[#1C2520]">
                Share Details &amp; Safety Check
              </h3>
              <p className="text-sm text-[#4A554E] leading-relaxed">
                Donors enter meal category (Veg, Non-Veg, Vegan), quantity, servings, preparation
                and expiry timestamps, pickup window, and confirm hygiene handling.
              </p>
            </div>

            <div className="bg-[#FDFBF7] border border-[#D2E2D5] rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1E5B3A]">
                <span>02. Match &amp; Approve</span>
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h3 className="font-display text-xl font-semibold text-[#1C2520]">
                Real-Time Verification
              </h3>
              <p className="text-sm text-[#4A554E] leading-relaxed">
                Receivers browse live listings by neighborhood and dietary type or submit custom
                requests. Donors and admins review and approve pickups instantly.
              </p>
            </div>

            <div className="bg-[#FDFBF7] border border-[#D2E2D5] rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1E5B3A]">
                <span>03. Pickup &amp; Track Impact</span>
                <HeartHandshake className="w-4 h-4" />
              </div>
              <h3 className="font-display text-xl font-semibold text-[#1C2520]">
                Complete &amp; Celebrate
              </h3>
              <p className="text-sm text-[#4A554E] leading-relaxed">
                Approved receivers unlock exact pickup coordinates, collect the meals before expiry,
                and every completed handoff updates community meals-saved totals.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold text-[#1C2520]">
            Trusted by Local Kitchens &amp; Shelters
          </h2>
          <p className="text-sm text-[#4A554E] mt-1">
            Real stories from donors and community food coordinators using FoodShare.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((item) => (
            <blockquote
              key={item.name}
              className="bg-white border border-[#E5DEC9] rounded-2xl p-6 flex flex-col justify-between gap-6"
            >
              <p className="text-sm text-[#1C2520] leading-relaxed">“{item.quote}”</p>
              <footer className="pt-4 border-t border-[#F0EAE0] flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#1C2520]">{item.name}</p>
                  <p className="text-xs text-[#4A554E]">
                    {item.role} · {item.org}
                  </p>
                </div>
                <CheckCircle2 className="w-4 h-4 text-[#1E5B3A] shrink-0" />
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    </div>
  );
}
