import { ArrowLeft, Check, Shield } from 'lucide-react';
import { useLodge } from '../../context/LodgeContext';
import { LodgeImage } from '../../components/LodgeImage';
import { deriveLiveRoomStatus } from '../../utils/bookingLogic';

export function RoomDetailsPage() {
  const { selectedRoom, selectedBranch, rooms, pricing, locks, navigate } = useLodge();
  const room =
    selectedRoom || rooms.find((r) => r.branchId === selectedBranch) || rooms[0];

  if (!room) return null;

  const branchPricing = pricing.find((p) => p.branchId === room.branchId)!;
  const liveStatus = deriveLiveRoomStatus(room, locks);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <button
        type="button"
        onClick={() => navigate(room.branchId === 'dhankawadi' ? 'dhankawadi' : 'nahre')}
        className="inline-flex items-center gap-2 text-xs font-semibold text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to {room.branchId === 'dhankawadi' ? 'Dhankawadi' : 'Nahre'} Branch
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 aspect-[16/10]">
          <LodgeImage src={room.imageUrl} alt={`Room ${room.roomNumber}`} className="w-full h-full" />
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#191714] p-6 space-y-5">
          <div>
            <p className="text-xs font-medium text-[#9A722C] dark:text-[#D4AF37] capitalize">
              {room.branchId} Branch · {liveStatus}
            </p>
            <h1 className="font-display text-3xl font-semibold mt-1">
              Room {room.roomNumber} — {room.roomType}
            </h1>
          </div>

          <div className="grid grid-cols-2 gap-3 py-4 border-y border-stone-200 dark:border-stone-800">
            <div>
              <p className="text-xs text-stone-500">Full-Day Rate</p>
              <p className="font-mono-num text-xl font-semibold">
                ₹{branchPricing.fullDayRate.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-stone-500">12:00 PM to 11:00 AM</p>
            </div>
            <div>
              <p className="text-xs text-stone-500">3-Hour Stay</p>
              <p className="font-mono-num text-xl font-semibold">
                ₹{branchPricing.threeHourRate.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-stone-500">Any 3-hour window</p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Included Amenities
            </p>
            <ul className="grid grid-cols-2 gap-2 text-xs text-stone-700 dark:text-stone-300">
              {(room.amenities ?? ['Queen Bed', 'Attached Bath', 'Wi-Fi', '24/7 Support']).map(
                (am) => (
                  <li key={am} className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#B88E41]" />
                    {am}
                  </li>
                ),
              )}
            </ul>
          </div>

          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <Shield className="w-4 h-4 text-[#B88E41]" />
            <span>Private sanitized room · Double-booking protection enabled</span>
          </div>

          <button
            type="button"
            disabled={liveStatus === 'Cleaning' || liveStatus === 'Maintenance'}
            onClick={() => navigate('booking', { branch: room.branchId, room })}
            className="w-full py-3 rounded-lg bg-[#161412] dark:bg-[#B88E41] text-white dark:text-[#11100E] text-sm font-semibold hover:opacity-90 disabled:opacity-40"
          >
            {liveStatus === 'Cleaning' || liveStatus === 'Maintenance'
              ? `Currently ${liveStatus}`
              : 'Book This Room'}
          </button>
        </div>
      </div>
    </div>
  );
}
