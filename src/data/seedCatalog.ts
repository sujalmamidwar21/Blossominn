import {
  BranchInfo,
  FeedbackEntry,
  PgRoom,
  PricingConfig,
  Room,
  SiteSettings,
  WebsiteImage,
} from '../types/lodge';

// Real Blossom Inn Lodge photos (cropped cleanly from owner uploads)
export const REAL_LODGE_PHOTOS = {
  banner: '/assets/lodge/banner.jpg',
  dhankawadiExterior: '/assets/lodge/dhankawadi-exterior.jpg',
  nahreExterior: '/assets/lodge/nahre-exterior.jpg',
  nahreEntrance: '/assets/lodge/nahre-entrance.jpg',
  nahreReception: '/assets/lodge/nahre-reception.jpg',
  signboard: '/assets/lodge/signboard.jpg',
  roomKettle: '/assets/lodge/room-kettle.jpg',
  roomGreyRunner: '/assets/lodge/room-grey-runner.jpg',
  roomDeskAc: '/assets/lodge/room-desk-ac.jpg',
  roomNahreBright: '/assets/lodge/room-nahre-bright.jpg',
  roomTvMarble: '/assets/lodge/room-tv-marble.jpg',
  roomWarmBrown: '/assets/lodge/room-warm-brown.jpg',
  roomWindowBlue: '/assets/lodge/room-window-blue.jpg',
  roomTvWall: '/assets/lodge/room-tv-wall.jpg',
  corridor: '/assets/lodge/corridor.jpg',
  bathroom: '/assets/lodge/bathroom.jpg',
};

const NOW_ISO = '2026-11-28T00:00:00.000Z';

export const SEED_BRANCHES: BranchInfo[] = [
  {
    id: 'dhankawadi',
    name: 'Blossom Inn Lodge — Dhankawadi',
    shortName: 'Dhankawadi',
    address: 'Near Satayu Hospital, K.K Market Signal, Balaji Nagar, Dhankawadi, Pune - 411043',
    phone: '+91 86699 48999',
    whatsapp: '918669948999',
    mapsUrl: 'https://maps.google.com/?q=Blossom+Inn+Lodge+Balaji+Nagar+Dhankawadi+Pune+411043',
    totalRooms: 16,
    totalPgRooms: 0,
    description:
      'Flagship 16-room sanctuary at Balaji Nagar, Dhankawadi featuring AC & Non-AC rooms, express 3-hour freshen-up stays, and serene full-day hospitality minutes from K.K Market Signal.',
    updatedAt: NOW_ISO,
  },
  {
    id: 'nahre',
    name: 'Blossom Inn Lodge — Nahre',
    shortName: 'Nahre',
    address: 'Near Jogeshwari Misal, Zeal College Chowk, Narhe, Pune - 411041',
    phone: '+91 86699 48994',
    whatsapp: '918669948994',
    mapsUrl: 'https://maps.google.com/?q=Blossom+Inn+Lodge+Zeal+College+Chowk+Narhe+Pune+411041',
    totalRooms: 22,
    totalPgRooms: 5,
    description:
      'Spacious 22-room lodge & 5 dedicated PG suites near Zeal College Chowk, Nahre. Ideal for business travelers, families, and students seeking peaceful private rooms or flexible PG beds.',
    updatedAt: NOW_ISO,
  },
];

export const SEED_PRICING: PricingConfig[] = [
  {
    branchId: 'dhankawadi',
    fullDayRate: 1200,
    threeHourRate: 650,
    extraBedRate: 300,
    updatedBy: 'system',
    updatedAt: NOW_ISO,
  },
  {
    branchId: 'nahre',
    fullDayRate: 800,
    threeHourRate: 450,
    extraBedRate: 250,
    pgRoomRate: 900,
    pgBedRate: 350,
    pgExtraBedRate: 250,
    updatedBy: 'system',
    updatedAt: NOW_ISO,
  },
];

const DHANKAWADI_ROOM_IMAGES = [
  REAL_LODGE_PHOTOS.roomDeskAc,
  REAL_LODGE_PHOTOS.roomKettle,
  REAL_LODGE_PHOTOS.roomGreyRunner,
  REAL_LODGE_PHOTOS.roomTvMarble,
  REAL_LODGE_PHOTOS.roomWarmBrown,
  REAL_LODGE_PHOTOS.roomWindowBlue,
];

const NAHRE_ROOM_IMAGES = [
  REAL_LODGE_PHOTOS.roomNahreBright,
  REAL_LODGE_PHOTOS.roomTvWall,
  REAL_LODGE_PHOTOS.roomGreyRunner,
  REAL_LODGE_PHOTOS.roomKettle,
  REAL_LODGE_PHOTOS.roomWarmBrown,
];

export const SEED_ROOMS: Room[] = [
  // 16 Dhankawadi rooms (D-101 to D-116)
  ...Array.from({ length: 16 }, (_, idx): Room => {
    const num = 101 + idx;
    const isAc = idx < 10;
    return {
      id: `dk-${num}`,
      branchId: 'dhankawadi',
      roomNumber: `D-${num}`,
      roomType: isAc ? 'Deluxe AC Suite' : 'Executive Non-AC',
      price: 1200,
      threeHourPrice: 650,
      beds: 1,
      extraBedAvailable: true,
      status: 'Available',
      imageUrl: DHANKAWADI_ROOM_IMAGES[idx % DHANKAWADI_ROOM_IMAGES.length],
      amenities: isAc
        ? ['Split AC', 'Queen Bed', 'Smart TV', 'Electric Kettle', '24/7 Hot Water', 'High-Speed Wi-Fi']
        : ['Ceiling Fan', 'Queen Bed', 'Smart TV', 'Attached Bath', '24/7 Hot Water', 'Wi-Fi'],
      updatedAt: NOW_ISO,
      createdBy: 'system',
    };
  }),
  // 22 Nahre rooms (N-101 to N-122)
  ...Array.from({ length: 22 }, (_, idx): Room => {
    const num = 101 + idx;
    const isAc = idx < 12;
    return {
      id: `nh-${num}`,
      branchId: 'nahre',
      roomNumber: `N-${num}`,
      roomType: isAc ? 'Deluxe AC Room' : 'Comfort Standard Room',
      price: 800,
      threeHourPrice: 450,
      beds: 1,
      extraBedAvailable: true,
      status: 'Available',
      imageUrl: NAHRE_ROOM_IMAGES[idx % NAHRE_ROOM_IMAGES.length],
      amenities: isAc
        ? ['AC', 'Double Bed', 'LED TV', 'Attached Bathroom', 'Room Service', 'Wi-Fi']
        : ['Ventilated Window', 'Double Bed', 'LED TV', 'Geyser Bath', 'Wi-Fi'],
      updatedAt: NOW_ISO,
      createdBy: 'system',
    };
  }),
];

// 5 PG Rooms at Nahre (each with 3 standard beds + up to 2 extra beds)
export const SEED_PG_ROOMS: PgRoom[] = Array.from({ length: 5 }, (_, idx): PgRoom => {
  const num = idx + 1;
  return {
    id: `nh-pg-${num}`,
    branchId: 'nahre',
    roomNumber: `PG-${num}`,
    standardBeds: 3,
    extraBedsEnabled: true,
    maxExtraBeds: 2,
    occupiedBedNumbers: [],
    status: 'Available',
    roomRate: 900,
    bedRate: 350,
    extraBedRate: 250,
    imageUrl: NAHRE_ROOM_IMAGES[idx % NAHRE_ROOM_IMAGES.length],
    updatedAt: NOW_ISO,
  };
});

export const SEED_IMAGES: WebsiteImage[] = [
  {
    id: 'img-hero-1',
    url: REAL_LODGE_PHOTOS.roomDeskAc,
    branchId: 'dhankawadi',
    category: 'hero',
    title: 'Blossom Inn Deluxe Suite',
    description: 'Signature AC room with crisp linens, ambient lighting, and private seating.',
    isHero: true,
    createdBy: 'system',
    createdAt: NOW_ISO,
  },
  {
    id: 'img-room-nahre-1',
    url: REAL_LODGE_PHOTOS.roomNahreBright,
    branchId: 'nahre',
    category: 'room',
    title: 'Nahre Signature Bedroom',
    description: 'Fresh white bedding, geometric runner, blackout drapes, and split AC.',
    isHero: false,
    createdBy: 'system',
    createdAt: NOW_ISO,
  },
  {
    id: 'img-room-kettle',
    url: REAL_LODGE_PHOTOS.roomKettle,
    branchId: 'dhankawadi',
    category: 'room',
    title: 'In-Room Tea & Coffee Station',
    description: 'Thoughtful hospitality touches with complimentary electric kettle and cups.',
    isHero: false,
    createdBy: 'system',
    createdAt: NOW_ISO,
  },
  {
    id: 'img-reception-nahre',
    url: REAL_LODGE_PHOTOS.nahreReception,
    branchId: 'nahre',
    category: 'interior',
    title: '24/7 Marble Reception Desk',
    description: 'Warm cove-lit welcome lounge with round-the-clock front desk assistance.',
    isHero: false,
    createdBy: 'system',
    createdAt: NOW_ISO,
  },
  {
    id: 'img-ext-dk',
    url: REAL_LODGE_PHOTOS.dhankawadiExterior,
    branchId: 'dhankawadi',
    category: 'exterior',
    title: 'Dhankawadi Lodge Facade',
    description: 'Multi-level Blossom Inn property near K.K Market Signal, Balaji Nagar.',
    isHero: false,
    createdBy: 'system',
    createdAt: NOW_ISO,
  },
  {
    id: 'img-ext-nh',
    url: REAL_LODGE_PHOTOS.nahreExterior,
    branchId: 'nahre',
    category: 'exterior',
    title: 'Nahre Lodge & PG Building',
    description: 'Conveniently situated near Zeal College Chowk, Narhe, Pune.',
    isHero: false,
    createdBy: 'system',
    createdAt: NOW_ISO,
  },
  {
    id: 'img-room-tv',
    url: REAL_LODGE_PHOTOS.roomTvMarble,
    branchId: 'dhankawadi',
    category: 'room',
    title: 'Entertainment & Marble Wall',
    description: 'Wall-mounted flat-screen TV paired with plush pillows and dark wood bedframe.',
    isHero: false,
    createdBy: 'system',
    createdAt: NOW_ISO,
  },
  {
    id: 'img-bath-1',
    url: REAL_LODGE_PHOTOS.bathroom,
    branchId: 'all',
    category: 'interior',
    title: 'Sanitized Attached Bath',
    description: 'Modern vessel basin, instant geyser hot water, and fresh toiletries.',
    isHero: false,
    createdBy: 'system',
    createdAt: NOW_ISO,
  },
  {
    id: 'img-corridor-1',
    url: REAL_LODGE_PHOTOS.corridor,
    branchId: 'dhankawadi',
    category: 'interior',
    title: 'Private Quiet Corridors',
    description: 'Carpeted acoustic hallways ensuring uninterrupted rest and privacy.',
    isHero: false,
    createdBy: 'system',
    createdAt: NOW_ISO,
  },
  {
    id: 'img-pg-1',
    url: REAL_LODGE_PHOTOS.roomWindowBlue,
    branchId: 'nahre',
    category: 'pg',
    title: 'Nahre PG Suite',
    description: 'Bright airy rooms with 3 standard beds and optional extra beds.',
    isHero: false,
    createdBy: 'system',
    createdAt: NOW_ISO,
  },
];

export const SEED_SETTINGS: SiteSettings = {
  id: 'main',
  siteName: 'Blossom Inn Lodge',
  tagline: 'Comfort, Privacy and Hospitality',
  supportEmail: 'stay@blossominnlodge.in',
  whatsappNumber: '918669948999',
  dhankawadiPhone: '+91 86699 48999',
  nahrePhone: '+91 86699 48994',
  dhankawadiAddress: 'Near Satayu Hospital, K.K Market Signal, Balaji Nagar, Dhankawadi, Pune - 411043',
  nahreAddress: 'Near Jogeshwari Misal, Zeal College Chowk, Narhe, Pune - 411041',
  dhankawadiMapsUrl: 'https://maps.google.com/?q=Blossom+Inn+Lodge+Balaji+Nagar+Dhankawadi+Pune+411043',
  nahreMapsUrl: 'https://maps.google.com/?q=Blossom+Inn+Lodge+Zeal+College+Chowk+Narhe+Pune+411041',
  cancellationPolicy:
    'Free cancellation up to 6 hours before check-in for Full-Day bookings. 3-Hour express bookings can be cancelled up to 1 hour prior to check-in. Checked-in stays cannot be cancelled online.',
  aboutStory:
    'Blossom Inn Lodge was founded in Pune with a singular promise: to offer travelers, families, corporate guests, and students a spotless, private, and welcoming retreat without compromise. Across our two Pune addresses in Dhankawadi and Nahre, we combine crisp housekeeping, 24/7 front-desk care, flexible 3-hour and full-day stays, and thoughtfully managed PG accommodations.',
  updatedBy: 'system',
  updatedAt: NOW_ISO,
};

export const SEED_FEEDBACK: FeedbackEntry[] = [
  {
    id: 'fb-1',
    userId: 'seed-1',
    customerName: 'Rohan Joshi',
    branchId: 'dhankawadi',
    rating: 5,
    comment: 'Spotless linens, quiet hallway, and quick check-in near K.K Market Signal. Great value at ₹1,200.',
    createdAt: '2026-11-20T10:00:00.000Z',
  },
  {
    id: 'fb-2',
    userId: 'seed-2',
    customerName: 'Sneha Patil',
    branchId: 'nahre',
    rating: 5,
    comment: 'Booked the 3-hour stay between college meetings near Zeal Chowk. Very respectful staff and clean room.',
    createdAt: '2026-11-24T14:30:00.000Z',
  },
];
