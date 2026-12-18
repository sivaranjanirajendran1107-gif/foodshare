import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, MapPin, Utensils } from 'lucide-react';
import { FoodDonation, getExpiryStatus } from '../types/foodshare';

interface DonationCardProps {
  donation: FoodDonation;
  onRequestFood: (donation: FoodDonation) => void;
}

export function DonationCard({ donation, onRequestFood }: DonationCardProps) {
  const [imgError, setImgError] = useState(false);
  const expiry = getExpiryStatus(donation.expiresAt);

  const statusColor =
    donation.status === 'Available'
      ? 'text-[#1E5B3A]'
      : donation.status === 'Reserved'
      ? 'text-[#C25E1B]'
      : 'text-[#6B756E]';

  return (
    <article className="bg-white border border-[#E5DEC9] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5">
      {/* Media frame */}
      <div className="relative aspect-4/3 bg-[#F3EFE6] overflow-hidden">
        {donation.imageUrl && !imgError ? (
          <img
            src={donation.imageUrl}
            alt={donation.foodName}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#EDF3EE] to-[#F7F3EA]">
            <Utensils className="w-8 h-8 text-[#1E5B3A] mb-2" />
            <span className="text-sm font-medium text-[#1C2520]">{donation.foodName}</span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          {/* Clean unboxed metadata */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4A554E]">
            <span className="font-medium text-[#1E5B3A]">{donation.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums">Serves {donation.servings}</span>
            <span aria-hidden="true">·</span>
            <span className={`inline-flex items-center gap-1 font-medium ${statusColor}`}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              {donation.status}
            </span>
          </div>

          <h3 className="font-display text-lg font-semibold text-[#1C2520] leading-snug">
            {donation.foodName}
          </h3>

          <p className="text-sm text-[#4A554E] line-clamp-2">
            {donation.description || `${donation.quantity} prepared by ${donation.donorName}.`}
          </p>

          <div className="pt-1 space-y-1.5 text-xs text-[#4A554E]">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#1E5B3A] shrink-0" />
              <span className="truncate">
                {donation.locationCity} · {donation.pickupWindow}
              </span>
            </div>
            <div
              className={`flex items-center gap-1.5 ${
                expiry.isExpired
                  ? 'text-[#B91C1C] font-medium'
                  : expiry.isExpiringSoon
                  ? 'text-[#C25E1B] font-medium'
                  : ''
              }`}
            >
              {expiry.isExpired || expiry.isExpiringSoon ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Clock className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {donation.quantity} · {expiry.label}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#F0EAE0] flex items-center justify-between gap-3">
          <span className="text-xs text-[#6B756E] truncate">By {donation.donorName}</span>
          <button
            type="button"
            disabled={donation.status !== 'Available' || expiry.isExpired}
            onClick={() => onRequestFood(donation)}
            className="px-4 py-2 rounded-lg bg-[#E06D2B] text-white text-xs font-medium hover:bg-[#C85A1B] transition-colors disabled:bg-[#E5DEC9] disabled:text-[#6B756E] disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            {expiry.isExpired
              ? 'Expired'
              : donation.status === 'Available'
              ? 'Request Food'
              : donation.status}
          </button>
        </div>
      </div>
    </article>
  );
}
