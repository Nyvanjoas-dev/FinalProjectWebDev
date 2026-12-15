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
// USERS — `role` is BUYER, SELLER or ADMIN. `status` is ACTIVE, SUSPENDED or BANNED.
// Last name, identity number, city and neighborhood live only in sellerApplications.
// ----------------------------------------------------------------------------
const users = [
  { id: 'u-admin', firstName: 'Nadia', email: 'admin@emfbai.test', password: TEST_PASSWORD, role: 'ADMIN', status: 'ACTIVE', joinedAt: daysAgo(520) },
  { id: 'u-karim', firstName: 'Karim', email: 'karim@emfbai.test', password: TEST_PASSWORD, role: 'SELLER', status: 'ACTIVE', joinedAt: daysAgo(310) },
  { id: 'u-layla', firstName: 'Layla', email: 'layla@emfbai.test', password: TEST_PASSWORD, role: 'SELLER', status: 'ACTIVE', joinedAt: daysAgo(260) },
  { id: 'u-omar', firstName: 'Omar', email: 'omar@emfbai.test', password: TEST_PASSWORD, role: 'SELLER', status: 'ACTIVE', joinedAt: daysAgo(190) },
  { id: 'u-rami', firstName: 'Rami', email: 'rami@emfbai.test', password: TEST_PASSWORD, role: 'SELLER', status: 'ACTIVE', joinedAt: daysAgo(140) },
  { id: 'u-zeina', firstName: 'Zeina', email: 'zeina@emfbai.test', password: TEST_PASSWORD, role: 'SELLER', status: 'ACTIVE', joinedAt: daysAgo(50) },
  { id: 'u-hiba', firstName: 'Hiba', email: 'hiba@emfbai.test', password: TEST_PASSWORD, role: 'SELLER', status: 'SUSPENDED', joinedAt: daysAgo(220) },
  { id: 'u-sara', firstName: 'Sara', email: 'sara@emfbai.test', password: TEST_PASSWORD, role: 'BUYER', status: 'ACTIVE', joinedAt: daysAgo(95) },
  { id: 'u-maya', firstName: 'Maya', email: 'maya@emfbai.test', password: TEST_PASSWORD, role: 'BUYER', status: 'ACTIVE', joinedAt: daysAgo(60) },
  { id: 'u-jad', firstName: 'Jad', email: 'jad@emfbai.test', password: TEST_PASSWORD, role: 'BUYER', status: 'ACTIVE', joinedAt: daysAgo(45) },
  { id: 'u-nour', firstName: 'Nour', email: 'nour@emfbai.test', password: TEST_PASSWORD, role: 'BUYER', status: 'ACTIVE', joinedAt: daysAgo(30) },
  { id: 'u-ziad', firstName: 'Ziad', email: 'ziad@emfbai.test', password: TEST_PASSWORD, role: 'BUYER', status: 'ACTIVE', joinedAt: daysAgo(20) },
  { id: 'u-tarek', firstName: 'Tarek', email: 'tarek@emfbai.test', password: TEST_PASSWORD, role: 'BUYER', status: 'BANNED', joinedAt: daysAgo(70) },
];

// ----------------------------------------------------------------------------
// SELLER APPLICATIONS — private verification data. Only admins (and the
// applicant, for their own application) may see these records.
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
// CATEGORIES — five simple categories. OBJECT categories are used by physical
// items, SERVICE by services and BOTH by either kind. Admins can add, rename or
// (when unused) delete categories.
// ----------------------------------------------------------------------------
const categories = [
  { id: 'cat-literature', name: 'Literature', slug: 'literature', appliesTo: 'OBJECT' },
  { id: 'cat-technology', name: 'Technology', slug: 'technology', appliesTo: 'OBJECT' },
  { id: 'cat-services', name: 'Services', slug: 'services', appliesTo: 'SERVICE' },
  { id: 'cat-furniture', name: 'Furniture', slug: 'furniture', appliesTo: 'OBJECT' },
  { id: 'cat-others', name: 'Others', slug: 'others', appliesTo: 'BOTH' },
];

// ----------------------------------------------------------------------------
// ITEMS — one unified collection for OBJECT and SERVICE items.
// status: ACTIVE | SOLD | INACTIVE (deactivated by seller) | REMOVED (by admin)
// priceType: FIXED | HOURLY | QUOTE   (OBJECT items always use FIXED)
// condition: NEW | USED for objects, null for services
// imageCount controls the number of neutral placeholders.
// ----------------------------------------------------------------------------
const items = [
  {
    id: 'l-iphone13', title: 'iPhone 13 128GB — Midnight', type: 'OBJECT',
    categoryId: 'cat-technology', price: 420, priceType: 'FIXED', condition: 'USED',
    city: 'Beirut', neighborhood: 'Hamra', sellerId: 'u-karim', status: 'ACTIVE',
    featured: true, imageCount: 3, createdAt: daysAgo(2, 3),
    description:
      'Good condition iPhone 13 with 87% battery health. There is a small scratch on the back, the screen is flawless. Comes with a charging cable and a clear case. Meet in Hamra to inspect it before buying.',
  },
  {
    id: 'l-macbook', title: 'MacBook Air M1 (2020) 8GB / 256GB', type: 'OBJECT',
    categoryId: 'cat-technology', price: 650, priceType: 'FIXED', condition: 'USED',
    city: 'Beirut', neighborhood: 'Hamra', sellerId: 'u-karim', status: 'ACTIVE',
    featured: false, imageCount: 3, createdAt: daysAgo(6),
    description:
      'MacBook Air M1 in very good condition, 112 battery cycles and 91% capacity. Used for university work only. Includes the original charger and box. Happy to demo it before you decide.',
  },
  {
    id: 'l-headphones', title: 'Sony WH-1000XM4 Headphones', type: 'OBJECT',
    categoryId: 'cat-technology', price: 180, priceType: 'FIXED', condition: 'USED',
    city: 'Beirut', neighborhood: 'Hamra', sellerId: 'u-karim', status: 'SOLD',
    featured: false, imageCount: 3, createdAt: daysAgo(18),
    description:
      'Noise-cancelling over-ear headphones with about 25 hours of battery life per charge. Includes the original case and cable. Sold after a completed exchange through EMFBAI.',
  },
  {
    id: 'l-speaker', title: 'JBL Flip 5 Bluetooth Speaker', type: 'OBJECT',
    categoryId: 'cat-technology', price: 55, priceType: 'FIXED', condition: 'USED',
    city: 'Beirut', neighborhood: 'Hamra', sellerId: 'u-karim', status: 'INACTIVE',
    featured: false, imageCount: 3, createdAt: daysAgo(25),
    description:
      'Portable waterproof Bluetooth speaker with strong sound for its size. Some cosmetic wear on the sides. Temporarily deactivated while the seller is away.',
  },
  {
    id: 'l-jacket', title: "Levi's Denim Jacket — Size M", type: 'OBJECT',
    categoryId: 'cat-others', price: 35, priceType: 'FIXED', condition: 'USED',
    city: 'Beirut', neighborhood: 'Mar Mikhael', sellerId: 'u-layla', status: 'ACTIVE',
    featured: false, imageCount: 3, createdAt: daysAgo(4),
    description:
      'Classic mid-blue denim jacket, size M, worn a handful of times. No stains or tears. A relaxed fit that works well for spring and autumn evenings.',
  },
  {
    id: 'l-coat', title: 'Wool Blend Winter Coat — Size L', type: 'OBJECT',
    categoryId: 'cat-others', price: 48, priceType: 'FIXED', condition: 'USED',
    city: 'Jounieh', neighborhood: 'Sarba', sellerId: 'u-omar', status: 'ACTIVE',
    featured: false, imageCount: 3, createdAt: daysAgo(9),
    description:
      'Warm charcoal wool blend coat, size L, dry-cleaned and ready to wear. Two side pockets and a removable scarf. Only used for one winter season.',
  },
  {
    id: 'l-coffee-table', title: 'Solid Oak Coffee Table', type: 'OBJECT',
    categoryId: 'cat-furniture', price: 140, priceType: 'FIXED', condition: 'USED',
    city: 'Jounieh', neighborhood: 'Sarba', sellerId: 'u-omar', status: 'ACTIVE',
    featured: true, imageCount: 3, createdAt: daysAgo(3, 5),
    description:
      'Solid oak coffee table, 110 cm by 60 cm, about eight years old but well maintained. There is one small mark on the lower shelf. Sturdy and heavy — you will need a car or van to pick it up.',
  },
  {
    id: 'l-desk', title: 'IKEA Study Desk with Drawer', type: 'OBJECT',
    categoryId: 'cat-furniture', price: 65, priceType: 'FIXED', condition: 'USED',
    city: 'Jounieh', neighborhood: 'Sarba', sellerId: 'u-omar', status: 'ACTIVE',
    featured: false, imageCount: 3, createdAt: daysAgo(7),
    description:
      'White study desk, 120 cm wide, with one deep drawer and a cable outlet. Easy to disassemble for transport. A few light scratches on the top surface.',
  },
  {
    id: 'l-chair', title: 'Ergonomic Mesh Office Chair', type: 'OBJECT',
    categoryId: 'cat-furniture', price: 85, priceType: 'FIXED', condition: 'USED',
    city: 'Jounieh', neighborhood: 'Sarba', sellerId: 'u-omar', status: 'ACTIVE',
    featured: false, imageCount: 3, createdAt: daysAgo(12),
    description:
      'Adjustable mesh office chair with lumbar support and five-point base. Wheels roll smoothly. Ideal for long study or work sessions at home.',
  },
  {
    id: 'l-books', title: 'Introduction to Algorithms & Clean Code Bundle', type: 'OBJECT',
    categoryId: 'cat-literature', price: 28, priceType: 'FIXED', condition: 'USED',
    city: 'Tripoli', neighborhood: 'Mina', sellerId: 'u-rami', status: 'ACTIVE',
    featured: false, imageCount: 3, createdAt: daysAgo(5),
    description:
      'Two computer science favourites: Introduction to Algorithms (CLRS, 3rd edition) and Clean Code by Robert C. Martin. Some highlighting in the first few chapters, otherwise good condition.',
  },
  {
    id: 'l-keyboard', title: 'Keychron K2 Mechanical Keyboard (New)', type: 'OBJECT',
    categoryId: 'cat-technology', price: 75, priceType: 'FIXED', condition: 'NEW',
    city: 'Tripoli', neighborhood: 'Mina', sellerId: 'u-rami', status: 'ACTIVE',
    featured: false, imageCount: 3, createdAt: daysAgo(11),
    description:
      'Brand new compact 75% mechanical keyboard with brown switches, white backlight and both Mac and Windows keycaps. Unopened box, received as a gift but I already own one.',
  },
  {
    id: 'l-handbag', title: 'Designer Replica Handbag', type: 'OBJECT',
    categoryId: 'cat-others', price: 60, priceType: 'FIXED', condition: 'NEW',
    city: 'Beirut', neighborhood: 'Achrafieh', sellerId: 'u-hiba', status: 'REMOVED',
    featured: false, imageCount: 3, createdAt: daysAgo(17),
    description:
      'A replica of a luxury handbag, never used. Removed by EMFBAI moderation after a report because replica items are not allowed.',
  },
  // ---------------------------- SERVICES ----------------------------
  {
    id: 'l-logo', title: 'Logo & Brand Identity Design', type: 'SERVICE',
    categoryId: 'cat-services', price: 120, priceType: 'FIXED', condition: null,
    city: 'Beirut', neighborhood: 'Mar Mikhael', sellerId: 'u-layla', status: 'ACTIVE',
    featured: true, imageCount: 3, createdAt: daysAgo(1, 6),
    description:
      'A complete starter identity for small businesses: two logo concepts, two revision rounds, colour palette, typography choices and final files (PNG, SVG and PDF). Typical delivery time is one week.',
  },
  {
    id: 'l-social', title: 'Social Media Post Pack (10 Posts)', type: 'SERVICE',
    categoryId: 'cat-services', price: 90, priceType: 'FIXED', condition: null,
    city: 'Beirut', neighborhood: 'Mar Mikhael', sellerId: 'u-layla', status: 'ACTIVE',
    featured: false, imageCount: 3, createdAt: daysAgo(8),
    description:
      'Ten custom-designed square posts for Instagram or Facebook, matched to your brand colours. Includes one round of edits. You provide the text and images, I handle the layout.',
  },
  {
    id: 'l-photography', title: 'Event & Portrait Photography', type: 'SERVICE',
    categoryId: 'cat-services', price: 35, priceType: 'HOURLY', condition: null,
    city: 'Beirut', neighborhood: 'Mar Mikhael', sellerId: 'u-layla', status: 'ACTIVE',
    featured: true, imageCount: 3, createdAt: daysAgo(3, 1),
    description:
      'Hourly photography for birthdays, graduations, small events and personal portraits. Price includes shooting time and basic colour retouching. Travel within Beirut is free; outside Beirut we can agree on transport costs.',
  },
  {
    id: 'l-product-photo', title: 'Product Photo Shoot for Online Shops', type: 'SERVICE',
    categoryId: 'cat-services', price: null, priceType: 'QUOTE', condition: null,
    city: 'Beirut', neighborhood: 'Mar Mikhael', sellerId: 'u-layla', status: 'SOLD',
    featured: false, imageCount: 3, createdAt: daysAgo(23),
    description:
      'Half-day studio-style photo session for small online shops. Price depends on the number of products and retouching needed — send a message with your product list for a quote.',
  },
  {
    id: 'l-webapp', title: 'Custom Web Application Development', type: 'SERVICE',
    categoryId: 'cat-services', price: 30, priceType: 'HOURLY', condition: null,
    city: 'Tripoli', neighborhood: 'Mina', sellerId: 'u-rami', status: 'ACTIVE',
    featured: true, imageCount: 3, createdAt: daysAgo(2, 8),
    description:
      'Full-stack web applications built with React and Node.js, from small landing pages to dashboards with authentication. Billed hourly; the scope and estimated hours are agreed in writing before any work starts.',
  },
  {
    id: 'l-react-tutoring', title: 'React Tutoring for Beginners', type: 'SERVICE',
    categoryId: 'cat-services', price: 15, priceType: 'HOURLY', condition: null,
    city: 'Tripoli', neighborhood: 'Mina', sellerId: 'u-rami', status: 'ACTIVE',
    featured: false, imageCount: 3, createdAt: daysAgo(10),
    description:
      'One-on-one online or in-person sessions covering components, props, state, hooks and routing. We can work on your own university project. Sessions are 60 to 90 minutes and include small exercises.',
  },
  {
    id: 'l-math-tutoring', title: 'Mathematics Tutoring — Grade 10 to 12', type: 'SERVICE',
    categoryId: 'cat-services', price: 18, priceType: 'HOURLY', condition: null,
    city: 'Jounieh', neighborhood: 'Sarba', sellerId: 'u-omar', status: 'ACTIVE',
    featured: false, imageCount: 3, createdAt: daysAgo(13),
    description:
      'Patient tutoring for algebra, calculus and exam preparation. Sessions can take place at a public library in Jounieh or online. I bring practice problems and we track progress together.',
  },
  {
    id: 'l-laptop-repair', title: 'Laptop Diagnostics & Repair', type: 'SERVICE',
    categoryId: 'cat-services', price: null, priceType: 'QUOTE', condition: null,
    city: 'Beirut', neighborhood: 'Hamra', sellerId: 'u-karim', status: 'ACTIVE',
    featured: false, imageCount: 3, createdAt: daysAgo(14),
    description:
      'Diagnostics for slow laptops, overheating, broken screens and charging problems. Send the model and a short description of the issue for a quote. Parts are charged separately and only replaced after you approve.',
  },
  {
    id: 'l-assignment', title: 'University Assignment Writing Service', type: 'SERVICE',
    categoryId: 'cat-services', price: 45, priceType: 'FIXED', condition: null,
    city: 'Beirut', neighborhood: 'Achrafieh', sellerId: 'u-zeina', status: 'ACTIVE',
    featured: false, imageCount: 3, createdAt: daysAgo(2, 10),
    description:
      'Get your university essays and assignments written for you by an experienced graduate. Original work, fast turnaround, confidential service. Currently under review by EMFBAI moderators after a user report.',
  },
];

// ----------------------------------------------------------------------------
// CONVERSATIONS & MESSAGES
// A item can have several conversations with different buyers; each
// (item, buyer) pair shares one conversation. readBy lists user ids who have
// seen a message — unread badges are derived from it.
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
  // c-1 — Sara & Karim about the iPhone 13 (unread follow-up for Sara)
  { id: 'm-101', conversationId: 'c-1', senderId: 'u-sara', text: 'Hi Karim, is the iPhone 13 still available? I am in Achrafieh but can meet in Hamra.', createdAt: daysAgo(1, 8), readBy: ['u-sara', 'u-karim'] },
  { id: 'm-102', conversationId: 'c-1', senderId: 'u-karim', text: 'Hi Sara, yes it is still available. You are welcome to inspect it before deciding.', createdAt: daysAgo(1, 7), readBy: ['u-karim', 'u-sara'] },
  { id: 'm-103', conversationId: 'c-1', senderId: 'u-karim', text: 'Let me know if $400 works for you — I can meet near AUB this week.', createdAt: daysAgo(1, 3), readBy: ['u-karim'] },

  // c-2 — Sara & Karim about the headphones (completed exchange + 2 reviews)
  { id: 'm-201', conversationId: 'c-2', senderId: 'u-sara', text: 'Hi, are the Sony headphones still available? How is the battery?', createdAt: daysAgo(17, 2), readBy: ['u-sara', 'u-karim'] },
  { id: 'm-202', conversationId: 'c-2', senderId: 'u-karim', text: 'Yes, battery is great — about 25 hours per charge. They come with the original case.', createdAt: daysAgo(17, 1), readBy: ['u-karim', 'u-sara'] },
  { id: 'm-203', conversationId: 'c-2', senderId: 'u-karim', text: 'Confirmed for tomorrow at 5 PM in Hamra. See you there!', createdAt: daysAgo(15, 4), readBy: ['u-karim', 'u-sara'] },
  { id: 'm-204', conversationId: 'c-2', senderId: 'u-sara', text: 'Thanks again, the headphones work perfectly!', createdAt: daysAgo(14, 5), readBy: ['u-sara', 'u-karim'] },

  // c-3 — Maya & Layla about a logo (buyer offer pending)
  { id: 'm-301', conversationId: 'c-3', senderId: 'u-maya', text: 'Hello Layla, I am launching a small bakery and need a simple logo. Do you have examples of food brand work?', createdAt: daysAgo(2, 6), readBy: ['u-maya', 'u-layla'] },
  { id: 'm-302', conversationId: 'c-3', senderId: 'u-layla', text: 'Hi Maya! Yes, I have worked with two cafes in Beirut. The package includes two logo concepts, two revision rounds and final files.', createdAt: daysAgo(2, 5), readBy: ['u-layla', 'u-maya'] },

  // c-4 — Nour & Karim about the iPhone 13 (unread for Karim, pending offer)
  { id: 'm-401', conversationId: 'c-4', senderId: 'u-nour', text: 'Hi, is the iPhone still available? I can pick it up today if we agree on a price.', createdAt: daysAgo(1, 3), readBy: ['u-nour'] },

  // c-5 — Maya & Omar about the desk
  { id: 'm-501', conversationId: 'c-5', senderId: 'u-maya', text: 'Hi Omar, is the desk easy to disassemble for transport?', createdAt: daysAgo(2, 2), readBy: ['u-maya', 'u-omar'] },
  { id: 'm-502', conversationId: 'c-5', senderId: 'u-omar', text: 'Yes, it comes apart with a standard Allen key. I can send the measurements if that helps.', createdAt: daysAgo(2, 1), readBy: ['u-omar', 'u-maya'] },

  // c-6 — Jad & Omar about the coffee table (seller counter-offer awaiting Jad)
  { id: 'm-601', conversationId: 'c-6', senderId: 'u-jad', text: 'Hello Omar, is the coffee table solid wood or veneer?', createdAt: daysAgo(3, 4), readBy: ['u-jad', 'u-omar'] },
  { id: 'm-602', conversationId: 'c-6', senderId: 'u-omar', text: 'It is solid oak, about 8 years old but well maintained. There is one small mark on the lower shelf.', createdAt: daysAgo(3, 3), readBy: ['u-omar', 'u-jad'] },

  // c-7 — Maya & Layla about the product photo shoot (completed)
  { id: 'm-701', conversationId: 'c-7', senderId: 'u-maya', text: 'Hi Layla, I need photos of 12 bakery products for my online menu. Can you share a quote?', createdAt: daysAgo(22, 3), readBy: ['u-maya', 'u-layla'] },
  { id: 'm-702', conversationId: 'c-7', senderId: 'u-layla', text: 'Hi Maya, I can do a half-day session for $140 including basic retouching of 12 photos.', createdAt: daysAgo(22, 2), readBy: ['u-layla', 'u-maya'] },
  { id: 'm-703', conversationId: 'c-7', senderId: 'u-maya', text: 'The photos look great, thank you!', createdAt: daysAgo(19, 4), readBy: ['u-maya', 'u-layla'] },

  // c-8 — Nour & Karim about the MacBook Air (accepted offer, exchange in progress)
  { id: 'm-801', conversationId: 'c-8', senderId: 'u-nour', text: 'Hi Karim, I saw your MacBook Air ad. Is the battery cycle count still low?', createdAt: daysAgo(4, 5), readBy: ['u-nour', 'u-karim'] },
  { id: 'm-802', conversationId: 'c-8', senderId: 'u-karim', text: 'Hi Nour, yes — 112 cycles and 91% capacity. It comes with the original charger.', createdAt: daysAgo(4, 4), readBy: ['u-karim', 'u-nour'] },
  { id: 'm-803', conversationId: 'c-8', senderId: 'u-karim', text: 'Great, let us meet on Saturday at 11 AM in Hamra.', createdAt: daysAgo(3, 4), readBy: ['u-karim', 'u-nour'] },
  { id: 'm-804', conversationId: 'c-8', senderId: 'u-nour', text: 'Works for me. See you then.', createdAt: daysAgo(3, 2), readBy: ['u-nour', 'u-karim'] },
];

// ----------------------------------------------------------------------------
// OFFERS — each negotiation is a chain of offers sharing a negotiationId.
// status: PENDING (awaiting a response) | ACCEPTED | REJECTED | COUNTERED
// createdByRole: BUYER | SELLER. Only the recipient of a PENDING offer can act.
// ----------------------------------------------------------------------------
const offers = [
  // neg-1 (c-1): $360 (Sara) -> countered $400 (Karim, pending Sara's answer)
  { id: 'o-101', negotiationId: 'neg-1', conversationId: 'c-1', itemId: 'l-iphone13', buyerId: 'u-sara', sellerId: 'u-karim', amount: 360, message: 'Would you take $360?', createdBy: 'u-sara', createdByRole: 'BUYER', status: 'COUNTERED', createdAt: daysAgo(1, 6) },
  { id: 'o-102', negotiationId: 'neg-1', conversationId: 'c-1', itemId: 'l-iphone13', buyerId: 'u-sara', sellerId: 'u-karim', amount: 400, message: 'The lowest I can do is $400, it is in great shape.', createdBy: 'u-karim', createdByRole: 'SELLER', status: 'PENDING', createdAt: daysAgo(1, 5) },

  // neg-2 (c-2): $160 -> $175 -> $170 accepted -> completed exchange
  { id: 'o-201', negotiationId: 'neg-2', conversationId: 'c-2', itemId: 'l-headphones', buyerId: 'u-sara', sellerId: 'u-karim', amount: 160, message: 'Would you accept $160?', createdBy: 'u-sara', createdByRole: 'BUYER', status: 'COUNTERED', createdAt: daysAgo(16, 6) },
  { id: 'o-202', negotiationId: 'neg-2', conversationId: 'c-2', itemId: 'l-headphones', buyerId: 'u-sara', sellerId: 'u-karim', amount: 175, message: 'I could do $175 with the case included.', createdBy: 'u-karim', createdByRole: 'SELLER', status: 'COUNTERED', createdAt: daysAgo(16, 4) },
  { id: 'o-203', negotiationId: 'neg-2', conversationId: 'c-2', itemId: 'l-headphones', buyerId: 'u-sara', sellerId: 'u-karim', amount: 170, message: 'Let us meet in the middle at $170.', createdBy: 'u-sara', createdByRole: 'BUYER', status: 'ACCEPTED', createdAt: daysAgo(16, 2) },

  // neg-3 (c-3): $100 (Maya, pending Layla's answer)
  { id: 'o-301', negotiationId: 'neg-3', conversationId: 'c-3', itemId: 'l-logo', buyerId: 'u-maya', sellerId: 'u-layla', amount: 100, message: 'Would you accept $100 for the logo package?', createdBy: 'u-maya', createdByRole: 'BUYER', status: 'PENDING', createdAt: daysAgo(1, 5) },

  // neg-4 (c-4): $370 (Nour, pending Karim's answer)
  { id: 'o-401', negotiationId: 'neg-4', conversationId: 'c-4', itemId: 'l-iphone13', buyerId: 'u-nour', sellerId: 'u-karim', amount: 370, message: 'I can pick it up today if you accept.', createdBy: 'u-nour', createdByRole: 'BUYER', status: 'PENDING', createdAt: daysAgo(1, 2) },

  // neg-5 (c-6): $110 (Jad) -> countered $125 (Omar, pending Jad's answer)
  { id: 'o-601', negotiationId: 'neg-5', conversationId: 'c-6', itemId: 'l-coffee-table', buyerId: 'u-jad', sellerId: 'u-omar', amount: 110, message: 'Would $110 work for you?', createdBy: 'u-jad', createdByRole: 'BUYER', status: 'COUNTERED', createdAt: daysAgo(3, 1) },
  { id: 'o-602', negotiationId: 'neg-5', conversationId: 'c-6', itemId: 'l-coffee-table', buyerId: 'u-jad', sellerId: 'u-omar', amount: 125, message: 'I can do $125 — it is solid oak and in good shape.', createdBy: 'u-omar', createdByRole: 'SELLER', status: 'PENDING', createdAt: daysAgo(2, 5) },

  // neg-6 (c-7): $120 (Maya) -> $140 (Layla) accepted -> completed
  { id: 'o-701', negotiationId: 'neg-6', conversationId: 'c-7', itemId: 'l-product-photo', buyerId: 'u-maya', sellerId: 'u-layla', amount: 120, message: 'Would you do $120 for 12 products?', createdBy: 'u-maya', createdByRole: 'BUYER', status: 'COUNTERED', createdAt: daysAgo(21, 5) },
  { id: 'o-702', negotiationId: 'neg-6', conversationId: 'c-7', itemId: 'l-product-photo', buyerId: 'u-maya', sellerId: 'u-layla', amount: 140, message: 'I can include retouching for all 12 photos at $140.', createdBy: 'u-layla', createdByRole: 'SELLER', status: 'ACCEPTED', createdAt: daysAgo(21, 4) },

  // neg-7 (c-8): $600 (Nour) -> $630 (Karim) accepted -> exchange in progress
  { id: 'o-801', negotiationId: 'neg-7', conversationId: 'c-8', itemId: 'l-macbook', buyerId: 'u-nour', sellerId: 'u-karim', amount: 600, message: 'Would you take $600?', createdBy: 'u-nour', createdByRole: 'BUYER', status: 'COUNTERED', createdAt: daysAgo(4, 2) },
  { id: 'o-802', negotiationId: 'neg-7', conversationId: 'c-8', itemId: 'l-macbook', buyerId: 'u-nour', sellerId: 'u-karim', amount: 630, message: 'I can meet you at $630 with the charger included.', createdBy: 'u-karim', createdByRole: 'SELLER', status: 'ACCEPTED', createdAt: daysAgo(4, 1) },
];

// ----------------------------------------------------------------------------
// TRANSACTIONS — created when an offer is accepted.
// status: AGREED (exchange in progress) | COMPLETED (confirmed by seller) | DISPUTED (buyer reported it did not happen)
// Historical completed rows (no conversationId) represent older exchanges.
// ----------------------------------------------------------------------------
const transactions = [
  { id: 'tr-1', itemId: 'l-headphones', conversationId: 'c-2', offerId: 'o-203', buyerId: 'u-sara', sellerId: 'u-karim', agreedPrice: 170, status: 'COMPLETED', createdAt: daysAgo(16, 1), completedAt: daysAgo(14, 3), disputeReason: null },
  { id: 'tr-2', itemId: 'l-product-photo', conversationId: 'c-7', offerId: 'o-702', buyerId: 'u-maya', sellerId: 'u-layla', agreedPrice: 140, status: 'COMPLETED', createdAt: daysAgo(21, 3), completedAt: daysAgo(19, 6), disputeReason: null },
  { id: 'tr-3', itemId: 'l-social', conversationId: null, offerId: null, buyerId: 'u-nour', sellerId: 'u-layla', agreedPrice: 90, status: 'COMPLETED', createdAt: daysAgo(28), completedAt: daysAgo(26), disputeReason: null },
  { id: 'tr-4', itemId: 'l-webapp', conversationId: null, offerId: null, buyerId: 'u-jad', sellerId: 'u-rami', agreedPrice: 180, status: 'COMPLETED', createdAt: daysAgo(12), completedAt: daysAgo(9), disputeReason: null },
  { id: 'tr-5', itemId: 'l-laptop-repair', conversationId: null, offerId: null, buyerId: 'u-maya', sellerId: 'u-karim', agreedPrice: 40, status: 'COMPLETED', createdAt: daysAgo(15), completedAt: daysAgo(13), disputeReason: null },
  { id: 'tr-6', itemId: 'l-macbook', conversationId: 'c-8', offerId: 'o-802', buyerId: 'u-nour', sellerId: 'u-karim', agreedPrice: 630, status: 'AGREED', createdAt: daysAgo(4), completedAt: null, disputeReason: null },
];

// ----------------------------------------------------------------------------
// REVIEWS - linked to completed transactions.
// Fields:
// id, reviewerId, reviewedUserId, transactionId, rating, comment, createdAt.
// One review per reviewer per transaction.
// ----------------------------------------------------------------------------
const reviews = [
  { id: 'r-1', transactionId: 'tr-1', reviewerId: 'u-sara', reviewedUserId: 'u-karim', rating: 5, comment: 'Karim was punctual and honest about the condition. The headphones are exactly as described.', createdAt: daysAgo(14, 2) },
  { id: 'r-2', transactionId: 'tr-1', reviewerId: 'u-karim', reviewedUserId: 'u-sara', rating: 5, comment: 'Smooth exchange. Sara arrived on time and communicated clearly.', createdAt: daysAgo(14, 1) },
  { id: 'r-3', transactionId: 'tr-2', reviewerId: 'u-maya', reviewedUserId: 'u-layla', rating: 4, comment: 'Great photos and quick delivery. The session started a little late, but the results were excellent.', createdAt: daysAgo(19, 2) },
  { id: 'r-4', transactionId: 'tr-3', reviewerId: 'u-nour', reviewedUserId: 'u-layla', rating: 5, comment: 'Layla understood the brand style immediately and delivered all 10 posts ahead of schedule.', createdAt: daysAgo(25) },
  { id: 'r-5', transactionId: 'tr-3', reviewerId: 'u-layla', reviewedUserId: 'u-nour', rating: 5, comment: 'Clear brief and quick feedback throughout the project.', createdAt: daysAgo(25) },
  { id: 'r-6', transactionId: 'tr-4', reviewerId: 'u-jad', reviewedUserId: 'u-rami', rating: 5, comment: 'Delivered a clean React dashboard and explained the code clearly.', createdAt: daysAgo(8) },
  { id: 'r-7', transactionId: 'tr-4', reviewerId: 'u-rami', reviewedUserId: 'u-jad', rating: 4, comment: 'Good communication and realistic deadlines.', createdAt: daysAgo(8) },
  { id: 'r-8', transactionId: 'tr-5', reviewerId: 'u-maya', reviewedUserId: 'u-karim', rating: 4, comment: 'Fixed my laptop fan quickly. Communication could have been faster, but the result was good.', createdAt: daysAgo(12) },
  { id: 'r-9', transactionId: 'tr-5', reviewerId: 'u-karim', reviewedUserId: 'u-maya', rating: 5, comment: 'Polite, punctual and easy to work with.', createdAt: daysAgo(12) },
];

// ----------------------------------------------------------------------------
// REPORTS — formal complaints reviewed by administrators.
// targetType: ITEM | USER | TRANSACTION (exchange reported as not completed)
// status: OPEN | RESOLVED | DISMISSED
// ----------------------------------------------------------------------------
const reports = [
  {
    id: 'rp-1', reporterId: 'u-nour', targetType: 'ITEM', targetId: 'l-assignment',
    reason: 'Prohibited item or service',
    details:
      'This item offers to write university assignments for students. I believe it violates EMFBAI rules and encourages academic dishonesty.',
    status: 'OPEN', createdAt: daysAgo(1, 2), resolvedBy: null, resolvedAt: null, resolution: '',
  },
  {
    id: 'rp-2', reporterId: 'u-layla', targetType: 'USER', targetId: 'u-ziad',
    reason: 'Suspicious behavior',
    details:
      'After agreeing to buy a logo package, this user asked me to continue the conversation on another app and sent repeated links to a file-sharing site. I did not share any personal details.',
    status: 'OPEN', createdAt: hoursAgo(18), resolvedBy: null, resolvedAt: null, resolution: '',
  },
  {
    id: 'rp-3', reporterId: 'u-sara', targetType: 'ITEM', targetId: 'l-handbag',
    reason: 'Prohibited item or service',
    details: 'The item openly describes the bag as a designer replica.',
    status: 'RESOLVED', createdAt: daysAgo(16), resolvedBy: 'u-admin', resolvedAt: daysAgo(15),
    resolution: 'Item removed for violating the prohibited items policy. Seller account suspended.',
  },
  {
    id: 'rp-4', reporterId: 'u-jad', targetType: 'ITEM', targetId: 'l-coffee-table',
    reason: 'Misleading description',
    details: 'I thought the price was for a set of two tables, but the item is for one coffee table.',
    status: 'DISMISSED', createdAt: daysAgo(6), resolvedBy: 'u-admin', resolvedAt: daysAgo(5),
    resolution: 'No rule violation found. The item clearly describes one coffee table.',
  },
];

// ----------------------------------------------------------------------------
// SUPPORT MESSAGES — requests for assistance (separate from formal reports).
// status: OPEN | ANSWERED | CLOSED
// ----------------------------------------------------------------------------
const supportMessages = [
  {
    id: 'sp-1', userId: 'u-jad', subject: 'Cannot re-submit my seller application',
    category: 'Account problem',
    message:
      'My seller application was rejected because of my ID number. I corrected the number, but I am not sure how to send it again. Can you help?',
    status: 'OPEN', createdAt: hoursAgo(30), adminReply: '', repliedAt: null, repliedBy: null,
  },
  {
    id: 'sp-2', userId: 'u-karim', subject: 'Buyer has not confirmed a pickup time',
    category: 'Seller complaint',
    message:
      'A buyer and I agreed on a price for my MacBook Air, but we have not managed to confirm a pickup time yet. What should I do next?',
    status: 'OPEN', createdAt: hoursAgo(8), adminReply: '', repliedAt: null, repliedBy: null,
  },
  {
    id: 'sp-3', userId: 'u-maya', subject: 'How long does seller verification take?',
    category: 'Account problem',
    message: 'I submitted my seller application yesterday. How long does the review usually take?',
    status: 'ANSWERED', createdAt: daysAgo(3),
    adminReply: 'Hi Maya, applications are usually reviewed within 48 hours. We will notify you as soon as a decision is made.',
    repliedAt: daysAgo(2, 12), repliedBy: 'u-admin',
  },
  {
    id: 'sp-4', userId: 'u-sara', subject: 'Reset link did not arrive', category: 'Technical problem',
    message: 'I requested a password reset yesterday but I did not receive the email.',
    status: 'CLOSED', createdAt: daysAgo(9),
    adminReply: 'We generated a new reset link for your account. Please check your inbox and spam folder.',
    repliedAt: daysAgo(8, 20), repliedBy: 'u-admin',
  },
];

// ----------------------------------------------------------------------------
// PASSWORD RESET REQUESTS — the user never sees an existing password.
// status: PENDING | LINK_SENT (one-time token created) | COMPLETED
// ----------------------------------------------------------------------------
const passwordResetRequests = [
  {
    id: 'pr-1', userId: 'u-jad', email: 'jad@emfbai.test', status: 'PENDING',
    createdAt: hoursAgo(5), token: null, expiresAt: null, completedAt: null,
  },
];

export function createInitialData() {
  // Return a fresh copy for each app mount.
  return {
    users: structuredClone(users),
    sellerApplications: structuredClone(sellerApplications),
    categories: structuredClone(categories),
    items: structuredClone(items),
    conversations: structuredClone(conversations),
    messages: structuredClone(messages),
    offers: structuredClone(offers),
    transactions: structuredClone(transactions),
    reviews: structuredClone(reviews),
    reports: structuredClone(reports),
    supportMessages: structuredClone(supportMessages),
    passwordResetRequests: structuredClone(passwordResetRequests),
  };
}
