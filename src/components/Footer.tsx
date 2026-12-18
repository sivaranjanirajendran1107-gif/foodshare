import { AppPage } from '../types/foodshare';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#183926] text-[#F7F3EA] border-t border-[#244E36]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#2A593E]">
          <div className="md:col-span-5 space-y-3">
            <div className="font-display text-2xl font-semibold text-white">
              FoodShare
            </div>
            <p className="text-sm text-[#D1DFD6] leading-relaxed max-w-sm">
              Share Food, Spread Happiness. Connecting restaurants, event caterers, bakeries,
              and neighbors with verified shelters and families so fresh meals nourish communities
              instead of going to waste.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">Platform</h3>
            <ul className="space-y-2 text-sm text-[#D1DFD6]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('listings')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Food Listings
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('donate')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Donate Food
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('request')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Request Food
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">Community &amp; Safety</h3>
            <ul className="space-y-2 text-sm text-[#D1DFD6]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  About Us &amp; Food Safety Standards
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Contact Coordinators
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Donor, Receiver &amp; Admin Dashboards
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#B6CCC0]">
          <p>© {new Date().getFullYear()} FoodShare – Share Food, Spread Happiness. All rights reserved.</p>
          <p>Every listing includes preparation timestamps and food safety verification.</p>
        </div>
      </div>
    </footer>
  );
}
