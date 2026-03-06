export const btn = {
  // Base styles (Common for all buttons)
  base: "flex items-center justify-center gap-2 rounded-lg text-sm font-bold transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed",

  // Sizes
  sm: "px-3 py-1.5 text-xs",
  md: "px-5 py-2.5 text-sm", // Standard size (Create User button)
  lg: "px-6 py-3 text-base",

  // Variants (Colors)
  primary: "bg-brand-500 text-white hover:bg-brand-700 border-b-4 border-blue-900", // "Create User" style
  secondary: "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50", // Light/Outline style
  danger: "bg-red-600 text-white hover:bg-red-700 border-b-4 border-red-800", // Delete actions
  warning: "bg-yellow-500 text-white hover:bg-yellow-600 border-b-4 border-yellow-700", // Warnings
  success: "bg-emerald-600 text-white hover:bg-emerald-700 border-b-4 border-emerald-800",
  
  // Ghost/Text only
  ghost: "bg-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-100 shadow-none",

  // Icon Button (Square)
  icon: "p-2 rounded-lg shadow-sm active:scale-90 transition-all",
  iconPrimary: "bg-blue-50 text-blue-600 border border-blue-200 hover:bg-blue-600 hover:text-white",
  iconDanger: "bg-red-50 text-red-500 border border-red-200 hover:bg-red-600 hover:text-white",
};