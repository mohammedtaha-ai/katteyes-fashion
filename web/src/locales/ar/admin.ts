export const adminAr = {
  brand: {
    name: 'Katteyes',
    panelSubtitle: 'لوحة الإدارة',
  },
  navGroups: {
    overview: 'نظرة عامة',
    commerce: 'التجارة والكتالوج',
    management: 'الإدارة',
  },
  navItems: {
    dashboard: 'لوحة التحكم',
    products: 'المنتجات',
    categories: 'الأقسام',
    orders: 'الطلبات',
    users: 'المستخدمون',
    settings: 'الإعدادات',
  },
  header: {
    searchPlaceholder: 'بحث سريع...',
    searchShortcut: '⌘K',
    openMobileNav: 'فتح قائمة الجوال',
    collapseSidebar: 'طي القائمة الجانبية',
    expandSidebar: 'توسيع القائمة الجانبية',
    userMenu: 'قائمة المستخدم',
    viewStore: 'عرض المتجر',
    logout: 'تسجيل الخروج',
    defaultAdminName: 'المدير',
  },
  breadcrumbs: {
    admin: 'لوحة التحكم',
    products: 'المنتجات',
    new: 'إضافة منتج',
    categories: 'الأقسام',
    orders: 'الطلبات',
    users: 'المستخدمون',
    settings: 'الإعدادات',
  },
} as const

export type AdminDictionary = typeof adminAr
