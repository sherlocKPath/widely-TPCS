export const dt = {
  // Wrapper - เพิ่ม shadow ให้ดูลอยเด่นขึ้นเล็กน้อย
  wrapper: "overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-white/[0.03]",

  // Table
  table: "w-full text-left border-collapse",
  scrollArea: "overflow-x-auto",

  // Header - ปรับสีพื้นหลังให้เข้มขึ้นเล็กน้อยและเพิ่ม uppercase
  thead: "border-b border-gray-200 bg-gray-100/50 dark:border-gray-700 dark:bg-white/[0.05]",
  th: "px-5 py-4 text-xs font-bold tracking-wider text-gray-600 dark:text-gray-300",
  thCenter: "px-5 py-4 text-center text-xs font-bold tracking-wider text-gray-600 dark:text-gray-300",

  // Body
  tbody: "divide-y divide-gray-100 dark:divide-gray-800",
  // Hover effect ที่นุ่มนวลขึ้น
  tr: "transition duration-200 hover:bg-gray-50/80 dark:hover:bg-white/[0.02]", 
  td: "px-5 py-4 align-top text-sm font-medium text-gray-700 dark:text-gray-300",
  tdCenter: "px-5 py-4 align-top text-sm font-medium text-center text-gray-700 dark:text-gray-300",
  tdMuted: "px-5 py-4 align-top text-sm text-gray-500 dark:text-gray-400",

  // Empty state
  empty: "px-6 py-16 text-center text-sm text-gray-500 dark:text-gray-400",

  // Footer / Pagination
  footer: "flex items-center justify-between border-t border-gray-200 bg-gray-50/50 px-6 py-4 dark:border-gray-800 dark:bg-white/[0.02]",
  footerText: "text-[11px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400",
  
  // Pagination Buttons - ปรับให้ดู Modern ขึ้น
  pageBtn: "flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-gray-600 transition-all hover:bg-gray-200 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white",
  pageBtnActive: "flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white shadow-md hover:bg-slate-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200",
  navBtn: "flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 shadow-sm transition-all hover:border-gray-300 hover:bg-gray-50 hover:text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400",

  // Search bar - ปรับสีพื้นหลังให้เข้มขึ้นตามที่ขอ
  searchBar: "flex cursor-pointer items-center justify-between border-b border-gray-200 bg-gray-100/80 px-6 py-4 transition-colors hover:bg-gray-200/50 dark:border-gray-800 dark:bg-white/[0.05] dark:hover:bg-white/[0.08]",
  searchForm: "border-b border-gray-200 bg-gray-50/30 px-6 py-6 dark:border-gray-800 dark:bg-black/20",
};