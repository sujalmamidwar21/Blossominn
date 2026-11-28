import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useLodge } from '../../context/LodgeContext';

export function ContactPage() {
  const { settings } = useLodge();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [branch, setBranch] = useState<'dhankawadi' | 'nahre'>('dhankawadi');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !message.trim()) return;
    setSent(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="space-y-2 border-b border-stone-200 dark:border-stone-800 pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#9A722C] dark:text-[#D4AF37]">
          24/7 Front Desk Assistance
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold">Contact &amp; Locations</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Dhankawadi Contact Card */}
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold">Dhankawadi Branch</h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#B88E41] shrink-0 mt-1" />
              <span>{settings.dhankawadiAddress}</span>
            </p>
            <p className="font-mono-num text-sm font-semibold flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#B88E41]" />
              <a href={`tel:${settings.dhankawadiPhone}`} className="hover:underline">
                {settings.dhankawadiPhone}
              </a>
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <a
                href={`https://wa.me/${settings.whatsappNumber || '918669948999'}`}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
              <a
                href={settings.dhankawadiMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold flex items-center gap-1.5"
              >
                Google Maps
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Nahre Contact Card */}
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold">Nahre Branch &amp; PG</h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#B88E41] shrink-0 mt-1" />
              <span>{settings.nahreAddress}</span>
            </p>
            <p className="font-mono-num text-sm font-semibold flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#B88E41]" />
              <a href={`tel:${settings.nahrePhone}`} className="hover:underline">
                {settings.nahrePhone}
              </a>
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <a
                href="https://wa.me/918669948994"
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
              <a
                href={settings.nahreMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold flex items-center gap-1.5"
              >
                Google Maps
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="md:col-span-2 rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#EFE9DF]/60 dark:bg-[#191714] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-[#B88E41]" />
              <div>
                <p className="text-xs text-stone-500">Customer Support &amp; Corporate Bookings</p>
                <p className="text-sm font-semibold">{settings.supportEmail}</p>
              </div>
            </div>
            <a
              href={`mailto:${settings.supportEmail}`}
              className="px-4 py-2 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-xs font-semibold self-start sm:self-auto"
            >
              Email Support
            </a>
          </div>
        </div>

        {/* Direct Inquiry Form */}
        <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold">Send an Inquiry</h2>
          {sent ? (
            <div className="p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                Inquiry Prepared
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300">
                Thank you, {name}. You can also connect instantly via WhatsApp for immediate room availability confirmation.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setMessage('');
                }}
                className="text-xs font-semibold text-[#9A722C] underline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                  placeholder="Your name"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Mobile Number</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                  placeholder="10-digit mobile"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Branch</label>
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value as 'dhankawadi' | 'nahre')}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#191714] text-sm"
                >
                  <option value="dhankawadi">Dhankawadi Branch</option>
                  <option value="nahre">Nahre Branch &amp; PG</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Message</label>
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                  placeholder="Dates, room type, or PG inquiry..."
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-sm font-semibold"
              >
                Submit Inquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
