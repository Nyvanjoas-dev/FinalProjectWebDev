// ============================================================================
// EMFBAI — local data
// ----------------------------------------------------------------------------
// The app copies this data into React state. Changes are kept until the page is refreshed.
// Passwords and identity numbers below are test values only.
// ============================================================================

const NOW = Date.now();
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const daysAgo = (days, hours = 0) => new Date(NOW - days * DAY - hours * HOUR).toISOString();
const hoursAgo = (hours) => new Date(NOW - hours * HOUR).toISOString();

const TEST_PASSWORD = 'emfbai123';

// ----------------------------------------------------------------------------
// USERS — role is BUYER, SELLER or ADMIN; disabled is a simple Boolean.
// Last name, identity number, city and neighborhood live only in sellerApplications.
// ----------------------------------------------------------------------------
const users = [
  { id: 'u-admin', firstName: 'Nadia', email: 'admin@emfbai.test', password: TEST_PASSWORD, role: 'ADMIN', disabled: false, joinedAt: daysAgo(520) },
  { id: 'u-karim', firstName: 'Karim', email: 'karim@emfbai.test', password: TEST_PASSWORD, role: 'SELLER', disabled: false, joinedAt: daysAgo(310) },
  { id: 'u-layla', firstName: 'Layla', email: 'layla@emfbai.test', password: TEST_PASSWORD, role: 'SELLER', disabled: false, joinedAt: daysAgo(260) },
  { id: 'u-omar', firstName: 'Omar', email: 'omar@emfbai.test', password: TEST_PASSWORD, role: 'SELLER', disabled: false, joinedAt: daysAgo(190) },
  { id: 'u-rami', firstName: 'Rami', email: 'rami@emfbai.test', password: TEST_PASSWORD, role: 'SELLER', disabled: false, joinedAt: daysAgo(140) },
  { id: 'u-zeina', firstName: 'Zeina', email: 'zeina@emfbai.test', password: TEST_PASSWORD, role: 'SELLER', disabled: false, joinedAt: daysAgo(50) },
  { id: 'u-hiba', firstName: 'Hiba', email: 'hiba@emfbai.test', password: TEST_PASSWORD, role: 'SELLER', disabled: true, joinedAt: daysAgo(220) },
  { id: 'u-sara', firstName: 'Sara', email: 'sara@emfbai.test', password: TEST_PASSWORD, role: 'BUYER', disabled: false, joinedAt: daysAgo(95) },
  { id: 'u-maya', firstName: 'Maya', email: 'maya@emfbai.test', password: TEST_PASSWORD, role: 'BUYER', disabled: false, joinedAt: daysAgo(60) },
  { id: 'u-jad', firstName: 'Jad', email: 'jad@emfbai.test', password: TEST_PASSWORD, role: 'BUYER', disabled: false, joinedAt: daysAgo(45) },
  { id: 'u-nour', firstName: 'Nour', email: 'nour@emfbai.test', password: TEST_PASSWORD, role: 'BUYER', disabled: false, joinedAt: daysAgo(30) },
  { id: 'u-ziad', firstName: 'Ziad', email: 'ziad@emfbai.test', password: TEST_PASSWORD, role: 'BUYER', disabled: false, joinedAt: daysAgo(20) },
  { id: 'u-tarek', firstName: 'Tarek', email: 'tarek@emfbai.test', password: TEST_PASSWORD, role: 'BUYER', disabled: true, joinedAt: daysAgo(70) },
];

// ----------------------------------------------------------------------------
// SELLER APPLICATIONS — private verification data.
// ----------------------------------------------------------------------------
const sellerApplications = [
  {
    id: 'sa-karim', userId: 'u-karim', lastName: 'Mansour', identityNumber: 'NID-000-318472',
    city: 'Beirut', neighborhood: 'Hamra', status: 'APPROVED', submittedAt: daysAgo(310),
    reviewedAt: daysAgo(308), reviewedBy: 'u-admin', reviewNote: '',
  },
  {
    id: 'sa-layla', userId: 'u-layla', lastName: 'Khoury', identityNumber: 'NID-000-572904',
    city: 'Beirut', neighborhood: 'Mar Mikhael', status: 'APPROVED', submittedAt: daysAgo(260),
    reviewedAt: daysAgo(258), reviewedBy: 'u-admin', reviewNote: '',
  },
  {
    id: 'sa-omar', userId: 'u-omar', lastName: 'Saab', identityNumber: 'NID-000-640118',
    city: 'Jounieh', neighborhood: 'Sarba', status: 'APPROVED', submittedAt: daysAgo(190),
    reviewedAt: daysAgo(188), reviewedBy: 'u-admin', reviewNote: '',
  },
  {
    id: 'sa-rami', userId: 'u-rami', lastName: 'Nassar', identityNumber: 'NID-000-795230',
    city: 'Tripoli', neighborhood: 'Mina', status: 'APPROVED', submittedAt: daysAgo(140),
    reviewedAt: daysAgo(139), reviewedBy: 'u-admin', reviewNote: '',
  },
  {
    id: 'sa-hiba', userId: 'u-hiba', lastName: 'Tawk', identityNumber: 'NID-000-204861',
    city: 'Beirut', neighborhood: 'Achrafieh', status: 'APPROVED', submittedAt: daysAgo(220),
    reviewedAt: daysAgo(218), reviewedBy: 'u-admin', reviewNote: '',
  },
  {
    id: 'sa-zeina', userId: 'u-zeina', lastName: 'Salameh', identityNumber: 'NID-000-883417',
    city: 'Beirut', neighborhood: 'Achrafieh', status: 'APPROVED', submittedAt: daysAgo(50),
    reviewedAt: daysAgo(48), reviewedBy: 'u-admin', reviewNote: '',
  },
  {
    id: 'sa-maya', userId: 'u-maya', lastName: 'Chidiac', identityNumber: 'NID-000-913562',
    city: 'Byblos', neighborhood: 'Old Souk', status: 'PENDING', submittedAt: daysAgo(1, 4),
    reviewedAt: null, reviewedBy: null, reviewNote: '',
  },
  {
    id: 'sa-nour', userId: 'u-nour', lastName: 'Fares', identityNumber: 'NID-000-447091',
    city: 'Batroun', neighborhood: 'Old Town', status: 'PENDING', submittedAt: hoursAgo(20),
    reviewedAt: null, reviewedBy: null, reviewNote: '',
  },
  {
    id: 'sa-jad', userId: 'u-jad', lastName: 'Rizk', identityNumber: 'NID-000-128754',
    city: 'Zahle', neighborhood: 'Midan', status: 'REJECTED', submittedAt: daysAgo(12),
    reviewedAt: daysAgo(10), reviewedBy: 'u-admin',
    reviewNote: 'The identity document number could not be verified. Please check the number and apply again.',
  },
];

// ----------------------------------------------------------------------------
// ITEMS — one unified collection for OBJECT and SERVICE items.
// status: ACTIVE | SOLD | UNAVAILABLE
// adminDisabled hides an item from the public without changing its seller status.
// ----------------------------------------------------------------------------
const items = [
  {
    id: 'l-iphone13', title: 'iPhone 13 128GB — Midnight', type: 'OBJECT',
    categoryId: 'cat-technology', price: 420, priceType: 'FIXED', condition: 'USED',
    sellerId: 'u-karim', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(2, 3),
    description:
      'Good condition iPhone 13 with 87% battery health. There is a small scratch on the back, the screen is flawless. Comes with a charging cable and a clear case.',
  },
  {
    id: 'l-macbook', title: 'MacBook Air M1 (2020) 8GB / 256GB', type: 'OBJECT',
    categoryId: 'cat-technology', price: 650, priceType: 'FIXED', condition: 'USED',
    sellerId: 'u-karim', status: 'SOLD', adminDisabled: false, createdAt: daysAgo(6),
    description:
      'MacBook Air M1 with 8GB RAM and a 256GB SSD. Light wear on the lid, while the screen and keyboard are clean. Original charger included.',
  },
  {
    id: 'l-headphones', title: 'Sony WH-1000XM4 Headphones', type: 'OBJECT',
    categoryId: 'cat-technology', price: 180, priceType: 'FIXED', condition: 'USED',
    sellerId: 'u-karim', status: 'SOLD', adminDisabled: false, createdAt: daysAgo(18),
    description:
      'Great headphones, battery still lasts about a day. Case included.',
  },
  {
    id: 'l-speaker', title: 'JBL Flip 5 Bluetooth Speaker', type: 'OBJECT',
    categoryId: 'cat-technology', price: 55, priceType: 'FIXED', condition: 'USED',
    sellerId: 'u-karim', status: 'UNAVAILABLE', adminDisabled: false, createdAt: daysAgo(25),
    description:
      'Portable Bluetooth speaker with clear sound and good battery life. A few small scuffs on the rubber casing. Charging cable included.',
  },
  {
    id: 'l-jacket', title: "Levi's Denim Jacket — Size M", type: 'OBJECT',
    categoryId: 'cat-others', price: 35, priceType: 'FIXED', condition: 'USED',
    sellerId: 'u-layla', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(4),
    description:
      'Barely worn, no stains. Size M.',
  },
  {
    id: 'l-coat', title: 'Wool Blend Winter Coat — Size L', type: 'OBJECT',
    categoryId: 'cat-others', price: 48, priceType: 'FIXED', condition: 'USED',
    sellerId: 'u-omar', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(9),
    description:
      'Warm wool-blend coat in size L. Gentle fading around the cuffs, with no tears or missing buttons.',
  },
  {
    id: 'l-coffee-table', title: 'Solid Oak Coffee Table', type: 'OBJECT',
    categoryId: 'cat-furniture', price: 140, priceType: 'FIXED', condition: 'USED',
    sellerId: 'u-omar', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(3, 5),
    description:
      'Solid oak coffee table, 110 cm by 60 cm, about eight years old but well maintained. There is one small mark on the lower shelf. Sturdy and heavy — you will need a car or van to pick it up.',
  },
  {
    id: 'l-desk', title: 'IKEA Study Desk with Drawer', type: 'OBJECT',
    categoryId: 'cat-furniture', price: 65, priceType: 'FIXED', condition: 'USED',
    sellerId: 'u-omar', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(7),
    description:
      'Easy to take apart. A few scratches on top.',
  },
  {
    id: 'l-chair', title: 'Ergonomic Mesh Office Chair', type: 'OBJECT',
    categoryId: 'cat-furniture', price: 85, priceType: 'FIXED', condition: 'USED',
    sellerId: 'u-omar', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(12),
    description:
      'Adjustable mesh office chair with armrests. Comfortable for long work sessions, with a few marks on the base.',
  },
  {
    id: 'l-books', title: 'Introduction to Algorithms & Clean Code Bundle', type: 'OBJECT',
    categoryId: 'cat-literature', price: 28, priceType: 'FIXED', condition: 'USED',
    sellerId: 'u-rami', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(5),
    description:
      'Two books, some highlighting but in good shape.',
  },
  {
    id: 'l-keyboard', title: 'Keychron K2 Mechanical Keyboard (New)', type: 'OBJECT',
    categoryId: 'cat-technology', price: 75, priceType: 'FIXED', condition: 'NEW',
    sellerId: 'u-rami', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(11),
    description:
      'Sealed, bought two by mistake.',
  },
  {
    id: 'l-handbag', title: 'Designer Replica Handbag', type: 'OBJECT',
    categoryId: 'cat-others', price: 60, priceType: 'FIXED', condition: 'NEW',
    sellerId: 'u-hiba', status: 'UNAVAILABLE', adminDisabled: true, createdAt: daysAgo(17),
    description:
      'Structured everyday handbag in dark brown. Clean inside, with light wear on the corners and one small mark near the zip.',
  },
  {
    id: 'l-logo', title: 'Logo & Brand Identity Design', type: 'SERVICE',
    categoryId: 'cat-services', price: 120, priceType: 'FIXED', condition: null,
    sellerId: 'u-layla', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(1, 6),
    description:
      'A complete starter identity for small businesses: two logo concepts, two revision rounds, colour palette, typography choices and final files (PNG, SVG and PDF). Typical delivery time is one week.',
  },
  {
    id: 'l-social', title: 'Social Media Post Pack (10 Posts)', type: 'SERVICE',
    categoryId: 'cat-services', price: 90, priceType: 'FIXED', condition: null,
    sellerId: 'u-layla', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(8),
    description:
      'Ten on-brand social media posts with captions and a simple content plan. I start by reviewing your profile and agreeing on the visual direction.',
  },
  {
    id: 'l-photography', title: 'Event & Portrait Photography', type: 'SERVICE',
    categoryId: 'cat-services', price: 35, priceType: 'HOURLY', condition: null,
    sellerId: 'u-layla', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(3, 1),
    description:
      'Hourly rate, basic retouching included.',
  },
  {
    id: 'l-product-photo', title: 'Product Photo Shoot for Online Shops', type: 'SERVICE',
    categoryId: 'cat-services', price: null, priceType: 'QUOTE', condition: null,
    sellerId: 'u-layla', status: 'SOLD', adminDisabled: false, createdAt: daysAgo(23),
    description:
      'A half-day product photography session for small online shops, including basic retouching and web-ready image files. Share your product list for a quote.',
  },
  {
    id: 'l-webapp', title: 'Custom Web Application Development', type: 'SERVICE',
    categoryId: 'cat-services', price: 30, priceType: 'HOURLY', condition: null,
    sellerId: 'u-rami', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(2, 8),
    description:
      'React and Node.js projects. Hourly, scope agreed first.',
  },
  {
    id: 'l-react-tutoring', title: 'React Tutoring for Beginners', type: 'SERVICE',
    categoryId: 'cat-services', price: 15, priceType: 'HOURLY', condition: null,
    sellerId: 'u-rami', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(10),
    description:
      'One-to-one React tutoring for beginners. We can work through components, hooks, forms and a small practice project at your pace.',
  },
  {
    id: 'l-math-tutoring', title: 'Mathematics Tutoring — Grade 10 to 12', type: 'SERVICE',
    categoryId: 'cat-services', price: 18, priceType: 'HOURLY', condition: null,
    sellerId: 'u-omar', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(13),
    description:
      'Algebra and calculus, online.',
  },
  {
    id: 'l-laptop-repair', title: 'Laptop Diagnostics & Repair', type: 'SERVICE',
    categoryId: 'cat-services', price: null, priceType: 'QUOTE', condition: null,
    sellerId: 'u-karim', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(14),
    description:
      'Laptop diagnostics, cleaning and common hardware repairs. Tell me the brand and the problem to receive an estimate before any work begins.',
  },
  {
    id: 'l-assignment', title: 'University Assignment Writing Service', type: 'SERVICE',
    categoryId: 'cat-services', price: 45, priceType: 'FIXED', condition: null,
    sellerId: 'u-zeina', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(2, 10),
    description:
      'Help with assignment planning, research guidance, structuring and proofreading. Share the brief and deadline so we can confirm the scope.',
  },
  {
    id: 'l-lenovo-loq', title: 'Lenovo LOQ 15', type: 'OBJECT',
    categoryId: 'cat-technology', price: 850, priceType: 'FIXED', condition: 'USED',
    sellerId: 'u-karim', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(1, 2),
    description: 'Good condition, always used with a cooling pad. Charger included.',
  },
  {
    id: 'l-razer-viper', title: 'Razer Viper V3 Pro SE', type: 'OBJECT',
    categoryId: 'cat-technology', price: 160, priceType: 'FIXED', condition: 'NEW',
    sellerId: 'u-rami', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(2, 1),
    description: 'Brand new, sealed. Bought two by mistake.',
  },
  {
    id: 'l-valorant-coach', title: 'Valorant Coach', type: 'SERVICE',
    categoryId: 'cat-services', price: 20, priceType: 'HOURLY', condition: null,
    sellerId: 'u-rami', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(3, 2),
    description: '1 hour sessions. Diamond rank and above, VOD analysis available.',
  },
  {
    id: 'l-lol-coach', title: 'League of Legends Coach', type: 'SERVICE',
    categoryId: 'cat-services', price: 18, priceType: 'HOURLY', condition: null,
    sellerId: 'u-rami', status: 'ACTIVE', adminDisabled: false, createdAt: daysAgo(4, 1),
    description: 'ADC and bot-lane coaching. EUW or MENA.',
  },
];

// ----------------------------------------------------------------------------
// CONVERSATIONS & MESSAGES
// ----------------------------------------------------------------------------
const conversations = [
  { id: 'c-1', itemId: 'l-iphone13', buyerId: 'u-sara', sellerId: 'u-karim', createdAt: daysAgo(1, 8), lastActivityAt: daysAgo(1, 3) },
  { id: 'c-2', itemId: 'l-headphones', buyerId: 'u-sara', sellerId: 'u-karim', createdAt: daysAgo(17, 2), lastActivityAt: daysAgo(14, 4) },
  { id: 'c-3', itemId: 'l-logo', buyerId: 'u-maya', sellerId: 'u-layla', createdAt: daysAgo(2, 6), lastActivityAt: daysAgo(1, 5) },
  { id: 'c-4', itemId: 'l-iphone13', buyerId: 'u-nour', sellerId: 'u-karim', createdAt: daysAgo(1, 3), lastActivityAt: daysAgo(1, 2) },
  { id: 'c-5', itemId: 'l-desk', buyerId: 'u-maya', sellerId: 'u-omar', createdAt: daysAgo(2, 2), lastActivityAt: daysAgo(2, 1) },
  { id: 'c-6', itemId: 'l-coffee-table', buyerId: 'u-jad', sellerId: 'u-omar', createdAt: daysAgo(3, 4), lastActivityAt: daysAgo(2, 5) },
  { id: 'c-7', itemId: 'l-product-photo', buyerId: 'u-maya', sellerId: 'u-layla', createdAt: daysAgo(22, 3), lastActivityAt: daysAgo(19, 4) },
  { id: 'c-8', itemId: 'l-macbook', buyerId: 'u-nour', sellerId: 'u-karim', createdAt: daysAgo(4, 5), lastActivityAt: daysAgo(3, 2) },
];

const messages = [
  { id: 'm-101', conversationId: 'c-1', senderId: 'u-sara', text: 'Hi Karim, is the iPhone 13 still available? I can meet in Hamra.', createdAt: daysAgo(1, 8), readBy: ['u-sara', 'u-karim'] },
  { id: 'm-102', conversationId: 'c-1', senderId: 'u-karim', text: 'Hi Sara, yes it is still available. You are welcome to inspect it before deciding.', createdAt: daysAgo(1, 7), readBy: ['u-karim', 'u-sara'] },
  { id: 'm-103', conversationId: 'c-1', senderId: 'u-karim', text: 'I can meet near AUB this week. Let me know what you think of the offer.', createdAt: daysAgo(1, 3), readBy: ['u-karim'] },

  { id: 'm-201', conversationId: 'c-2', senderId: 'u-sara', text: 'Hi, are the Sony headphones still available? How is the battery?', createdAt: daysAgo(17, 2), readBy: ['u-sara', 'u-karim'] },
  { id: 'm-202', conversationId: 'c-2', senderId: 'u-karim', text: 'Yes, battery is great — about 25 hours per charge. They come with the original case.', createdAt: daysAgo(17, 1), readBy: ['u-karim', 'u-sara'] },
  { id: 'm-203', conversationId: 'c-2', senderId: 'u-karim', text: 'Confirmed for tomorrow at 5 PM in Hamra. See you there!', createdAt: daysAgo(15, 4), readBy: ['u-karim', 'u-sara'] },
  { id: 'm-204', conversationId: 'c-2', senderId: 'u-sara', text: 'Thanks again, the headphones work perfectly!', createdAt: daysAgo(14, 5), readBy: ['u-sara', 'u-karim'] },

  { id: 'm-301', conversationId: 'c-3', senderId: 'u-maya', text: 'Hello Layla, I am launching a small bakery and need a simple logo. Do you have examples of food brand work?', createdAt: daysAgo(2, 6), readBy: ['u-maya', 'u-layla'] },
  { id: 'm-302', conversationId: 'c-3', senderId: 'u-layla', text: 'Hi Maya! Yes, I have worked with two cafes in Beirut. The package includes two logo concepts, two revision rounds and final files.', createdAt: daysAgo(2, 5), readBy: ['u-layla', 'u-maya'] },

  { id: 'm-401', conversationId: 'c-4', senderId: 'u-nour', text: 'Hi, is the iPhone still available? I can pick it up today if we agree on a price.', createdAt: daysAgo(1, 3), readBy: ['u-nour'] },

  { id: 'm-501', conversationId: 'c-5', senderId: 'u-maya', text: 'Hi Omar, is the desk easy to disassemble for transport?', createdAt: daysAgo(2, 2), readBy: ['u-maya', 'u-omar'] },
  { id: 'm-502', conversationId: 'c-5', senderId: 'u-omar', text: 'Yes, it comes apart with a standard Allen key. I can send the measurements if that helps.', createdAt: daysAgo(2, 1), readBy: ['u-omar', 'u-maya'] },

  { id: 'm-601', conversationId: 'c-6', senderId: 'u-jad', text: 'Hello Omar, is the coffee table solid wood or veneer?', createdAt: daysAgo(3, 4), readBy: ['u-jad', 'u-omar'] },
  { id: 'm-602', conversationId: 'c-6', senderId: 'u-omar', text: 'It is solid oak, about 8 years old but well maintained. There is one small mark on the lower shelf.', createdAt: daysAgo(3, 3), readBy: ['u-omar', 'u-jad'] },

  { id: 'm-701', conversationId: 'c-7', senderId: 'u-maya', text: 'Hi Layla, I need photos of 12 bakery products for my online menu. Can you share a quote?', createdAt: daysAgo(22, 3), readBy: ['u-maya', 'u-layla'] },
  { id: 'm-702', conversationId: 'c-7', senderId: 'u-layla', text: 'Hi Maya, I can do a half-day session for $140 including basic retouching of 12 photos.', createdAt: daysAgo(22, 2), readBy: ['u-layla', 'u-maya'] },
  { id: 'm-703', conversationId: 'c-7', senderId: 'u-maya', text: 'The photos look great, thank you!', createdAt: daysAgo(19, 4), readBy: ['u-maya', 'u-layla'] },

  { id: 'm-801', conversationId: 'c-8', senderId: 'u-nour', text: 'Hi Karim, I saw your MacBook Air ad. Is the battery cycle count still low?', createdAt: daysAgo(4, 5), readBy: ['u-nour', 'u-karim'] },
  { id: 'm-802', conversationId: 'c-8', senderId: 'u-karim', text: 'Hi Nour, yes — 112 cycles and 91% capacity. It comes with the original charger.', createdAt: daysAgo(4, 4), readBy: ['u-karim', 'u-nour'] },
  { id: 'm-803', conversationId: 'c-8', senderId: 'u-karim', text: 'Great, let us meet on Saturday at 11 AM in Hamra.', createdAt: daysAgo(3, 4), readBy: ['u-karim', 'u-nour'] },
  { id: 'm-804', conversationId: 'c-8', senderId: 'u-nour', text: 'Works for me. See you then.', createdAt: daysAgo(3, 2), readBy: ['u-nour', 'u-karim'] },
];

// ----------------------------------------------------------------------------
// OFFERS — simple buyer offers with PENDING | ACCEPTED | REJECTED status.
// ----------------------------------------------------------------------------
const offers = [
  { id: 'o-101', conversationId: 'c-1', itemId: 'l-iphone13', buyerId: 'u-sara', sellerId: 'u-karim', amount: 360, message: 'Would you take $360?', status: 'PENDING', createdAt: daysAgo(1, 6) },
  { id: 'o-203', conversationId: 'c-2', itemId: 'l-headphones', buyerId: 'u-sara', sellerId: 'u-karim', amount: 170, message: 'Let us meet in the middle at $170.', status: 'ACCEPTED', createdAt: daysAgo(16, 2) },
  { id: 'o-301', conversationId: 'c-3', itemId: 'l-logo', buyerId: 'u-maya', sellerId: 'u-layla', amount: 100, message: 'Would you accept $100 for the logo package?', status: 'PENDING', createdAt: daysAgo(1, 5) },
  { id: 'o-401', conversationId: 'c-4', itemId: 'l-iphone13', buyerId: 'u-nour', sellerId: 'u-karim', amount: 370, message: 'I can pick it up today if you accept.', status: 'PENDING', createdAt: daysAgo(1, 2) },
  { id: 'o-601', conversationId: 'c-6', itemId: 'l-coffee-table', buyerId: 'u-jad', sellerId: 'u-omar', amount: 110, message: 'Would $110 work for you?', status: 'PENDING', createdAt: daysAgo(2, 5) },
  { id: 'o-701', conversationId: 'c-7', itemId: 'l-product-photo', buyerId: 'u-maya', sellerId: 'u-layla', amount: 140, message: 'Would you do the half-day session for $140 including retouching?', status: 'ACCEPTED', createdAt: daysAgo(21, 4) },
  { id: 'o-801', conversationId: 'c-8', itemId: 'l-macbook', buyerId: 'u-nour', sellerId: 'u-karim', amount: 630, message: 'Would you take $630 with the charger included?', status: 'ACCEPTED', createdAt: daysAgo(4, 1) },
];

export function createInitialData() {
  return {
    users: structuredClone(users),
    sellerApplications: structuredClone(sellerApplications),
    items: structuredClone(items),
    conversations: structuredClone(conversations),
    messages: structuredClone(messages),
    offers: structuredClone(offers),
  };
}
