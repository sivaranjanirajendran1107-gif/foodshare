import { useMemo, useState } from 'react';
import { MapPin, Search, Utensils } from 'lucide-react';
import { DonationCard } from '../components/DonationCard';
import {
  DonationStatus,
  FoodCategory,
  FoodDonation,
  getExpiryStatus,
} from '../types/foodshare';

interface FoodListingsPageProps {
  donations: FoodDonation[];
  loading: boolean;
  onRequestFood: (donation: FoodDonation) => void;
  onNavigateDonate: () => void;
}

export function FoodListingsPage({
  donations,
  loading,
  onRequestFood,
  onNavigateDonate,
}: FoodListingsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | FoodCategory>('All');
  const [selectedStatus, setSelectedStatus] = useState<'All' | DonationStatus>('All');
  const [locationFilter, setLocationFilter] = useState('All');

  const locations = useMemo(() => {
    const set = new Set(donations.map((d) => d.locationCity).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [donations]);

  const filteredDonations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return donations.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (selectedStatus !== 'All' && item.status !== selectedStatus) return false;
      if (locationFilter !== 'All' && item.locationCity !== locationFilter) return false;
      if (!q) return true;
      return (
        item.foodName.toLowerCase().includes(q) ||
        item.donorName.toLowerCase().includes(q) ||
        item.locationCity.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });
  }, [donations, searchQuery, selectedCategory, selectedStatus, locationFilter]);

  const expiringSoonCount = donations.filter(
    (d) => d.status === 'Available' && getExpiryStatus(d.expiresAt).isExpiringSoon
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E5DEC9]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C2520]">
            Available Food Listings
          </h1>
          <p className="text-sm text-[#4A554E] mt-1.5">
            Browse real-time surplus donations by dietary category, location, and pickup window.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[#4A554E]">
          <span className="font-mono-nums">{filteredDonations.length} listings shown</span>
          {expiringSoonCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#C25E1B] font-medium font-mono-nums">
                {expiringSoonCount} expiring soon
              </span>
            </>
          )}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-[#E5DEC9] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          {/* Search */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#6B756E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search food name, donor, or dish..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
            />
          </div>

          {/* Location Select */}
          <div className="md:col-span-4 relative">
            <MapPin className="w-4 h-4 text-[#6B756E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              aria-label="Filter by location"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
            >
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === 'All' ? 'All Locations' : loc}
                </option>
              ))}
            </select>
          </div>

          {/* Status Select */}
          <div className="md:col-span-3">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as 'All' | DonationStatus)}
              aria-label="Filter by availability status"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
            >
              <option value="All">All Statuses</option>
              <option value="Available">Available</option>
              <option value="Reserved">Reserved</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        {/* Category Segmented Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F3EFE6] rounded-lg">
            {(['All', 'Veg', 'Non-Veg', 'Vegan'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white text-[#1E5B3A] shadow-xs'
                    : 'text-[#4A554E] hover:text-[#1C2520]'
                }`}
              >
                {cat === 'All' ? 'All Categories' : cat}
              </button>
            ))}
          </div>

          {(searchQuery ||
            selectedCategory !== 'All' ||
            selectedStatus !== 'All' ||
            locationFilter !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setSelectedStatus('All');
                setLocationFilter('All');
              }}
              className="text-xs font-medium text-[#E06D2B] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-96 rounded-2xl bg-[#F3EFE6] border border-[#E5DEC9] animate-pulse"
            />
          ))}
        </div>
      ) : filteredDonations.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDonations.map((donation) => (
            <DonationCard
              key={donation.id}
              donation={donation}
              onRequestFood={onRequestFood}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-[#E5DEC9] rounded-2xl p-12 text-center space-y-3">
          <Utensils className="w-8 h-8 text-[#1E5B3A] mx-auto" />
          <h2 className="font-display text-xl font-semibold text-[#1C2520]">
            No matching food donations found
          </h2>
          <p className="text-sm text-[#4A554E] max-w-md mx-auto">
            Try clearing your search filters or share a new surplus food donation with the community.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onNavigateDonate}
              className="px-5 py-2.5 rounded-lg bg-[#E06D2B] text-white text-sm font-medium hover:bg-[#C85A1B] transition-colors cursor-pointer"
            >
              Donate Food
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
