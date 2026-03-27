"use client";

import React, { useState, useEffect, useRef } from "react";
import { ChevronsUpDown, X, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverPortal,
} from "@/components/ui/popover";
import InlineLoader from "@/components/ui/InlineLoader";

interface MobileSearchSelectProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string;
  placeholder: string;
  searchPlaceholder: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  isLoading?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  contentClassName?: string;
}

export default function MobileSearchSelect({
  open,
  onOpenChange,
  value,
  placeholder,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  isLoading,
  disabled,
  children,
  contentClassName,
}: MobileSearchSelectProps) {
  const [isDesktop, setIsDesktop] = useState(true);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    setIsDesktop(mql.matches);
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  // Auto-focus search input when mobile modal opens
  useEffect(() => {
    if (open && !isDesktop) {
      setTimeout(() => mobileInputRef.current?.focus(), 100);
    }
  }, [open, isDesktop]);

  const triggerButton = (
    <Button
      variant="outline"
      role="combobox"
      aria-expanded={open}
      className="w-full justify-between font-normal text-slate-800 dark:text-gray-200"
      onClick={() => !disabled && !isDesktop && onOpenChange(true)}
      disabled={disabled}
    >
      {value || placeholder}
      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
    </Button>
  );

  // --- Desktop: Popover + Command ---
  if (isDesktop) {
    return (
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
        <PopoverPortal>
          <PopoverContent className={contentClassName || "w-80 p-0"} side="bottom" align="start">
            <Command>
              <CommandInput
                placeholder={searchPlaceholder}
                value={searchValue}
                onValueChange={onSearchChange}
              />
              <CommandList>
                {isLoading && <InlineLoader />}
                <CommandEmpty>ไม่พบข้อมูล</CommandEmpty>
                <CommandGroup>{children}</CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </PopoverPortal>
      </Popover>
    );
  }

  // --- Mobile / Tablet: Full-screen modal ---
  return (
    <>
      {triggerButton}

      {open && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-white dark:bg-gray-900">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
            <h3 className="text-base font-semibold text-gray-800 dark:text-gray-100">
              {placeholder}
            </h3>
            <button
              onClick={() => onOpenChange(false)}
              className="rounded-full p-2 text-gray-500 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            >
              <X size={20} />
            </button>
          </div>

          {/* Search input */}
          <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-2 dark:border-gray-700">
            <SearchIcon className="size-4 shrink-0 text-gray-400" />
            <input
              ref={mobileInputRef}
              type="text"
              className="w-full bg-transparent py-2 text-sm outline-none placeholder:text-gray-400 dark:text-gray-200"
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchValue && (
              <button
                onClick={() => onSearchChange("")}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Results list */}
          <div className="flex-1 overflow-y-auto">
            {isLoading && (
              <div className="p-4">
                <InlineLoader />
              </div>
            )}
            <Command>
              <CommandList className="max-h-none">
                <CommandEmpty>ไม่พบข้อมูล</CommandEmpty>
                <CommandGroup>{children}</CommandGroup>
              </CommandList>
            </Command>
          </div>
        </div>
      )}
    </>
  );
}
