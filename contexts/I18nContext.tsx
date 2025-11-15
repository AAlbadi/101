import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';

type Language = 'en' | 'ar';

type Translations = Record<string, { en: string; ar: string }>

const translations: Translations = {
  brand: { en: 'DROOBEE', ar: 'دروبي' },
  explore: { en: 'Explore', ar: 'استكشف' },
  becomeHost: { en: 'Become a host', ar: 'كن مضيفاً' },
  myTrips: { en: 'My Trips', ar: 'رحلاتي' },
  hostDashboard: { en: 'Host Dashboard', ar: 'لوحة المضيف' },
  where: { en: 'Where', ar: 'أين' },
  searchDestinations: { en: 'Search destinations', ar: 'ابحث عن وجهة' },
  checkIn: { en: 'Check in', ar: 'تسجيل الدخول' },
  checkOut: { en: 'Check out', ar: 'تسجيل الخروج' },
  guests: { en: 'Guests', ar: 'الضيوف' },
  search: { en: 'Search', ar: 'بحث' },
  moreFilters: { en: 'More Filters', ar: 'المزيد من الفلاتر' },
  hideFilters: { en: 'Hide Filters', ar: 'إخفاء الفلاتر' },
  clearAll: { en: 'Clear all', ar: 'مسح الكل' },
  applyFilters: { en: 'Apply Filters', ar: 'تطبيق الفلاتر' },
  featuresTitle: { en: 'What this RV offers', ar: 'ما تقدمه هذه المركبة' },
  aboutRV: { en: 'About this RV', ar: 'عن هذه المركبة' },
  pricePerNight: { en: 'per night', ar: 'لليلة' },
  freeCancellation: { en: 'Free cancellation for 48 hours', ar: 'إلغاء مجاني لمدة ٤٨ ساعة' },
  instantConfirmation: { en: 'Instant booking confirmation', ar: 'تأكيد حجز فوري' },
  hostVerified: { en: 'Host verified & insured', ar: 'مضيف موثق ومؤمن' },

  // Additional translations
  stays: { en: 'stays', ar: 'إقامات' },
  stay: { en: 'stay', ar: 'إقامة' },
  showList: { en: 'Show list', ar: 'عرض القائمة' },
  showMap: { en: 'Show map', ar: 'عرض الخريطة' },
  hideMap: { en: 'Hide map', ar: 'إخفاء الخريطة' },
  noMatches: { en: 'No exact matches', ar: 'لا توجد نتائج مطابقة' },
  adjustSearch: { en: 'Try adjusting your search or filters to find what you\'re looking for.', ar: 'جرب تعديل البحث أو الفلاتر للعثور على ما تبحث عنه.' },
  night: { en: 'night', ar: 'ليلة' },
  reviews: { en: 'reviews', ar: 'تقييمات' },
  about: { en: 'About', ar: 'عن دروبي' },
  help: { en: 'Help', ar: 'المساعدة' },
  contact: { en: 'Contact', ar: 'تواصل معنا' },
  allRightsReserved: { en: 'All rights reserved', ar: 'جميع الحقوق محفوظة' },
  in: { en: 'in', ar: 'في' },

  // Become Host Page
  premiumHostProgram: { en: 'Premium Host Program', ar: 'برنامج المضيفين المميز' },
  becomeHostTitle: { en: 'Become a DROOBEE Host', ar: 'كن مضيفاً في دروبي' },
  becomeHostSubtitle: { en: 'Transform your RV into a source of passive income. Our dedicated team handles everything from listing to bookings.', ar: 'حوّل مركبتك إلى مصدر دخل سلبي. فريقنا المتخصص يتولى كل شيء من الإعلان إلى الحجوزات.' },
  personalContact: { en: 'Personal Contact', ar: 'تواصل شخصي' },
  personalContactDesc: { en: 'Our admin team reaches out within 24 hours via phone or WhatsApp', ar: 'فريقنا يتواصل معك خلال ٢٤ ساعة عبر الهاتف أو واتساب' },
  whiteGloveService: { en: 'White-Glove Service', ar: 'خدمة متميزة' },
  whiteGloveServiceDesc: { en: 'We handle professional photography, listing creation, and all guest communications', ar: 'نتولى التصوير الاحترافي وإنشاء الإعلان وجميع التواصل مع الضيوف' },
  earnEffortlessly: { en: 'Earn Effortlessly', ar: 'اكسب بسهولة' },
  earnEffortlesslyDesc: { en: 'Receive payments after each completed rental with zero hassle on your part', ar: 'استلم المدفوعات بعد كل تأجير دون أي متاعب' },
  beginJourney: { en: 'Begin Your Journey', ar: 'ابدأ رحلتك' },
  joinCommunity: { en: 'Join DROOBEE\'s elite community of hosts and transform your RV into a premium income source', ar: 'انضم إلى مجتمع دروبي المميز من المضيفين وحوّل مركبتك إلى مصدر دخل متميز' },
  continueWithGoogle: { en: 'Continue with Google', ar: 'متابعة مع جوجل' },
  trustedByHosts: { en: 'Trusted by premium RV owners worldwide', ar: 'موثوق من قبل أصحاب المركبات المميزة عالمياً' },
  loadingExperience: { en: 'Loading your experience...', ar: 'جاري تحميل تجربتك...' },
  loadingVehicles: { en: 'Loading vehicles...', ar: 'جاري تحميل المركبات...' },

  // Vehicle Detail Page
  loadingVehicle: { en: 'Loading vehicle...', ar: 'جاري تحميل المركبة...' },
  vehicleNotFound: { en: 'Vehicle not found', ar: 'المركبة غير موجودة' },
  noLongerAvailable: { en: 'This RV is no longer available', ar: 'هذه المركبة لم تعد متاحة' },
  bookingRequestSent: { en: 'Booking Request Sent!', ar: 'تم إرسال طلب الحجز!' },
  backToSearch: { en: 'Back to Search', ar: 'العودة للبحث' },
  hostedBy: { en: 'Hosted by', ar: 'مضيف من قبل' },
  sleeps: { en: 'Sleeps', ar: 'تتسع لـ' },
  viewAllPhotos: { en: 'View All Photos', ar: 'عرض كل الصور' },
  reserveNow: { en: 'Reserve Now 🚐', ar: 'احجز الآن 🚐' },
  notChargedYet: { en: 'You won\'t be charged yet', ar: 'لن يتم الخصم منك الآن' },

  // Booking Modal
  bookYourAdventure: { en: 'Book Your Adventure', ar: 'احجز مغامرتك' },
  selectDates: { en: 'Select Dates', ar: 'اختر التواريخ' },
  yourDetails: { en: 'Your Details', ar: 'بياناتك' },
  payment: { en: 'Payment', ar: 'الدفع' },
  pickDates: { en: 'Pick dates', ar: 'اختر التواريخ' },
  tapCheckIn: { en: 'Tap check-in then check-out', ar: 'اضغط تاريخ الدخول ثم الخروج' },
  clear: { en: 'Clear', ar: 'مسح' },
  totalNights: { en: 'Total nights', ar: 'إجمالي الليالي' },
  tapEndDate: { en: 'Tap end date', ar: 'اضغط تاريخ الخروج' },
  chooseDates: { en: 'Choose your check-in and check-out with two taps. Unavailable days are already blocked.', ar: 'اختر تاريخ الدخول والخروج بضغطتين. الأيام غير المتاحة محجوبة مسبقاً.' },
  continue: { en: 'Continue', ar: 'متابعة' },
  tapTwoDates: { en: 'Tap two dates to continue', ar: 'اضغط على تاريخين للمتابعة' },
  priceSummary: { en: 'Price Summary', ar: 'ملخص السعر' },
  nights: { en: 'nights', ar: 'ليالي' },
  serviceFee: { en: 'Service fee', ar: 'رسوم الخدمة' },
  total: { en: 'Total', ar: 'الإجمالي' },
  fullName: { en: 'Full Name', ar: 'الاسم الكامل' },
  email: { en: 'Email', ar: 'البريد الإلكتروني' },
  phoneNumber: { en: 'Phone Number', ar: 'رقم الهاتف' },
  numberOfGuests: { en: 'Number of Guests', ar: 'عدد الضيوف' },
  specialRequests: { en: 'Special Requests (Optional)', ar: 'طلبات خاصة (اختياري)' },
  specialRequestsPlaceholder: { en: 'Any special requests or questions...', ar: 'أي طلبات أو أسئلة خاصة...' },
  back: { en: 'Back', ar: 'رجوع' },
  continueToPayment: { en: 'Continue to Payment', ar: 'متابعة للدفع' },
  completeForm: { en: 'Complete Form to Continue', ar: 'أكمل النموذج للمتابعة' },
  preparingPayment: { en: 'Preparing Payment...', ar: 'جاري تجهيز الدفع...' },
  securelyProcessed: { en: 'Payment will be processed securely through Stripe', ar: 'سيتم معالجة الدفع بشكل آمن عبر Stripe' },
  completePayment: { en: 'Complete Payment', ar: 'إكمال الدفع' },
  securedByStripe: { en: 'Your payment is secured by Stripe. You\'ll only be charged once the host approves your booking.', ar: 'دفعتك محمية بواسطة Stripe. سيتم الخصم فقط بعد موافقة المضيف على حجزك.' },
  backToDetails: { en: 'Back to Details', ar: 'العودة للتفاصيل' },
  securePaymentNote: { en: 'Secure Payment: Your card information is encrypted and secure. We never store your card details.', ar: 'دفع آمن: معلومات بطاقتك مشفرة وآمنة. لا نقوم بتخزين تفاصيل بطاقتك أبداً.' },
  processingPayment: { en: 'Processing Payment...', ar: 'جاري معالجة الدفع...' },
  completePaymentBook: { en: 'Complete Payment & Book', ar: 'إكمال الدفع والحجز' },

  // Search Bar
  nearMe: { en: 'Near Me', ar: 'قريب مني' },
  when: { en: 'When', ar: 'متى' },
  thisWeekend: { en: 'This Weekend', ar: 'نهاية هذا الأسبوع' },
  nextWeek: { en: 'Next Week', ar: 'الأسبوع القادم' },
  nextMonth: { en: 'Next Month', ar: 'الشهر القادم' },
  quickSelect: { en: 'Quick Select', ar: 'اختيار سريع' },
  friSun: { en: 'Fri-Sun', ar: 'جمعة-أحد' },
  days7: { en: '7 days', ar: '٧ أيام' },
  orPickSpecific: { en: 'Or pick specific dates', ar: 'أو اختر تواريخ محددة' },
  searching: { en: 'Searching...', ar: 'جاري البحث...' },
  popularDestinations: { en: 'Popular Destinations', ar: 'وجهات شائعة' },

  // Host Add Vehicle Page
  listYourVehicle: { en: 'List Your RV/Camper', ar: 'أضف مركبتك' },
  fillDetailsBelow: { en: 'Fill in the details below to start earning', ar: 'املأ التفاصيل أدناه لتبدأ في الكسب' },
  basicInfo: { en: 'Basic Information', ar: 'معلومات أساسية' },
  title: { en: 'Title', ar: 'العنوان' },
  exampleTitle: { en: 'e.g., Luxury Class A RV - Perfect for Family Adventures', ar: 'مثال: مركبة فاخرة - مثالية لمغامرات العائلة' },
  vehicleType: { en: 'Vehicle Type', ar: 'نوع المركبة' },
  year: { en: 'Year', ar: 'السنة' },
  make: { en: 'Make', ar: 'الصانع' },
  exampleMake: { en: 'e.g., Ford, Mercedes, Winnebago', ar: 'مثال: فورد، مرسيدس، وينيباغو' },
  model: { en: 'Model', ar: 'الموديل' },
  exampleModel: { en: 'e.g., Transit, Sprinter, Vista', ar: 'مثال: ترانزيت، سبرينتر، فيستا' },
  length: { en: 'Length (feet)', ar: 'الطول (قدم)' },
  description: { en: 'Description', ar: 'الوصف' },
  descriptionPlaceholder: { en: 'Describe your vehicle, highlight its best features, and what makes it special...', ar: 'صف مركبتك، أبرز أفضل ميزاتها، وما يجعلها مميزة...' },
  location: { en: 'Location', ar: 'الموقع' },
  searchLocation: { en: 'Search for location on Google Maps', ar: 'ابحث عن الموقع في خرائط جوجل' },
  startTypingAddress: { en: 'Start typing address, city, or landmark...', ar: 'ابدأ بكتابة العنوان أو المدينة أو المعلم...' },
  typeToSearch: { en: 'Type to search real locations verified by Google Maps', ar: 'اكتب للبحث عن مواقع حقيقية موثقة من خرائط جوجل' },
  selectedLocation: { en: 'Selected Location', ar: 'الموقع المحدد' },
  city: { en: 'City', ar: 'المدينة' },
  state: { en: 'State', ar: 'المحافظة' },
  country: { en: 'Country', ar: 'البلد' },
  coordinates: { en: 'Coordinates', ar: 'الإحداثيات' },
  photos: { en: 'Photos', ar: 'الصور' },
  uploadPhotos: { en: 'Upload Photos', ar: 'تحميل الصور' },
  min1Photo: { en: 'Minimum 1 photo required', ar: 'مطلوب صورة واحدة على الأقل' },
  uploading: { en: 'Uploading', ar: 'جاري التحميل' },
  coverPhoto: { en: 'Cover Photo', ar: 'صورة الغلاف' },
  additionalDetails: { en: 'Additional Details', ar: 'تفاصيل إضافية' },
  amenities: { en: 'Amenities', ar: 'المرافق' },
  commaSeparated: { en: 'comma-separated', ar: 'مفصولة بفواصل' },
  amenitiesPlaceholder: { en: 'e.g., WiFi, Kitchen, Bathroom, Air Conditioning, Solar Panels', ar: 'مثال: واي فاي، مطبخ، حمام، تكييف، ألواح شمسية' },
  rules: { en: 'House Rules', ar: 'القواعد' },
  rulesPlaceholder: { en: 'e.g., No smoking, No pets, Return with full tank...', ar: 'مثال: ممنوع التدخين، ممنوع الحيوانات الأليفة، الإرجاع بخزان ممتلئ...' },
  cancel: { en: 'Cancel', ar: 'إلغاء' },
  listing: { en: 'Listing...', ar: 'جاري النشر...' },
  listVehicle: { en: 'List Vehicle', ar: 'نشر المركبة' },
};

interface I18nContextValue {
  lang: Language;
  dir: 'ltr' | 'rtl';
  t: (key: keyof typeof translations) => string;
  setLang: (lang: Language) => void;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Language>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('lang') : null;
    return (saved === 'ar' || saved === 'en') ? (saved as Language) : 'en';
  });

  const dir: 'ltr' | 'rtl' = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('lang', lang);
      document.documentElement.setAttribute('dir', dir);
      document.documentElement.setAttribute('lang', lang);

      // Set font family based on language
      if (lang === 'ar') {
        document.documentElement.style.fontFamily = 'Tajawal, sans-serif';
      } else {
        document.documentElement.style.fontFamily = 'Urbanist, sans-serif';
      }
    }
  }, [lang, dir]);

  const t = useMemo(() => (key: keyof typeof translations) => translations[key]?.[lang] || key, [lang]);

  const value = useMemo(() => ({ lang, dir, t, setLang }), [lang, dir, t]);

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = (): I18nContextValue => {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
};


