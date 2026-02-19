/**
 * ui.ts — Central UI Pattern Classes
 *
 * Reusable Tailwind class strings for common UI patterns used across the project.
 * Import and use in components to keep styles consistent and maintainable.
 *
 * Usage:
 *   import { ui } from "@/styles/ui";
 *   <div className={ui.modalHeader}>...</div>
 */

export const ui = {
  // ── Modal ──────────────────────────────────────────────────────────────
  /** Blue header bar used in all Create/Edit modals */
  modalHeader:
    "flex items-center justify-between border-b border-slate-100 bg-brand-500 p-6 text-white",
  /** Title text inside modal header */
  modalHeaderTitle: "text-lg font-black tracking-tight uppercase",
  /** X close button inside modal header */
  modalCloseBtn: "rounded-full p-2 transition-colors hover:bg-white/20",
  /** Footer bar at the bottom of modals */
  modalFooter:
    "flex space-x-3 border-t bg-slate-50 p-6 dark:bg-gray-800",
  /** Cancel text button in modal footer */
  modalCancelBtn:
    "flex-1 py-3.5 text-xs font-black tracking-widest text-slate-400 uppercase transition-all hover:text-slate-600",

  // ── Status Badges ───────────────────────────────────────────────────────
  /** Green badge — active / ปฏิบัติงาน */
  badgeActive:
    "rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  /** Gray badge — inactive / พ้นสภาพ */
  badgeInactive:
    "rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400",

  // ── Inline Alerts ───────────────────────────────────────────────────────
  /** Red error block inside modal body */
  inlineError:
    "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400",

  // ── Table Action Buttons ────────────────────────────────────────────────
  /** Blue edit icon button in table rows */
  actionEdit:
    "rounded-lg border border-blue-200 bg-blue-50 p-2 text-blue-500 transition-all hover:bg-blue-600 hover:text-white active:scale-90 dark:border-blue-700 dark:bg-blue-900/30",
  /** Red delete icon button in table rows */
  actionDelete:
    "rounded-lg border border-red-200 bg-red-50 p-2 text-red-500 transition-all hover:bg-red-600 hover:text-white active:scale-90 dark:border-red-700 dark:bg-red-900/30",

  // ── Icons ───────────────────────────────────────────────────────────────
  /** Brand-colored icon wrapper (page headers, section titles) */
  sectionIcon: "text-brand-500",

  // ── Toggle / Switch ─────────────────────────────────────────────────────
  /** Active state wrapper for isActive toggle */
  toggleActive:
    "flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-emerald-700 transition-all",
  /** Inactive state wrapper for isActive toggle */
  toggleInactive:
    "flex h-[42px] w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 text-slate-500 transition-all",
  /** Track (pill) — active */
  toggleTrackOn: "relative h-6 w-11 rounded-full bg-emerald-500 transition-colors",
  /** Track (pill) — inactive */
  toggleTrackOff: "relative h-6 w-11 rounded-full bg-slate-300 transition-colors",
  /** Thumb (circle) — active position */
  toggleThumbOn:
    "absolute top-1 left-1 h-4 w-4 translate-x-5 transform rounded-full bg-white shadow-sm transition-transform",
  /** Thumb (circle) — inactive position */
  toggleThumbOff:
    "absolute top-1 left-1 h-4 w-4 translate-x-0 transform rounded-full bg-white shadow-sm transition-transform",
};
