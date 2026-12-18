import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, HeartHandshake, Leaf, Mail, ShieldCheck } from 'lucide-react';
import { createContactMessage } from '../services/foodshareService';
import { AppPage, LIMITS } from '../types/foodshare';

interface AboutContactPageProps {
  initialTab?: 'about' | 'contact';
  onNavigate: (page: AppPage) => void;
}

export function AboutContactPage({ initialTab = 'about', onNavigate }: AboutContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSent(false);

    if (!name.trim() || !email.trim() || !subject.trim() || message.trim().length < 5) {
      setError('Please complete all fields (message must be at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await createContactMessage({ name, email, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      {/* About Us */}
      <section className="space-y-10">
        <div className="max-w-3xl space-y-4">
          <p className="text-sm font-medium text-[#1E5B3A]">About FoodShare</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1C2520] leading-tight [text-wrap:balance]">
            Turning Surplus Kitchen Output Into Community Nourishment
          </h1>
          <p className="text-base text-[#4A554E] leading-relaxed">
            FoodShare – Share Food, Spread Happiness was created to eliminate preventable food
            waste at the neighborhood level. By giving restaurants, caterers, bakeries, and
            households a structured, safety-verified way to share surplus meals in real time, we
            bridge the gap between abundance and food insecurity.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-3">
            <Leaf className="w-6 h-6 text-[#1E5B3A]" />
            <h2 className="font-display text-xl font-semibold text-[#1C2520]">
              Zero-Waste Mindset
            </h2>
            <p className="text-sm text-[#4A554E] leading-relaxed">
              Every shared meal tray saves both nutritious food and the water, energy, and labor
              used to prepare it—keeping edible food out of landfills.
            </p>
          </div>

          <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-3">
            <ShieldCheck className="w-6 h-6 text-[#1E5B3A]" />
            <h2 className="font-display text-xl font-semibold text-[#1C2520]">
              Hygiene &amp; Expiry Transparency
            </h2>
            <p className="text-sm text-[#4A554E] leading-relaxed">
              Every listing mandates preparation timestamps, explicit expiry windows, automated
              expiry alerts, and a donor food-safety confirmation before going live.
            </p>
          </div>

          <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-3">
            <HeartHandshake className="w-6 h-6 text-[#E06D2B]" />
            <h2 className="font-display text-xl font-semibold text-[#1C2520]">
              Privacy-First Coordination
            </h2>
            <p className="text-sm text-[#4A554E] leading-relaxed">
              Exact pickup street addresses and phone numbers are protected and revealed only once
              a donor or coordinator approves a pickup request.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('donate')}
            className="px-5 py-2.5 rounded-lg bg-[#E06D2B] text-white text-sm font-medium hover:bg-[#C85A1B] transition-colors cursor-pointer"
          >
            Donate Surplus Food
          </button>
          <button
            type="button"
            onClick={() => onNavigate('listings')}
            className="px-5 py-2.5 rounded-lg bg-[#1E5B3A] text-white text-sm font-medium hover:bg-[#17482E] transition-colors cursor-pointer"
          >
            Browse Listings
          </button>
        </div>
      </section>

      {/* Contact Us */}
      <section
        id="contact-section"
        className={`pt-12 border-t border-[#E5DEC9] grid grid-cols-1 lg:grid-cols-12 gap-10 ${
          initialTab === 'contact' ? 'scroll-mt-20' : ''
        }`}
      >
        <div className="lg:col-span-5 space-y-4">
          <div className="inline-flex items-center gap-2 text-sm font-medium text-[#1E5B3A]">
            <Mail className="w-4 h-4" />
            <span>Contact Us</span>
          </div>
          <h2 className="font-display text-3xl font-semibold text-[#1C2520]">
            Partner With Our Food Rescue Coordinators
          </h2>
          <p className="text-sm text-[#4A554E] leading-relaxed">
            Have questions about recurring catering donations, shelter onboarding, or food safety
            guidelines? Send a message directly to our coordination team.
          </p>
          <div className="pt-3 space-y-2 text-sm text-[#1C2520]">
            <p>
              <strong>Coordination Desk:</strong> coordinators@foodshare.community
            </p>
            <p>
              <strong>Operating Hours:</strong> Daily, 7:00 AM – 10:00 PM
            </p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={handleContactSubmit}
            className="bg-white border border-[#E5DEC9] rounded-2xl p-6 sm:p-8 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.NAME_MAX}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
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
                  placeholder="alex@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Subject *
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.SUBJECT_MAX}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Recurring weekend bakery donations"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A554E] mb-1.5">
                Message *
              </label>
              <textarea
                rows={4}
                required
                minLength={5}
                maxLength={LIMITS.MESSAGE_MAX}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can collaborate..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#D5CCB4] text-sm focus:outline-none focus:border-[#1E5B3A]"
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-[#FFF4ED] border border-[#FCD9BD] text-xs text-[#C2410C] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {sent && (
              <div className="p-3 rounded-lg bg-[#EDF3EE] border border-[#C8DEC9] text-xs text-[#1E5B3A] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Thank you! Your message has been saved for our coordination team.</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-lg bg-[#1E5B3A] text-white text-sm font-medium hover:bg-[#17482E] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
