/**
 * Unified Car Collection Data Architecture & Seed Repository
 * Preserves existing showcase fields (metrics, specCategories, technicalHighlights, 360° video)
 * while adding structured inventory, pricing, media gallery, and admin management fields.
 */

export const VEHICLE_CATEGORIES = [
  'Luxury SUV',
  'Supercar',
  'Hypercar',
  'Sedan',
  'Electric',
];

export const VEHICLE_STATUSES = ['Available', 'Reserved', 'Sold'];

export const FUEL_TYPES = ['Petrol', 'Hybrid', 'Mild Hybrid', 'Electric'];

export const DRIVETRAIN_OPTIONS = ['AWD', 'RWD', '4WD', 'FWD'];

export const GALLERY_ANGLES = [
  'Front Studio',
  'Rear Studio',
  'Interior',
  'Engine Bay',
  'Profile',
];

export const CALLOUT_ANGLES = ['Front', 'Side', 'Rear', 'Interior', 'Engine'];

export const ACCENT_COLORS = [
  { label: 'Neon Pink', value: '#ff1379' },
  { label: 'Neon Cyan', value: '#00e5ff' },
  { label: 'Track Green', value: '#22c55e' },
  { label: 'Papaya Orange', value: '#ff8000' },
  { label: 'Rosso Corsa', value: '#ff2800' },
];

export function formatPrice(price) {
  const num = Number(price);
  if (!Number.isFinite(num) || num <= 0) return 'POA';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(num);
}

export function mapCategoryToNavBucket(filterCategory = '') {
  const normalized = filterCategory.toLowerCase();
  if (normalized.includes('suv')) return 'suv';
  if (normalized.includes('hyper')) return 'hypercar';
  if (normalized.includes('super')) return 'supercar';
  return 'other';
}

/**
 * Ensures any vehicle object (whether seeded or created in Admin) has complete
 * showcase structures (`metrics`, `specCategories`, `specifications`, `technicalHighlights`).
 */
export function buildShowcaseFields(vehicle) {
  const makeModel = [vehicle.make, vehicle.model].filter(Boolean).join(' ').trim();
  const displayName = (vehicle.name || makeModel || 'UNTITLED VEHICLE').toUpperCase();
  const modelCode = (vehicle.modelCode || vehicle.trim || `${vehicle.year || 2025}`).toUpperCase();

  const coverImage =
    vehicle.gallery?.find((g) => g.isCover)?.url ||
    vehicle.gallery?.[0]?.url ||
    vehicle.image ||
    '/images/defender/poster.png';

  const hpDisplay = vehicle.horsepower ? `${vehicle.horsepower} HP` : '—';
  const accelDisplay = vehicle.accelerationSec ? `${vehicle.accelerationSec}s` : '—';
  const torqueDisplay = vehicle.torqueNm ? `${vehicle.torqueNm} Nm` : '—';
  const speedDisplay = vehicle.topSpeedKmh ? `${vehicle.topSpeedKmh} km/h` : '—';

  const defaultMetrics = [
    { label: 'HORSEPOWER', value: hpDisplay, sub: vehicle.fuelType?.toUpperCase() || 'OUTPUT' },
    { label: '0–100 KM/H', value: accelDisplay, sub: 'ACCELERATION' },
    { label: 'PEAK TORQUE', value: torqueDisplay, sub: 'MAX TORQUE' },
    { label: 'TOP SPEED', value: speedDisplay, sub: 'MAX VELOCITY' },
  ];

  const defaultSpecCategories = [
    {
      id: 'powertrain',
      name: 'ENGINE & PERFORMANCE',
      specs: [
        { label: 'ENGINE TYPE', value: vehicle.engine || 'Twin-Turbo V8', verified: true },
        ...(vehicle.displacement
          ? [{ label: 'DISPLACEMENT', value: vehicle.displacement, verified: true }]
          : []),
        { label: 'MAX POWER', value: hpDisplay, verified: true },
        { label: 'MAX TORQUE', value: torqueDisplay, verified: true },
        { label: 'TRANSMISSION', value: vehicle.transmission || '8-Speed Automatic', verified: true },
        { label: 'DRIVETRAIN', value: vehicle.drivetrain || 'AWD', verified: true },
        { label: 'ACCELERATION (0–100)', value: accelDisplay, verified: true },
        { label: 'TOP SPEED', value: speedDisplay, verified: true },
      ],
    },
    {
      id: 'chassis',
      name: 'CHASSIS & BRAKING',
      specs: [
        ...(vehicle.chassis ? [{ label: 'CHASSIS', value: vehicle.chassis, verified: true }] : []),
        ...(vehicle.suspension
          ? [{ label: 'SUSPENSION', value: vehicle.suspension, verified: true }]
          : []),
        ...(vehicle.brakes ? [{ label: 'BRAKES', value: vehicle.brakes, verified: true }] : []),
        ...(vehicle.driveModes
          ? [{ label: 'DRIVE MODES', value: vehicle.driveModes, verified: true }]
          : []),
        { label: 'BODY / CATEGORY', value: vehicle.bodyStyle || vehicle.filterCategory || vehicle.category || 'Supercar', verified: true },
        { label: 'FUEL TYPE', value: vehicle.fuelType || 'Petrol', verified: true },
        { label: 'MILEAGE / ODOMETER', value: vehicle.mileage || 'Delivery Mileage', verified: true },
        { label: 'STOCK / VIN', value: `${vehicle.stockNumber || 'N/A'} • ${vehicle.vin || 'N/A'}`, verified: true },
      ],
    },
    {
      id: 'dimensions',
      name: 'DIMENSIONS & WEIGHT',
      specs: [
        ...(vehicle.dimensions
          ? [{ label: 'EXTERIOR (L × W × H)', value: vehicle.dimensions, verified: true }]
          : []),
        ...(vehicle.wheelbase
          ? [{ label: 'WHEELBASE', value: vehicle.wheelbase, verified: true }]
          : []),
        ...(vehicle.weight
          ? [{ label: 'KERB / DRY WEIGHT', value: vehicle.weight, verified: true }]
          : []),
        { label: 'SEATING CAPACITY', value: vehicle.seatingCapacity || '2 Seater', verified: true },
        { label: 'MODEL YEAR', value: String(vehicle.year || 2025), verified: true },
      ],
    },
    {
      id: 'interior',
      name: 'INTERIOR & TECH',
      specs: [
        ...(vehicle.infotainment
          ? [{ label: 'INFOTAINMENT', value: vehicle.infotainment, verified: true }]
          : []),
        ...(vehicle.audioSystem
          ? [{ label: 'AUDIO SYSTEM', value: vehicle.audioSystem, verified: true }]
          : []),
        { label: 'EXTERIOR COLOR', value: vehicle.exteriorColor || 'Obsidian Metallic', verified: true },
        { label: 'INTERIOR TRIM', value: vehicle.interiorTrim || 'Alcantara & Carbon Fibre', verified: true },
      ],
    },
  ];

  const defaultSpecifications = [
    { label: 'VEHICLE', value: `${vehicle.year || ''} ${makeModel || displayName}`.trim(), verified: true },
    { label: 'CATEGORY', value: vehicle.category || vehicle.filterCategory || 'Supercar', verified: true },
    { label: 'BODY STYLE', value: vehicle.bodyStyle || `${vehicle.filterCategory || 'Performance'} (${vehicle.seatingCapacity || '2 Seater'})`, verified: true },
    { label: 'ENGINE', value: vehicle.displacement ? `${vehicle.engine || 'High-Output Powertrain'} (${vehicle.displacement})` : vehicle.engine || 'High-Output Powertrain', verified: true },
    { label: 'POWER', value: hpDisplay, verified: true },
    { label: 'TORQUE', value: torqueDisplay, verified: true },
    { label: 'DRIVETRAIN', value: `${vehicle.drivetrain || 'AWD'} • ${vehicle.transmission || 'Auto'}`, verified: true },
    { label: 'TOP SPEED', value: `${speedDisplay} • ${accelDisplay} 0–100 km/h`, verified: true },
    ...(vehicle.weight ? [{ label: 'WEIGHT', value: vehicle.weight, verified: true }] : []),
  ];

  const highlights =
    Array.isArray(vehicle.technicalHighlights) && vehicle.technicalHighlights.length > 0
      ? vehicle.technicalHighlights
      : Array.isArray(vehicle.highlights) && vehicle.highlights.length > 0
      ? vehicle.highlights
      : [
          `${vehicle.engine || 'Precision Engineered Powertrain'} (${hpDisplay})`,
          `${vehicle.drivetrain || 'AWD'} • ${torqueDisplay} Peak Torque`,
          vehicle.suspension || `${vehicle.transmission || 'Dual-Clutch'} Performance Architecture`,
          vehicle.brakes || `${vehicle.exteriorColor || 'Bespoke'} Exterior Finish`,
          ...(vehicle.chassis ? [vehicle.chassis] : []),
          ...(vehicle.audioSystem ? [vehicle.audioSystem] : []),
        ].slice(0, 6);

  const heroVideoSettings = {
    autoplay: true,
    loop: true,
    muted: true,
    poster: coverImage,
    ...(vehicle.heroVideoSettings || {}),
  };

  const frameSequence = Array.isArray(vehicle.frameSequence)
    ? [...vehicle.frameSequence].sort((a, b) =>
        (a.filename || '').localeCompare(b.filename || '', undefined, {
          numeric: true,
          sensitivity: 'base',
        })
      )
    : [];

  const specCallouts = Array.isArray(vehicle.specCallouts)
    ? [...vehicle.specCallouts].sort(
        (a, b) => (Number(a.frameOrTime) || 0) - (Number(b.frameOrTime) || 0)
      )
    : [];

  const resolvedSpinVideo = vehicle.spinVideo || vehicle.video || '';
  const resolvedHeroVideo = vehicle.heroVideo || vehicle.video || '';

  return {
    ...vehicle,
    name: displayName,
    modelCode,
    subtitle: vehicle.subtitle || `${vehicle.year || 2025} ${(vehicle.trim || vehicle.filterCategory || 'SPECIAL EDITION').toUpperCase()}`,
    category: vehicle.category || vehicle.filterCategory || 'Supercar',
    filterCategory: vehicle.filterCategory || 'Supercar',
    image: coverImage,
    video: resolvedSpinVideo || resolvedHeroVideo,
    spinVideo: resolvedSpinVideo,
    heroVideo: resolvedHeroVideo,
    heroVideoSettings,
    spin360Mode: vehicle.spin360Mode || (frameSequence.length > 0 ? 'frames' : 'video'),
    frameSequence,
    specCallouts,
    accentColor: vehicle.accentColor || '#ff1379',
    status: vehicle.status || 'Available',
    availability: (vehicle.status || 'Available').toUpperCase(),
    featured: typeof vehicle.featured === 'boolean' ? vehicle.featured : true,
    rotationDegrees: vehicle.rotationDegrees || 360,
    aspectRatio: vehicle.aspectRatio || '16/9',
    metrics: Array.isArray(vehicle.metrics) && vehicle.metrics.length > 0 ? vehicle.metrics : defaultMetrics,
    specCategories:
      Array.isArray(vehicle.specCategories) && vehicle.specCategories.length > 0
        ? vehicle.specCategories
        : defaultSpecCategories,
    specifications:
      Array.isArray(vehicle.specifications) && vehicle.specifications.length > 0
        ? vehicle.specifications
        : defaultSpecifications,
    technicalHighlights: highlights,
    highlights,
    gallery:
      Array.isArray(vehicle.gallery) && vehicle.gallery.length > 0
        ? vehicle.gallery
        : [{ id: `${vehicle.id || 'car'}-cover`, url: coverImage, label: 'Front Studio', isCover: true }],
  };
}

export const seedVehicles = [
  buildShowcaseFields({
    id: 'defender-octa',
    make: 'Land Rover',
    model: 'Defender OCTA',
    year: 2025,
    trim: 'P635 First Edition',
    filterCategory: 'Luxury SUV',
    price: 168000,
    stockNumber: 'NFS-DEF-001',
    vin: 'SAL1A2B30SA006350',
    status: 'Available',
    featured: true,
    engine: '4.4L Twin-Turbo Mild Hybrid V8',
    horsepower: 626,
    torqueNm: 750,
    accelerationSec: 4.0,
    topSpeedKmh: 210,
    transmission: '8-Speed Automatic',
    drivetrain: 'AWD',
    fuelType: 'Mild Hybrid',
    mileage: '45 km',
    exteriorColor: 'Faroe Green Matte',
    interiorTrim: 'Burnt Sienna Semi-Aniline Leather & Kvadrat',
    name: 'DEFENDER OCTA',
    modelCode: 'P635',
    subtitle: 'HIGH-PERFORMANCE LUXURY OFF-ROAD SUV',
    category: 'High-Performance Luxury Off-Road SUV',
    seatingCapacity: '5 Seater',
    description:
      'The most extreme, powerful, and luxurious Defender ever forged. Crowned by a BMW-derived 4.4-litre Twin-Turbo Mild Hybrid V8 generating 626 hp and revolutionary 6D Dynamics hydraulic interlinked air suspension, the Defender OCTA redefines all-terrain dominance with supercar acceleration and unmatched wading resilience.',
    video: '/images/defender/defender-360.mp4',
    spinVideo: '/images/defender/defender-360.mp4',
    heroVideo: '/images/defender/defender-360.mp4',
    videoWebm: '/images/defender/defender-360.webm',
    image: '/images/defender/poster.png',
    specCallouts: [
      {
        id: 'def-co-1',
        frameOrTime: 0.5,
        unit: 'seconds',
        angleLabel: 'Front',
        title: '4.4L Twin-Turbo V8 Front Intake',
        description: 'BMW-derived 626 HP Mild Hybrid V8 with widened OCTA track and reinforced front skid plate.',
      },
      {
        id: 'def-co-2',
        frameOrTime: 2.5,
        unit: 'seconds',
        angleLabel: 'Side',
        title: '6D Dynamics Air Suspension',
        description: 'Hydraulic interlinked dampers eliminate pitch & roll with up to 323 mm ground clearance.',
      },
      {
        id: 'def-co-3',
        frameOrTime: 4.5,
        unit: 'seconds',
        angleLabel: 'Rear',
        title: 'Quad-Exit Active Exhaust & 1,000 mm Wading',
        description: 'Bespoke rear valance with 20" forged alloys and 275/60 R20 all-terrain tyres.',
      },
    ],
    gallery: [
      { id: 'def-1', url: '/images/defender/poster.png', label: 'Front Studio', isCover: true },
      { id: 'def-2', url: '/images/defender/frames/frame_001.webp', label: 'Profile', isCover: false },
    ],
    accentColor: '#ff1379',
    metrics: [
      { label: 'HORSEPOWER', value: '626 HP', sub: '635 PS' },
      { label: '0–100 KM/H', value: '~4.0s', sub: 'ACCELERATION' },
      { label: 'PEAK TORQUE', value: '750 Nm', sub: '1,800–5,855 RPM' },
      { label: 'TOP SPEED', value: '210 km/h', sub: 'MAX VELOCITY' },
    ],
    specCategories: [
      {
        id: 'powertrain',
        name: 'ENGINE & PERFORMANCE',
        specs: [
          { label: 'ENGINE TYPE', value: '4.4L Twin-Turbo Mild Hybrid V8 (MHEV, BMW-sourced)', verified: true },
          { label: 'DISPLACEMENT', value: '4,395 cc', verified: true },
          { label: 'MAX POWER', value: '626 hp (635 PS) @ 5,855 – 7,000 rpm', verified: true },
          { label: 'MAX TORQUE', value: '750 Nm @ 1,800 – 5,855 rpm', verified: true },
          { label: 'TRANSMISSION', value: '8-Speed Automatic with Paddle Shifters', verified: true },
          { label: 'DRIVETRAIN', value: 'Intelligent AWD with Electronic Active Differential', verified: true },
          { label: 'ACCELERATION (0–100)', value: '~4.0 seconds', verified: true },
          { label: 'TOP SPEED', value: '210 km/h', verified: true },
        ],
      },
      {
        id: 'chassis',
        name: 'DYNAMICS & OFF-ROAD',
        specs: [
          { label: 'SUSPENSION', value: '6D Dynamics hydraulic interlinked air suspension', verified: true },
          { label: 'TERRAIN SYSTEM', value: 'Terrain Response 2 with dedicated OCTA / Dynamic modes', verified: true },
          { label: 'GROUND CLEARANCE', value: 'Up to 323 mm (with 6D Dynamics)', verified: true },
          { label: 'WATER WADING DEPTH', value: 'Up to 1,000 mm', verified: true },
          { label: 'WHEELS & TYRES', value: '20" alloy wheels with custom 275/60 R20 all-terrain tyres', verified: true },
        ],
      },
      {
        id: 'dimensions',
        name: 'DIMENSIONS & CABIN',
        specs: [
          { label: 'EXTERIOR (L × W × H)', value: '5,003 mm × 2,105 mm × 1,995 mm', verified: true },
          { label: 'WHEELBASE', value: '3,023 mm', verified: true },
          { label: 'SEATING CAPACITY', value: '5 Seater', verified: true },
          { label: 'INFOTAINMENT', value: '13.1" HD Pivi Pro with Wireless Apple CarPlay & Android Auto', verified: true },
          { label: 'AUDIO SYSTEM', value: 'Meridian™ Surround Sound System', verified: true },
          { label: 'SEATING TECH', value: 'Body & Soul Seats with Semi-Aniline Leather & Kvadrat™ Trim', verified: true },
          { label: 'DRIVER AIDS', value: '3D Surround Camera, ClearSight Mirror, Adaptive Cruise', verified: true },
        ],
      },
    ],
    specifications: [
      { label: 'VEHICLE', value: 'Land Rover Defender OCTA (P635)', verified: true },
      { label: 'CATEGORY', value: 'High-Performance Luxury Off-Road SUV', verified: true },
      { label: 'BODY STYLE', value: 'SUV (5 Seater)', verified: true },
      { label: 'ENGINE', value: '4.4L Twin-Turbo Mild Hybrid V8 (4,395 cc)', verified: true },
      { label: 'POWER', value: '626 hp (635 PS) @ 5,855–7,000 rpm', verified: true },
      { label: 'TORQUE', value: '750 Nm @ 1,800–5,855 rpm', verified: true },
      { label: 'DRIVETRAIN', value: 'Intelligent AWD with Electronic Active Diff', verified: true },
      { label: 'TOP SPEED', value: '210 km/h (~4.0s 0–100 km/h)', verified: true },
    ],
    technicalHighlights: [
      'BMW-Sourced 4.4L Twin-Turbo V8 (626 HP)',
      'Revolutionary 6D Dynamics Air Suspension',
      'Dedicated OCTA Mode & 323 mm Ground Clearance',
      '1,000 mm Maximum Water Wading Capability',
      'Body and Soul Immersive Sound & Tactile Seats',
      'Custom 275/60 R20 Off-Road All-Terrain Package',
    ],
  }),
  buildShowcaseFields({
    id: 'urus',
    make: 'Lamborghini',
    model: 'Urus Performante',
    year: 2024,
    trim: '666 PS V8',
    filterCategory: 'Luxury SUV',
    price: 279000,
    stockNumber: 'NFS-URU-002',
    vin: 'ZHWUB6ZM1RLA24666',
    status: 'Available',
    featured: true,
    engine: '4.0L Twin-Turbocharged V8',
    horsepower: 657,
    torqueNm: 850,
    accelerationSec: 3.3,
    topSpeedKmh: 306,
    transmission: '8-Speed Automatic',
    drivetrain: 'AWD',
    fuelType: 'Petrol',
    mileage: '320 km',
    exteriorColor: 'Verde Mantis Pearl',
    interiorTrim: 'Nero Cosmus Alcantara with Q-Citura Stitching',
    name: 'LAMBORGHINI URUS',
    modelCode: '666 PS / V8',
    subtitle: 'HIGH-PERFORMANCE LUXURY SUPER SUV',
    category: 'High-Performance Luxury Super SUV',
    seatingCapacity: '5 Seater',
    description:
      'The benchmark of High-Performance Luxury Super SUVs. Powered by a 4.0-litre Twin-Turbocharged V8 generating 657 hp (666 PS) and 850 Nm of torque, the Lamborghini Urus merges super sports car dynamics with full-time all-wheel drive, active torque vectoring, rear-wheel steering, and adaptive air suspension with electronic active roll stabilization.',
    video: '/images/urus/urus-360.mp4',
    spinVideo: '/images/urus/urus-360.mp4',
    heroVideo: '/images/urus/urus-360.mp4',
    videoWebm: '/images/urus/urus-360.webm',
    image: '/images/urus/poster.png',
    specCallouts: [
      {
        id: 'uru-co-1',
        frameOrTime: 0.5,
        unit: 'seconds',
        angleLabel: 'Front',
        title: 'Carbon-Ceramic 10-Piston Braking',
        description: '440 mm front carbon-ceramic discs behind forged 22" / 23" Lamborghini wheels.',
      },
      {
        id: 'uru-co-2',
        frameOrTime: 2.5,
        unit: 'seconds',
        angleLabel: 'Side',
        title: '657 HP Twin-Turbo V8 & Rear Steering',
        description: '850 Nm torque with active torque vectoring and electromechanical roll control.',
      },
      {
        id: 'uru-co-3',
        frameOrTime: 4.5,
        unit: 'seconds',
        angleLabel: 'Rear',
        title: 'Akrapovič Titanium Exhaust & Aero Diffuser',
        description: '38% increased rear downforce in Performante aero trim.',
      },
    ],
    gallery: [
      { id: 'uru-1', url: '/images/urus/poster.png', label: 'Front Studio', isCover: true },
    ],
    accentColor: '#22c55e',
    metrics: [
      { label: 'MAX POWER', value: '657 HP', sub: '666 PS (UP TO 680+ HP)' },
      { label: '0–100 KM/H', value: '3.3–3.5s', sub: 'ACCELERATION' },
      { label: 'PEAK TORQUE', value: '850 Nm', sub: '2,300–4,500 RPM' },
      { label: 'TOP SPEED', value: '305–312 km/h', sub: 'MAX VELOCITY' },
    ],
    specCategories: [
      {
        id: 'powertrain',
        name: 'ENGINE & PERFORMANCE',
        specs: [
          { label: 'ENGINE TYPE', value: '4.0-litre Twin-Turbocharged V8 (Plug-in Hybrid SE / Pure V8 Performante/S)', verified: true },
          { label: 'DISPLACEMENT', value: '3,996 cc', verified: true },
          { label: 'MAX POWER', value: '657 hp (666 PS) up to 680+ hp (in SE hybrid models)', verified: true },
          { label: 'MAX TORQUE', value: '850 Nm @ 2,300 – 4,500 rpm', verified: true },
          { label: 'TRANSMISSION', value: '8-Speed Automatic with Torque Converter', verified: true },
          { label: 'DRIVETRAIN', value: 'Four-Wheel Drive (AWD) with active torque vectoring and rear-wheel steering', verified: true },
          { label: 'ACCELERATION (0–100)', value: '3.3 to 3.5 seconds', verified: true },
          { label: 'TOP SPEED', value: '305 km/h to 312 km/h', verified: true },
        ],
      },
      {
        id: 'chassis',
        name: 'CHASSIS & BRAKING',
        specs: [
          { label: 'SUSPENSION', value: 'Adaptive Air Suspension with electronic active roll stabilization', verified: true },
          { label: 'BRAKES', value: 'Carbon-ceramic brakes (Front: 10-piston calipers, Rear: 6-piston calipers)', verified: true },
          { label: 'DRIVE MODES', value: 'ANIMA selector (STRADA, SPORT, CORSA, NEVE) plus TERRA, SABBIA, and EGO', verified: true },
          { label: 'STEERING', value: 'Rear-Wheel Steering with electromechanical active roll control', verified: true },
          { label: 'DRIVETRAIN DYNAMICS', value: 'AWD with active torque vectoring & central Torsen differential', verified: true },
        ],
      },
      {
        id: 'dimensions',
        name: 'DIMENSIONS & CAPACITY',
        specs: [
          { label: 'LENGTH', value: '5,112 mm (Performante / S)', verified: true },
          { label: 'WIDTH', value: '2,018 mm (2,181 mm with mirrors)', verified: true },
          { label: 'HEIGHT', value: '1,638 mm', verified: true },
          { label: 'WHEELBASE', value: '3,003 mm', verified: true },
          { label: 'BOOT CAPACITY', value: '616 liters (expandable up to 1,596 liters)', verified: true },
          { label: 'KERB WEIGHT', value: '~2,150 kg (varies by variant)', verified: true },
          { label: 'SEATING CAPACITY', value: '5 Seater', verified: true },
        ],
      },
      {
        id: 'interior',
        name: 'INTERIOR & TECH',
        specs: [
          { label: 'INFOTAINMENT', value: 'Dual touchscreen setup (upper: navigation & info, lower: climate & comfort)', verified: true },
          { label: 'CONNECTIVITY', value: 'Wireless Apple CarPlay and Android Auto compatibility', verified: true },
          { label: 'AUDIO SYSTEM', value: 'Premium Bang & Olufsen 3D Advanced Sound System', verified: true },
          { label: 'SEATING', value: 'Alcantara or perforated leather sports seats with Q-citura stitching & crest embroidery', verified: true },
        ],
      },
    ],
    specifications: [
      { label: 'VEHICLE', value: 'Lamborghini Urus', verified: true },
      { label: 'CATEGORY', value: 'High-Performance Luxury Super SUV', verified: true },
      { label: 'BODY STYLE', value: 'Super SUV (5 Seater)', verified: true },
      { label: 'ENGINE', value: '4.0L Twin-Turbocharged V8 (3,996 cc)', verified: true },
      { label: 'POWER', value: '657 hp (666 PS) up to 680+ hp', verified: true },
      { label: 'TORQUE', value: '850 Nm @ 2,300–4,500 rpm', verified: true },
      { label: 'DRIVETRAIN', value: 'AWD with Active Torque Vectoring & Rear-Wheel Steering', verified: true },
      { label: 'TOP SPEED', value: '305–312 km/h (3.3–3.5s 0–100 km/h)', verified: true },
    ],
    technicalHighlights: [
      '4.0L Twin-Turbocharged V8 Engine (657 HP / 666 PS)',
      'Four-Wheel Drive with Active Torque Vectoring & 4-Wheel Steering',
      'Adaptive Air Suspension with Electronic Active Roll Stabilization',
      'Carbon-Ceramic Brakes (10-Piston Front / 6-Piston Rear Calipers)',
      'ANIMA Selector: STRADA, SPORT, CORSA, NEVE, TERRA, SABBIA, EGO',
      'Dual Touchscreens & Bang & Olufsen 3D Advanced Sound System',
    ],
  }),
  buildShowcaseFields({
    id: 'mclaren-720s',
    make: 'McLaren',
    model: '720S',
    year: 2023,
    trim: 'Performance Coupe',
    filterCategory: 'Supercar',
    price: 318000,
    stockNumber: 'NFS-MCL-003',
    vin: 'SBM14DCA8PW007205',
    status: 'Reserved',
    featured: true,
    engine: '4.0L Twin-Turbocharged V8 (M840T)',
    horsepower: 710,
    torqueNm: 770,
    accelerationSec: 2.9,
    topSpeedKmh: 341,
    transmission: '7-Speed Dual-Clutch SSG',
    drivetrain: 'RWD',
    fuelType: 'Petrol',
    mileage: '1,450 km',
    exteriorColor: 'Papaya Spark Metallic',
    interiorTrim: 'Jet Black Alcantara & Exposed Carbon',
    name: 'MCLAREN 720S',
    modelCode: 'PREDECESSOR TO 750S',
    subtitle: 'MID-ENGINE LUXURY SUPERCAR (COUPE & SPIDER)',
    category: 'Mid-Engine Luxury Supercar',
    seatingCapacity: '2 Seater',
    description:
      'The benchmark mid-engine luxury supercar and predecessor to the 750S (available in Coupe and Spider/Convertible body styles). Powered by a 4.0-litre Twin-Turbocharged V8 (M840T) unleashing 710 hp (720 PS) and 770 Nm within a Monocage II carbon-fibre monocoque, the 720S rockets from 0–100 km/h in 2.9 seconds with a 341 km/h (212 mph) top velocity.',
    video: '/images/mclaren/mclaren-360.mp4',
    spinVideo: '/images/mclaren/mclaren-360.mp4',
    heroVideo: '/images/mclaren/mclaren-360.mp4',
    videoWebm: '/images/mclaren/mclaren-360.webm',
    image: '/images/mclaren/poster.png',
    specCallouts: [
      {
        id: 'mcl-co-1',
        frameOrTime: 0.5,
        unit: 'seconds',
        angleLabel: 'Front',
        title: 'Eye-Socket Aero & Monocage II',
        description: 'Ultra-rigid carbon-fibre tub channeling airflow directly into side radiators.',
      },
      {
        id: 'mcl-co-2',
        frameOrTime: 2.5,
        unit: 'seconds',
        angleLabel: 'Side',
        title: 'Proactive Chassis Control II',
        description: 'Dihedral doors framing the 710 HP M840T 4.0L Twin-Turbo V8 mid-engine bay.',
      },
      {
        id: 'mcl-co-3',
        frameOrTime: 4.5,
        unit: 'seconds',
        angleLabel: 'Rear',
        title: 'Active Rear Airbrake Wing',
        description: 'Deploys under braking to halt from 200 km/h in 4.6 seconds.',
      },
    ],
    gallery: [
      { id: 'mcl-1', url: '/images/mclaren/poster.png', label: 'Front Studio', isCover: true },
    ],
    accentColor: '#ff8000',
    metrics: [
      { label: 'MAX POWER', value: '710 HP', sub: '720 PS @ 7,500 RPM' },
      { label: '0–100 KM/H', value: '2.9s', sub: 'ACCELERATION' },
      { label: 'PEAK TORQUE', value: '770 Nm', sub: '@ 5,500 RPM' },
      { label: 'TOP SPEED', value: '341 km/h', sub: '212 MPH MAX' },
    ],
    specCategories: [
      {
        id: 'powertrain',
        name: 'ENGINE & PERFORMANCE',
        specs: [
          { label: 'ENGINE TYPE', value: '4.0-litre Twin-Turbocharged V8 (M840T)', verified: true },
          { label: 'MAX POWER', value: '710 hp (720 PS) @ 7,500 rpm', verified: true },
          { label: 'MAX TORQUE', value: '770 Nm @ 5,500 rpm', verified: true },
          { label: 'TRANSMISSION', value: '7-Speed Dual-Clutch Transmission (SSG) with paddle shifters', verified: true },
          { label: 'DRIVETRAIN', value: 'Rear-Wheel Drive (RWD)', verified: true },
          { label: 'ACCELERATION (0–100 KM/H)', value: '2.9 seconds', verified: true },
          { label: 'TOP SPEED', value: '341 km/h (212 mph)', verified: true },
        ],
      },
      {
        id: 'chassis',
        name: 'CHASSIS, BODY & SUSPENSION',
        specs: [
          { label: 'CHASSIS', value: 'Monocage II carbon-fibre monocoque (extremely lightweight and rigid structure)', verified: true },
          { label: 'SUSPENSION', value: 'Proactive Chassis Control II (PCC II) hydraulic suspension with Comfort, Sport, and Track modes', verified: true },
          { label: 'BRAKES', value: 'Carbon-ceramic brakes with lightweight aluminium calipers (stopping from 200 km/h to 0 in just 4.6 seconds)', verified: true },
          { label: 'AERODYNAMICS', value: 'Active rear wing that doubles as an airbrake under heavy deceleration', verified: true },
          { label: 'BODY STYLES', value: 'Available in Coupe and Spider/Convertible body styles', verified: true },
        ],
      },
      {
        id: 'dimensions',
        name: 'DIMENSIONS & WEIGHT',
        specs: [
          { label: 'LENGTH', value: '4,543 mm', verified: true },
          { label: 'WIDTH', value: '2,161 mm (with mirrors)', verified: true },
          { label: 'HEIGHT', value: '1,196 mm', verified: true },
          { label: 'WHEELBASE', value: '2,670 mm', verified: true },
          { label: 'DRY WEIGHT', value: '1,283 kg (Coupe)', verified: true },
          { label: 'SEATING CAPACITY', value: '2 Seater', verified: true },
        ],
      },
      {
        id: 'interior',
        name: 'INTERIOR & TECHNOLOGY',
        specs: [
          { label: 'INFOTAINMENT', value: 'Central portrait touchscreen featuring McLaren Infotainment System (MIS)', verified: true },
          { label: 'DRIVER DISPLAY', value: 'Folding Driver Display (switches between full info and a slim track-focused screen)', verified: true },
          { label: 'MATERIAL & FINISHES', value: 'Premium leather, Alcantara trim, and exposed carbon-fibre accents throughout the cabin', verified: true },
          { label: 'SEATING CAPACITY', value: '2 Seater with tailored sports contouring', verified: true },
        ],
      },
    ],
    specifications: [
      { label: 'VEHICLE', value: 'McLaren 720S (Predecessor to the 750S)', verified: true },
      { label: 'CATEGORY', value: 'Mid-Engine Luxury Supercar', verified: true },
      { label: 'BODY STYLES', value: 'Coupe & Spider/Convertible', verified: true },
      { label: 'ENGINE', value: '4.0-litre Twin-Turbocharged V8 (M840T)', verified: true },
      { label: 'POWER', value: '710 hp (720 PS) @ 7,500 rpm', verified: true },
      { label: 'TORQUE', value: '770 Nm @ 5,500 rpm', verified: true },
      { label: 'DRIVETRAIN', value: 'Rear-Wheel Drive (RWD) • 7-Speed SSG', verified: true },
      { label: 'TOP SPEED', value: '341 km/h (212 mph) • 2.9s 0–100 km/h', verified: true },
    ],
    technicalHighlights: [
      '4.0-litre Twin-Turbocharged V8 (M840T) — 710 HP / 720 PS',
      'Monocage II Carbon-Fibre Monocoque Structure',
      'Proactive Chassis Control II (PCC II) Hydraulic Suspension',
      'Carbon-Ceramic Brakes (200 to 0 km/h in 4.6 Seconds)',
      'Active Rear Wing Airbrake Deceleration System',
      'Folding Driver Display (Full Info & Slim Track Screen)',
    ],
  }),
  buildShowcaseFields({
    id: 'laferrari',
    make: 'Ferrari',
    model: 'LaFerrari',
    year: 2016,
    trim: 'F150 HY-KERS',
    filterCategory: 'Hypercar',
    price: 3850000,
    stockNumber: 'NFS-FER-004',
    vin: 'ZFF76ZFA5G0210150',
    status: 'Available',
    featured: true,
    engine: '6.3L Naturally Aspirated V12 + 120 kW HY-KERS',
    horsepower: 950,
    torqueNm: 900,
    accelerationSec: 2.6,
    topSpeedKmh: 352,
    transmission: '7-Speed Dual-Clutch (DCT)',
    drivetrain: 'RWD',
    fuelType: 'Hybrid',
    mileage: '890 km',
    exteriorColor: 'Rosso Corsa / Gloss Carbon Roof',
    interiorTrim: 'Cuoio & Nero Leather / T800 Carbon',
    name: 'FERRARI LAFERRARI',
    modelCode: 'PROJECT NAME: F150',
    subtitle: 'LIMITED-PRODUCTION FLAGSHIP HYBRID HYPERCAR',
    category: 'Limited-Production Flagship Hybrid Hypercar',
    seatingCapacity: '2 Seater',
    description:
      "LaFerrari (Project name: F150) is Maranello's limited-production flagship hybrid hypercar, available in Coupe and Aperta/Targa top variants. Powered by the revolutionary HY-KERS hybrid system combining a 6.3-litre (6,262 cc) Naturally Aspirated 65° V12 (F140 FE) with a 120 kW electric motor derived from F1 KERS technology, it unleashes a combined maximum 950 hp (963 PS / 708 kW) @ 9,000 rpm and 900 Nm (664 lb-ft) through a 7-Speed Dual-Clutch Automatic (DCT).",
    video: '/images/laferrari/laferrari-360.mp4',
    spinVideo: '/images/laferrari/laferrari-360.mp4',
    heroVideo: '/images/laferrari/laferrari-360.mp4',
    videoWebm: '/images/laferrari/laferrari-360.webm',
    image: '/images/laferrari/poster.png',
    specCallouts: [
      {
        id: 'fer-co-1',
        frameOrTime: 0.5,
        unit: 'seconds',
        angleLabel: 'Front',
        title: 'Active Front Diffuser & F1 Nose',
        description: 'Telemetry-driven active aero flaps optimizing front-axle downforce.',
      },
      {
        id: 'fer-co-2',
        frameOrTime: 2.5,
        unit: 'seconds',
        angleLabel: 'Engine',
        title: '6.3L V12 + 120 kW HY-KERS',
        description: 'Combined 950 HP @ 9,000 RPM paired with T800/M46J F1 carbon monocoque.',
      },
      {
        id: 'fer-co-3',
        frameOrTime: 4.5,
        unit: 'seconds',
        angleLabel: 'Rear',
        title: 'Deployable Rear Wing & Brembo CCM',
        description: '398 mm front / 380 mm rear carbon-ceramic rotors with rear aero extractor.',
      },
    ],
    gallery: [
      { id: 'fer-1', url: '/images/laferrari/poster.png', label: 'Front Studio', isCover: true },
    ],
    accentColor: '#ff2800',
    metrics: [
      { label: 'COMBINED POWER', value: '950 HP', sub: '963 PS / 708 kW @ 9,000 RPM' },
      { label: '0–100 KM/H', value: '< 3.0s', sub: 'APPROX. 2.4 - 2.6s (0–62 MPH)' },
      { label: 'COMBINED TORQUE', value: '900 Nm', sub: '664 LB-FT (HY-KERS)' },
      { label: 'TOP SPEED', value: '>350 km/h', sub: 'OVER 217+ MPH' },
    ],
    specCategories: [
      {
        id: 'powertrain',
        name: 'ENGINE & PERFORMANCE (HY-KERS HYBRID SYSTEM)',
        specs: [
          { label: 'INTERNAL COMBUSTION ENGINE', value: '6.3-litre (6,262 cc) Naturally Aspirated 65° V12 (F140 FE)', verified: true },
          { label: 'ELECTRIC MOTOR', value: '120 kW electric motor derived from F1 KERS technology (adds instant torque and power)', verified: true },
          { label: 'COMBINED MAXIMUM POWER', value: '950 hp (963 PS / 708 kW) @ 9,000 rpm', verified: true },
          { label: 'COMBINED MAXIMUM TORQUE', value: '900 Nm (664 lb-ft)', verified: true },
          { label: 'TRANSMISSION', value: '7-Speed Dual-Clutch Automatic (DCT)', verified: true },
          { label: 'DRIVETRAIN', value: 'Rear-Wheel Drive (RWD)', verified: true },
          { label: 'ACCELERATION (0–100 KM/H / 0–62 MPH)', value: '< 3.0 seconds (approx. 2.4 - 2.6 seconds)', verified: true },
          { label: 'TOP SPEED', value: 'Over 350 km/h (217+ mph)', verified: true },
        ],
      },
      {
        id: 'chassis',
        name: 'CHASSIS, SUSPENSION & AERODYNAMICS',
        specs: [
          { label: 'CHASSIS', value: 'Hand-crafted carbon-fibre monocoque utilizing multiple types of F1-grade carbon fiber (T800 and M46J)', verified: true },
          { label: 'SUSPENSION', value: 'Independent front double wishbones and rear multi-link setup with magnetorheological damping (SCM-E Frs)', verified: true },
          { label: 'BRAKES', value: 'Brembo carbon-ceramic matrix brakes (Front: 398 mm, Rear: 380 mm)', verified: true },
          { label: 'ACTIVE AERODYNAMICS', value: 'Integrated moveable aerodynamic elements (front diffusers, underbody guide vanes, and rear wing) controlled dynamically based on vehicle telemetry', verified: true },
          { label: 'BODY VARIANTS', value: 'Available in Coupe and Aperta/Targa top variants', verified: true },
        ],
      },
      {
        id: 'dimensions',
        name: 'DIMENSIONS & WEIGHT',
        specs: [
          { label: 'LENGTH', value: '4,702 mm', verified: true },
          { label: 'WIDTH', value: '1,992 mm', verified: true },
          { label: 'HEIGHT', value: '1,116 mm', verified: true },
          { label: 'WHEELBASE', value: '2,650 mm', verified: true },
          { label: 'KERB WEIGHT', value: '1,585 kg', verified: true },
          { label: 'WEIGHT DISTRIBUTION', value: '41% Front / 59% Rear', verified: true },
          { label: 'SEATING CAPACITY', value: '2 Seater', verified: true },
        ],
      },
      {
        id: 'overview',
        name: 'OVERVIEW & COCKPIT',
        specs: [
          { label: 'MODEL', value: 'LaFerrari (Project name: F150)', verified: true },
          { label: 'VEHICLE CATEGORY', value: 'Limited-Production Flagship Hybrid Hypercar (Available in Coupe and Aperta/Targa top variants)', verified: true },
          { label: 'SEATING CAPACITY', value: '2 Seater', verified: true },
          { label: 'COCKPIT ERGONOMICS', value: 'Fixed bespoke bucket seats tailored to chassis with fully adjustable pedal box', verified: true },
          { label: 'STEERING SYSTEM', value: 'F1-style multi-function steering wheel with integrated Manettino drive selector', verified: true },
          { label: 'MATERIALS & FINISHES', value: 'Full exposed carbon-fibre structure, Italian leather & Alcantara upholstery', verified: true },
        ],
      },
    ],
    specifications: [
      { label: 'MODEL', value: 'LaFerrari (Project name: F150)', verified: true },
      { label: 'CATEGORY', value: 'Limited-Production Flagship Hybrid Hypercar', verified: true },
      { label: 'BODY VARIANTS', value: 'Coupe and Aperta/Targa top variants', verified: true },
      { label: 'SEATING CAPACITY', value: '2 Seater', verified: true },
      { label: 'ENGINE', value: '6.3-litre (6,262 cc) Naturally Aspirated 65° V12 (F140 FE)', verified: true },
      { label: 'ELECTRIC MOTOR', value: '120 kW electric motor derived from F1 KERS technology', verified: true },
      { label: 'COMBINED POWER', value: '950 hp (963 PS / 708 kW) @ 9,000 rpm', verified: true },
      { label: 'COMBINED TORQUE', value: '900 Nm (664 lb-ft)', verified: true },
      { label: 'TRANSMISSION', value: '7-Speed Dual-Clutch Automatic (DCT) • RWD', verified: true },
      { label: 'ACCELERATION', value: '< 3.0 seconds (approx. 2.4 - 2.6 seconds) 0–100 km/h', verified: true },
      { label: 'TOP SPEED', value: 'Over 350 km/h (217+ mph)', verified: true },
      { label: 'KERB WEIGHT', value: '1,585 kg (41% Front / 59% Rear)', verified: true },
    ],
    technicalHighlights: [
      '6.3-litre (6,262 cc) Naturally Aspirated 65° V12 (F140 FE)',
      '120 kW F1 KERS Electric Motor (Instant Torque & Power)',
      'Combined 950 HP (963 PS / 708 kW) @ 9,000 RPM & 900 Nm (664 lb-ft)',
      'Hand-Crafted F1 Carbon Monocoque (T800 and M46J Carbon)',
      'Brembo Carbon-Ceramic Matrix Brakes (398 mm Front / 380 mm Rear)',
      'Dynamic Active Aerodynamics: Front Diffusers, Vanes & Rear Wing',
    ],
  }),
];

export const seedLeads = [
  {
    id: 'lead-seed-1',
    type: 'Test Drive',
    vehicleId: 'defender-octa',
    vehicleName: '2025 Land Rover Defender OCTA',
    stockNumber: 'NFS-DEF-001',
    customerName: 'Marcus Vance',
    email: 'marcus.vance@apexmotors.io',
    phone: '+1 (310) 555-0194',
    preferredDate: '2026-12-18',
    preferredTime: '14:00',
    notes: 'Interested in testing 6D Dynamics mode on track/off-road loop.',
    status: 'New',
    createdAt: '2026-12-11T15:30:00.000Z',
  },
  {
    id: 'lead-seed-2',
    type: 'Reservation',
    vehicleId: 'mclaren-720s',
    vehicleName: '2023 McLaren 720S',
    stockNumber: 'NFS-MCL-003',
    customerName: 'Elena Rostova',
    email: 'elena@rostovacapital.com',
    phone: '+44 7700 900412',
    notes: 'Requesting wire instructions for refundable concierge hold.',
    status: 'Contacted',
    createdAt: '2026-12-10T11:15:00.000Z',
  },
];

// Backward-compatible named exports
export const carCollection = seedVehicles;
export const getCarById = (id) =>
  seedVehicles.find((car) => car.id === id) || seedVehicles[0];
export const activeCar = seedVehicles[0];
export const defenderCar = seedVehicles[0];
export const urusCar = seedVehicles[1];
export const mclarenCar = seedVehicles[2];
export const laFerrariCar = seedVehicles[3];
