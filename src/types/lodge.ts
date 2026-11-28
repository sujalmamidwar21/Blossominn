export type BranchId = 'dhankawadi' | 'nahre';

export type RoomStatus = 'Available' | 'Occupied' | 'Reserved' | 'Cleaning' | 'Maintenance';

export type BookingType = '3-Hour' | 'Full-Day' | 'PG';

export type PaymentMethod = 'Online' | 'UPI' | 'Cash' | 'OYO' | 'Other';

export type PaymentStatus = 'Pending' | 'Partially Paid' | 'Paid' | 'Failed' | 'Refunded';

export type BookingStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Checked In'
  | 'Checked Out'
  | 'Cancelled'
  | 'Completed';

export type UserRole = 'customer' | 'staff' | 'admin';

export interface UserProfile {
  uid: string;
  fullName: string;
  mobile?: string;
  email: string;
  address?: string;
  role: 'customer';
  createdAt: string;
  updatedAt: string;
}

export interface StaffMember {
  id: string;
  staffId: string;
  username: string;
  name: string;
  email: string;
  googleEmail?: string;
  branchId: BranchId;
  active: boolean;
  authUid?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface BranchInfo {
  id: BranchId;
  name: string;
  shortName?: string;
  address: string;
  phone: string;
  whatsapp?: string;
  mapsUrl?: string;
  totalRooms: number;
  totalPgRooms: number;
  description?: string;
  updatedAt: string;
}

export interface Room {
  id: string;
  branchId: BranchId;
  roomNumber: string;
  roomType: string;
  price: number;
  threeHourPrice?: number;
  beds: number;
  extraBedAvailable: boolean;
  status: RoomStatus;
  imageUrl?: string;
  amenities?: string[];
  updatedAt: string;
  createdBy?: string;
}

export interface PgRoom {
  id: string;
  branchId: 'nahre';
  roomNumber: string;
  standardBeds: number;
  extraBedsEnabled: boolean;
  maxExtraBeds: number;
  occupiedBedNumbers?: number[];
  status: RoomStatus;
  roomRate: number;
  bedRate: number;
  extraBedRate: number;
  imageUrl?: string;
  updatedAt: string;
}

export interface PricingConfig {
  branchId: BranchId;
  fullDayRate: number;
  threeHourRate: number;
  extraBedRate: number;
  pgRoomRate?: number;
  pgBedRate?: number;
  pgExtraBedRate?: number;
  updatedBy: string;
  updatedAt: string;
}

export interface PriceHistoryEntry {
  id: string;
  branchId: BranchId;
  category: string;
  oldPrice: number;
  newPrice: number;
  updatedBy: string;
  createdAt: string;
}

export interface CustomerRecord {
  id: string;
  userId?: string;
  fullName: string;
  mobile: string;
  email?: string;
  aadhaar?: string;
  address?: string;
  branchId: BranchId;
  createdBy: string;
  enteredByStaffId?: string;
  enteredByStaffName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  bookingCode: string;
  userId?: string;
  customerId?: string;
  customerName: string;
  customerMobile: string;
  customerEmail?: string;
  customerAadhaar?: string;
  customerAddress?: string;
  branchId: BranchId;
  roomId: string;
  roomNumber: string;
  bookingType: BookingType;
  pgBedNumbers?: number[];
  extraBeds?: number;
  guestsCount?: number;
  roomsCount?: number;
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  checkOutTime: string;
  startTimestamp: number;
  endTimestamp: number;
  totalAmount: number;
  advanceAmount: number;
  remainingAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  transactionId?: string;
  specialRequests?: string;
  enteredByRole: UserRole;
  enteredByStaffId?: string;
  enteredByStaffName?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AvailabilityLock {
  id: string;
  bookingId: string;
  userId: string;
  branchId: BranchId;
  roomId: string;
  bookingType: BookingType;
  pgBedNumbers?: number[];
  startTimestamp: number;
  endTimestamp: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  bookingCode: string;
  userId?: string;
  branchId: BranchId;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId?: string;
  paymentDate: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface WebsiteImage {
  id: string;
  url: string;
  storagePath?: string;
  branchId: BranchId | 'all';
  category: 'hero' | 'room' | 'pg' | 'exterior' | 'interior';
  title: string;
  description?: string;
  isHero: boolean;
  createdBy: string;
  createdAt: string;
}

export interface SiteSettings {
  id: string;
  siteName: string;
  tagline: string;
  supportEmail: string;
  whatsappNumber?: string;
  dhankawadiPhone?: string;
  nahrePhone?: string;
  dhankawadiAddress?: string;
  nahreAddress?: string;
  dhankawadiMapsUrl?: string;
  nahreMapsUrl?: string;
  cancellationPolicy?: string;
  aboutStory?: string;
  updatedBy: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorRole: 'staff' | 'admin';
  actorName: string;
  staffId?: string;
  branchId: BranchId | 'all';
  action: string;
  targetCollection: string;
  targetId: string;
  details?: string;
  createdAt: string;
}

export interface FeedbackEntry {
  id: string;
  userId: string;
  customerName: string;
  branchId: BranchId;
  bookingId?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export type AppPage =
  | 'home'
  | 'about'
  | 'dhankawadi'
  | 'nahre'
  | 'room-details'
  | 'gallery'
  | 'booking'
  | 'contact'
  | 'customer-register'
  | 'customer-login'
  | 'customer-profile'
  | 'my-bookings'
  | 'staff-login'
  | 'staff-dashboard'
  | 'admin-login'
  | 'admin-dashboard';
