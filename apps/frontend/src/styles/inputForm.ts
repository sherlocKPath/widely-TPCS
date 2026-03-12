export const form = {
  // Input Container
  field: "space-y-2",

  // Label
  label: "text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wide ml-1",

  // Input — rounded-lg (8px) สี่เหลี่ยม, min-h-[44px] สำหรับ touch target มาตรฐาน
  input: "w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 min-h-[44px] text-sm font-bold text-gray-700 outline-none transition-all placeholder:text-gray-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 disabled:bg-gray-50 disabled:text-gray-400 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:focus:ring-brand-500/20 shadow-sm",
  
  // Select — rounded-lg (8px) สี่เหลี่ยม, min-h-[44px] สำหรับ touch target มาตรฐาน
  select: "w-full cursor-pointer rounded-lg border border-gray-200 bg-white px-4 py-2.5 min-h-[44px] text-sm font-bold text-gray-700 outline-none transition-all focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 shadow-sm", 

  // Checkbox wrapper
  checkboxWrapper: "flex items-center space-x-3 cursor-pointer py-1",
  checkbox: "rounded-md border-gray-300 text-brand-600 focus:ring-brand-500 h-5 w-5", 
  
  // Error message
  error: "text-xs text-red-500 mt-1.5 font-bold ml-1",
};