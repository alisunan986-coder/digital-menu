/**
 * Taem Kitchen — digital menu data
 * All prices are in Ethiopian Birr (ETB).
 */

export type Category =
  | 'All'
  | 'Breakfast'
  | 'Lunch'
  | 'Pizza & Burger'
  | 'Snacks'
  | 'Juices'
  | 'Hot Drinks'
  | 'Drinks'

export const CATEGORIES: Category[] = [
  'All',
  'Breakfast',
  'Lunch',
  'Pizza & Burger',
  'Snacks',
  'Juices',
  'Hot Drinks',
  'Drinks',
]

export interface MenuItem {
  id: string
  name: string
  nameAm?: string        
  description: string
  descriptionAm?: string 
  price: number
  image: string
  /** Local uploaded photo path (e.g. /uploads/dish-123.jpg), when the owner picked a file. */
  imagePath?: string
  tag?: string | null
  tagAm?: string | null  
  category: Category
  categoryId?: string
}

export const RESTAURANT = {
  name: 'Taem Kitchen',
  tagline: 'Taste Worth Waiting For',
  subTagline: 'Patience Meets Perfection',
  currency: 'ETB',
  established: 2019,
  address: 'Kebele 14 ke noc wede Akotet bemiwesdew menged 100m geba belo, Bahir Dar, Ethiopia',
  phone: '+251 909090909',
  hours: [
    { days: 'Monday – Friday', time: '2:00 AM – 3:00 PM' },
    { days: 'Saturday', time: '2:30 AM – 3:00 PM' },
    { days: 'Sunday', time: '8:00 AM – 4:00 PM' },
  ],
  copyright: `© ${new Date().getFullYear()} Taem Kitchen. All rights reserved.`,
} as const

export const MENU_ITEMS: MenuItem[] = [
  /* ── Breakfast ─────────────────────────────────────────── */
  {
    id: 'chechebsa',
    name: 'Chechebsa (Kita Fitfit)',
    nameAm: 'ጨጨብሳ (ኪታ ፍትፍት)',
    description:
      'Kita flatbread torn and pan-fried in spiced niter kibbere, with honey and yoghurt on the side.',
      descriptionAm: 'የተከተፈ ኪታ በንጥር ቅቤ ተጠበሶ ከማር እና እርጎ ጋር የቀረበ።',
    price: 260,
    category: 'Breakfast',
    image:
      'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=800&q=80',
    tag: 'Traditional',
    tagAm: 'ባህላዊ',
  },
 {
    id: 'injera-firfir',
    name: 'Injera Firfir',
    nameAm: 'እንጀራ ፍርፍር',
    description:
      'Torn injera pieces tossed in a savory berbere sauce with onions, tomatoes, and spiced butter.',
      descriptionAm: 'የተከተፈ እንጀራ በርበሬ፣ ቲማቲም፣ ሽንኩርት እና በንጥር ቅቤ የተጠበሰ።',
    price: 220,
    category: 'Breakfast',
    image:
      'https://images.unsplash.com/photo-1588675646184-f5b0b0b0b2de?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegetarian',
    tagAm: 'የጾም አይደለም',
  },
  {
    id: 'fetira',
    name: 'Fetira',
    nameAm: 'ፈጢራ',
    description: 'Thick barley porridge with a well of spiced butter and berbere, finished with honey.',
    descriptionAm: 'ከገብስ የተሰራ ወፍራም ምግቢ በቅቤ፣ በርበሬ እና ማር የተዘጋጀ።',
    price: 190,
    category: 'Breakfast',
    image:
      'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=800&q=80',
  },
  {
  id: 'enkulal firfir',
  name: 'Enkulal Firfir',
  nameAm: 'እንቁላል ፍርፍር',
  description:
    'Ethiopian scrambled eggs sauteed with red onions, tomatoes, green chilies, and rich spiced butter.',
    descriptionAm: 'እንቁላል ከቀይ ሽንኩርት፣ ቲማቲም፣ ቃሪያ እና ንጥር ቅቤ ጋር የተጠበሰ።',
  price: 250,
  category: 'Breakfast',
  image:
    'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80',
  tag: 'Vegetarian',
  tagAm: 'የጾም አይደለም',
},
  {
    id: 'ful',
    name: 'Ful',
    nameAm: 'ፉል',
    description: 'Slow-cooked lamb broth with fresh rosemary and herbs, served with warm bread.',
    descriptionAm: 'የተቀቀለ የባቄላ ፉል ከዘይት፣ ሽንኩርት፣ ቲማቲም እና ዳቦ ጋር።',
    price: 340,
    category: 'Breakfast',
    image:
      'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80',
  },

  /* ── Lunch ─────────────────────────────────────────────── */
  {
    id: 'mulu doro-grilled',
    name: 'Mulu Doro-Grilled',
    nameAm: 'ሙሉዶሮ ግሪል',
    description: 'Chicken leg slow-braised for hours in berbere sauce, with egg, ayib and injera.',
    descriptionAm: 'በልዩ ቅመማ ቅመም የተጠበሰ ሙሉ ዶሮ።',
    price: 3000,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
    tag: "Chef's Special",
    tagAm: 'የሼፉ ልዩ ምርጫ',
  },
  {
    id: 'mulu doro roasted',
    name: 'Mulu Doro Roasted',
    nameAm: 'ሙሉ ዶሮ ሮስት',
    description: 'Tender beef cubes seared with rosemary, jalapeño and caramelised onions.',
    descriptionAm: 'የተጠበሰ ሙሉ ዶሮ በרוዝሜሪ እና ሉሚ።',
    price: 3000,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
    tag: 'Spicy',
    tagAm: 'ቀመም ያለበት',
  },
  {
    id: 'mulu doro',
    name: 'Mulu Doro',
    nameAm: 'ሙሉ ዶሮ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ባህላዊ የዶሮ ወጥ በሙሉ ዶሮ ከእንቁላል እና አዋሳኝ ነገሮች ጋር።',
    price: 3000,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
    {
    id: 'gimash doro',
    name: 'Gimash Doro',
    nameAm: 'ግማሽ ዶሮ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'የዶሮ ወጥ ግማሽ ከእንቁላል ጋር።',
    price: 1500,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
    {
    id: 'special shawerma',
    name: 'Special Shawerma',
    nameAm: 'ስፔሻል ሻወርማ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ልዩ የስጋ ወይም የዶሮ ሻወርማ።',
    price: 1300,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
   {
    id: 'normal shawerma',
    name: 'Normal Shawerma',
    nameAm: 'መደበኛ ሻወርማ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'መደበኛ ሻወርማ።',
    price: 1300,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
   {
    id: 'mulu asa be ruz',
    name: 'Mulu Asa Be Ruz',
    nameAm: 'ሙሉ ዓሣ በሩዝ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ሙሉ ዓሣ ከሩዝ ጋር የቀረበ።',
    price: 2500,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
   {
    id: 'doro kotelate be ruz',
    name: 'Doro Kotelate Be Ruz',
    nameAm: 'የዶሮ ኮትሌት በሩዝ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'የዶሮ ፍትፍ ሃይ ኮትሌት ከሩዝ ጋር።',
    price: 2500,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
    {
    id: 'doro kotelate be kita',
    name: 'Doro Kotelate Be Kita',
    nameAm: 'የዶሮ ኮትሌት በኪታ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'የዶሮ ኮትሌት ከኪታ ጋር።',
    price: 1300,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
    {
    id: 'chicken rapp',
    name: 'Chiken Rapp',
    nameAm: 'የዶሮ ራፕ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'የዶሮ ራፕ በልዩ አሰራር።',
    price: 500,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
    {
    id: 'tsam special burger',
    name: 'Tsam Special Burger',
    nameAm: 'ጣም ስፔሻል በርገር',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ጣም ስፔሻል በርገር ከድንች ጥብስ ጋር።',
    price: 600,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
  {
    id: 'tsam special pizza',
    name: 'Tsam Special Pizza',
    nameAm: 'ጣም ስፔሻል ፒዛ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ጣም ስፔሻል ፒዛ በቺዝ እና አትክልት የተሞላ።',
    price: 600,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
  {
    id: 'dirdir burger',
    name: 'Dirdir Burger',
    nameAm: 'ዲርዲር በርገር',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ልዩ ዲርዲር በርገር።',
    price: 1000,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
  {
    id: 'club sanduchi',
    name: 'Club Sanduchi',
    nameAm: 'ክለብ ሳንድዊች',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ባለ ብዙደረጃ ክለብ ሳንድዊች።',
    price: 600,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
  {
    id: 'doro wet ',
    name: 'Doro Wot',
    nameAm: 'ዶሮ ወጥ',
    description: 'Minced beef warmed in spiced mitmita butter — served leb leb or fully cooked.',
    descriptionAm: 'የዶሮ ወጥ ከእንቁላል እና አዋሳኝ ነገሮች ጋር።',
    price: 850,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=800&q=80',
    tag: "Chef's Special",
    tagAm: 'የሼፉ ልዩ ምርጫ',
  },
  {
    id: 'taem nigus',
    name: 'Tsam Nigus',
    nameAm: 'ጣም ንጉስ',
    description: 'Red lentils simmered in a fragrant berbere onion stew, served with injera.',
    descriptionAm: 'ልዩ የቤት ውስጥ ምግቦች ስብስብ (ጣም ንጉስ)።',
    price: 4000,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1587502537745-84b86da1204f?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
  {
    id: 'yebeg tibs',
    name: 'Yebeg Tibs',
    nameAm: 'የበግ ጥብስ',
    description: 'Silky chickpea stew bubbling in a clay pot, straight from the oven.',
    descriptionAm: 'የበግ ስጋ ጥብስ በቅቤ እና ቃሪያ የተጠበሰ።',
    price: 600,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም አይደለም',
  },
  {
    id: 'tibs special',
    name: 'Tibs Special',
    nameAm: 'ስፔሻል ጥብስ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ልዩ የስጋ ጥብስ ከልዩ ቅመሞች ጋር።',
    price: 1300,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም አይደለም',
  },

  {
    id: 'special gomen be sega',
    name: 'Special Gomen Be Sega',
    nameAm: 'ስፔሻል ጎመን በስጋ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ጎመን ከስጋ ጋር በንጥር ቅቤ የተሰራ።',
    price: 1000,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም አይደለም',
  },

  {
    id: 'normal kobo ',
    name: 'Normal Kobo',
    nameAm: 'መደበኛ ኮቦ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'መደበኛ ኮቦ ሳህል።',
    price: 2000,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },

  {
    id: 'ye sega masero',
    name: 'Ye Sega Masero',
    nameAm: 'የስጋ መሰሮ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'የስጋ መሰሮ በልዩ አሰራር።',
    price: 2500,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም አይደለም',
  },
  {
    id: 'ye beg dulet',
    name: 'Ye Beg Dulet',
    nameAm: 'የበግ ድለት',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'የበግ ድለት በቅቤ እና ሚጥሚጣ።',
    price: 500,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም አይደለም',
  },
  {
    id: 'special chikna',
    name: 'Special Chikna',
    nameAm: 'ስፔሻል ቺክና',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ስፔሻል ቺክና ጥብስ።',
    price: 1500,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም አይደለም',
  },
  {
    id: 'special kobo',
    name: 'Special Kobo',
    nameAm: 'ስፔሻል ኮቦ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ስፔሻል ኮቦ ሳህን ለብዙ ሰው።',
    price: 4000,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },

{
    id: 'tsam hageregnia',
    name: 'Tsam Hageregnia',
    nameAm: 'ጣም ሀገረኛ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ልዩ ሀገረኛ የምግብ ዝግጅት።',
    price: 4000,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },
  {
    id: 'zizlzil tibs grilled',
    name: 'Zizlzil Tibs Grilled',
    nameAm: 'ዝዝል ጥብስ ግሪል',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'የዝዝል ጥብስ በግሪል የተሰራ።',
    price: 2000,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም አይደለም',
  },
  {
    id: 'fanta fanto',
    name: 'Fanta Fanto',
    nameAm: 'ፋንታ ፋንቶ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ልዩ የቤቱ ዝግጅት ፋንታ ፋንቶ።',
    price: 4000,
    category: 'Lunch',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },

  /* ── Snacks ────────────────────────────────────────────── */
  {
    id: 'lamb-sambusa',
    name: 'Lamb Sambusa (3 pcs)',
    nameAm: 'የስጋ ሳምቡሳ (3 ፍሬ)',
    description: 'Crisp pastry parcels filled with spiced minced lamb, served with awaze dip.',
    descriptionAm: 'በተፈጨ ስጋ እና ቅመማ ቅመም የተሞላ ሳምቡሳ ከዕዋዜ ጋር።',
    price: 190,
    category: 'Snacks',
    image:
      'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
    tag: 'Spicy',
    tagAm: 'ቀመም ያለበት',
  },

  {
    id: 'kifli',
    name: 'Kifli',
    nameAm: 'ኪፍሊ',
    description: 'Flaky crescent rolls filled with mild cheese and nigella seed.',
    descriptionAm: 'ለስላሳ ኬክ በቺዝ እና ጥቁር አዝሙድ የተሰራ።',
    price: 130,
    category: 'Snacks',
    image:
      'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegetarian',
    tagAm: 'የጾም',
  },
  {
    id: 'chicken-wings',
    name: 'Honey-Awaze Wings',
    nameAm: 'የማር እና አዋዜ ክንፍ',
    description: 'Oven-roasted wings glazed in honey and awaze, with a cooling garlic dip.',
    descriptionAm: 'የዶሮ ክንፍ በማር እና አዋዜ የተቀባ።',
    price: 360,
    category: 'Snacks',
    image:
      'https://images.unsplash.com/photo-1608039755401-742074f0548d?auto=format&fit=crop&w=800&q=80',
    tag: 'Bestseller',
    tagAm: 'ተወዳጅ',
  },
  {
    id: 'french-fries',
    name: 'French Fries & Awaze',
    nameAm: 'የድንች ጥብስ እና አዋዜ',
    description: 'Golden skin-on fries with sea salt and our house-made awaze chilli sauce.',
    descriptionAm: 'ወርቃማ የድንች ጥብስ ከቤት ውስጥ አዋዜ ጋር።',
    price: 160,
    category: 'Snacks',
    image:
      'https://images.unsplash.com/photo-1579208030886-b937da0925dc?auto=format&fit=crop&w=800&q=80',
  },

  /* ── Juices ────────────────────────────────────────────── */
  {
    id: 'mango-juice',
    name: 'Mango Juice',
    nameAm: 'የማንጎ ጭማቂ',
    description: 'Fresh-blended mango with a squeeze of lime, poured over ice.',
    descriptionAm: 'ትኩስ ማንጎ ጭማቂ ከበረዶ ጋር።',
    price: 190,
    category: 'Juices',
    image:
      'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=800&q=80',
    tag: 'Bestseller',
    tagAm: 'ተወዳጅ',
  },
  {
    id: 'avocado-smoothie',
    name: 'Avocado Smoothie',
    nameAm: 'የአቮካዶ ጭማቂ',
    description: 'Creamy avocado blended with milk, honey and a pinch of cardamom.',
    descriptionAm: 'ለስላሳ አቮካዶ ከወተት እና ማር ጋር።',
    price: 230,
    category: 'Juices',
    image:
      'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'papaya-sunrise',
    name: 'Papaya Sunrise',
    nameAm: 'የፓፓያ ጭማቂ',
    description: 'Ripe papaya and orange with a zing of ginger — bright and revitalising.',
    descriptionAm: 'የፓፓያ እና ብርቱካን ጭማቂ ከዝንጅብል ንክኪ ጋር።',
    price: 210,
    category: 'Juices',
    image:
      'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?auto=format&fit=crop&w=800&q=80',
    tag: 'Fresh',
    tagAm: 'ትኩስ',
  },
  {
    id: 'mixed-fruit-punch',
    name: 'Mixed Fruit Punch',
    nameAm: 'የተቀላቀለ ፍራፍሬ ጭማቂ',
    description: 'Seasonal fruits blended with lime and a handful of fresh mint.',
    descriptionAm: 'የተለያዩ ወቅታዊ ፍራፍሬዎች ድብልቅ ጭማቂ።',
    price: 240,
    category: 'Juices',
    image:
      'https://images.unsplash.com/photo-1595981267035-7b04ca84a82d?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'carrot-ginger',
    name: 'Carrot & Ginger',
    nameAm: 'የካሮት እና ዝንጅብል ጭማቂ',
    description: 'Cold-pressed carrot with zesty ginger and a touch of honey.',
    descriptionAm: 'ትኩስ ካሮት እና ዝንጅብል ጭማቂ ከማር ጋር።',
    price: 180,
    category: 'Juices',
    image:
      'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=800&q=80',
    tag: 'Fresh Pressed',
    tagAm: 'በቀጥታ የተጨመቀ',
  },
  {
    id: 'ergo be wancha',
    name: 'Ergo Be Wancha ',
    nameAm: 'እርጎ በወንጪ',
    description:
      'A fasting platter of four vegetarian stews, salads and injera — entirely plant-based.',
      descriptionAm: 'ባህላዊ እርጎ በወንጪ ማቅረቢያ።',
    price: 200,
    category: 'Juices',
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    tag: 'Vegan',
    tagAm: 'የጾም',
  },

  /* ── Hot Drinks ────────────────────────────────────────── */
  {
    id: 'coffee-ceremony',
    name: 'Traditional Coffee Ceremony',
    nameAm: 'የባህላዊ ቡና ቡፌ',
    description: 'Beans roasted at your table and brewed in a jebena — three fragrant rounds.',
    descriptionAm: 'በጠረጴዛዎ ፊት ለፊት ተጠበሶ በጀበና የሚፈላ የሀገራችን ባህላዊ ቡና።',
    price: 280,
    category: 'Hot Drinks',
    image:
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80',
    tag: 'Experience',
    tagAm: 'ልዩ ተሞክሮ',
  },
  {
    id: 'macchiato',
    name: 'Ethiopian Macchiato',
    nameAm: 'ማኪያቶ',
    description: 'A double espresso marked with silky steamed milk.',
    descriptionAm: 'የኢትዮጵያ ስስ አረፋ ያለው ማኪያቶ።',
    price: 95,
    category: 'Hot Drinks',
    image:
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'spiced-tea',
    name: 'Spiced Tea (Chai)',
    nameAm: 'የቅመማ ቅመም ሻይ',
    description: 'Black tea simmered with cardamom, cinnamon and fresh milk.',
    descriptionAm: 'ጥቁር ሻይ ከቀረፋ፣ ከእልም እና ከትኩስ ወተት ጋር የተፈላ።',
    price: 75,
    category: 'Hot Drinks',
    image:
      'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'hot-chocolate',
    name: 'Hot Chocolate',
    nameAm: 'የሞቀ ቸኮሌት',
    description: 'Dark cocoa folded into steamed milk, dusted with cinnamon.',
    descriptionAm: 'የሞቀ ቸኮሌት ከወተት ጋር።',
    price: 120,
    category: 'Hot Drinks',
    image:
      'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?auto=format&fit=crop&w=800&q=80',
  },

  /* ── Drinks ────────────────────────────────────────────── */
  {
    id: 'ambo-water',
    name: 'Ambo Mineral Water',
    nameAm: 'አምቦ ውሃ',
    description: 'Naturally sparkling mineral water from the highland springs of Ambo.',
    descriptionAm: 'ተፈጥሯዊ ለስላሳ የማዕድን አምቦ ውሃ።',
    price: 65,
    category: 'Drinks',
    image:
      'https://images.unsplash.com/photo-1523362628745-0c100150b504?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'coca-cola',
    name: 'Coca-Cola',
    nameAm: 'ኮካ ኮላ',
    description: 'The classic 330 ml glass bottle, served ice-cold.',
    descriptionAm: 'ቦትል ኮካ ኮላ በቀዝቃዛ ሁኔታ።',
    price: 70,
    category: 'Drinks',
    image:
      'https://images.unsplash.com/photo-1554866585-cd94860890b7?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'fresh-lemonade',
    name: 'Fresh Lemonade',
    nameAm: 'ትኩስ የሎሚ ጭማቂ',
    description: 'Hand-squeezed lemons, mint and sparkling water over crushed ice.',
    descriptionAm: 'በእጅ የተጨመቀ የሎሚ ጭማቂ ከנעና (نعناع) ጋር።',
    price: 140,
    category: 'Drinks',
    image:
      'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?auto=format&fit=crop&w=800&q=80',
    tag: 'House Made',
    tagAm: 'የቤቱ ስራ',
  },
  {
    id: 'bissap-hibiscus',
    name: 'Bissap Hibiscus',
    nameAm: 'ቃንጫ / ኬርከዴ',
    description: 'House-made hibiscus infusion with pineapple and a sprig of mint.',
    descriptionAm: 'የተሰራ የሂቢስከስ መጠጥ ከርበሰ እና ከአዝሙድ ጋር።',
    price: 130,
    category: 'Drinks',
    image:
      'https://images.unsplash.com/photo-1560508180-03f285f67ded?auto=format&fit=crop&w=800&q=80',
    tag: 'House Made',
    tagAm: 'የቤቱ ስራ',
  },
  {
    id: 'stella-lager',
    name: 'Stella Lager',
    nameAm: 'ስታንዳርድ ቢራ (ስታላ)',
    description: "Ethiopia's crisp golden lager, served ice-cold from the bottle.",
    descriptionAm: 'ቀዝቃዛ ቢራ ከቦትል።',
    price: 200,
    category: 'Drinks',
    image:
      'https://images.unsplash.com/photo-1436076863939-06870fe779c2?auto=format&fit=crop&w=800&q=80',
  },
]