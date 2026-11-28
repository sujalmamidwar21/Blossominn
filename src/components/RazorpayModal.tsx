import { useState } from 'react';
import { CreditCard, Lock, ShieldCheck, Smartphone, X } from 'lucide-react';

interface RazorpayModalProps {
  open: boolean;
  amount: number;
  bookingCode: string;
  customerName: string;
  customerEmail?: string;
  customerMobile: string;
  onSuccess: (result: { transactionId: string; orderId: string }) => void;
  onClose: () => void;
}

export function RazorpayModal({
  open,
  amount,
  bookingCode,
  customerName,
  customerEmail,
  customerMobile,
  onSuccess,
  onClose,
}: RazorpayModalProps) {
  const [methodTab, setMethodTab] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [upiId, setUpiId] = useState('success@razorpay');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handlePay = async () => {
    setProcessing(true);
    setError('');
    try {
      const orderResp = await fetch('/api/payments/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, bookingCode }),
      });
      const orderData = (await orderResp.json()) as {
        mode: string;
        orderId: string;
        orderToken?: string;
        error?: string;
      };
      if (!orderResp.ok) {
        throw new Error(orderData.error || 'Could not initiate Razorpay test order.');
      }

      const verifyResp = await fetch('/api/payments/razorpay/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: orderData.orderId,
          orderToken: orderData.orderToken || '',
          paymentId: `pay_test_${Date.now()}`,
        }),
      });
      const verifyData = (await verifyResp.json()) as {
        verified: boolean;
        transactionId: string;
        error?: string;
      };
      if (!verifyResp.ok || !verifyData.verified) {
        throw new Error(verifyData.error || 'Payment verification failed.');
      }

      onSuccess({
        transactionId: verifyData.transactionId,
        orderId: orderData.orderId,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment error occurred.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Razorpay Test Checkout"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1B1916] border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#141210] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#D4AF37] font-medium">Razorpay Test Mode</p>
            <h3 className="text-base font-semibold">Blossom Inn Lodge</h3>
            <p className="text-xs text-stone-400 font-mono-num">{bookingCode}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-lg font-semibold text-[#D4AF37]">
              ₹{amount.toLocaleString('en-IN')}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close payment modal"
              className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="text-xs text-stone-600 dark:text-stone-400 flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
            <span>{customerName}</span>
            <span className="font-mono-num">{customerMobile}</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setMethodTab('upi')}
              className={`py-2 px-3 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 ${
                methodTab === 'upi'
                  ? 'border-[#B88E41] bg-[#B88E41]/10 text-[#9A722C] dark:text-[#D4AF37]'
                  : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              UPI
            </button>
            <button
              type="button"
              onClick={() => setMethodTab('card')}
              className={`py-2 px-3 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 ${
                methodTab === 'card'
                  ? 'border-[#B88E41] bg-[#B88E41]/10 text-[#9A722C] dark:text-[#D4AF37]'
                  : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              Card
            </button>
            <button
              type="button"
              onClick={() => setMethodTab('netbanking')}
              className={`py-2 px-3 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 ${
                methodTab === 'netbanking'
                  ? 'border-[#B88E41] bg-[#B88E41]/10 text-[#9A722C] dark:text-[#D4AF37]'
                  : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              NetBanking
            </button>
          </div>

          {methodTab === 'upi' && (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                Test UPI ID / VPA (no UPI PIN stored)
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#141210] text-sm"
                placeholder="name@okhdfcbank"
              />
            </div>
          )}

          {methodTab === 'card' && (
            <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 text-xs text-stone-600 dark:text-stone-400 space-y-1">
              <p className="font-medium text-stone-900 dark:text-stone-100">
                Razorpay Test Card Simulation
              </p>
              <p>Card details are never stored in our database. Proceeding issues a verified test transaction ID.</p>
            </div>
          )}

          {methodTab === 'netbanking' && (
            <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-3 text-xs text-stone-600 dark:text-stone-400 space-y-1">
              <p className="font-medium text-stone-900 dark:text-stone-100">
                Test Bank Authorization
              </p>
              <p>Simulates instant bank confirmation for {customerEmail || customerName}.</p>
            </div>
          )}

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 p-2.5 rounded-lg">
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={processing}
            onClick={handlePay}
            className="w-full py-3 rounded-lg bg-[#B88E41] hover:bg-[#A07A33] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            {processing ? 'Verifying Payment...' : `Pay ₹${amount.toLocaleString('en-IN')} Now`}
          </button>
        </div>
      </div>
    </div>
  );
}
