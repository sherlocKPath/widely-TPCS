"use client";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { dt } from "@/styles/dataTable";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  className?: string;
}

const BLOCK = 10;

function getPageBlock(currentPage: number, totalPages: number): number[] {
  const blockStart = Math.floor((currentPage - 1) / BLOCK) * BLOCK + 1;
  const blockEnd = Math.min(blockStart + BLOCK - 1, totalPages);
  return Array.from({ length: blockEnd - blockStart + 1 }, (_, i) => blockStart + i);
}

export default function Pagination({
  currentPage,
  totalPages,
  totalCount,
  pageSize,
  onPageChange,
  className,
}: PaginationProps) {
  if (totalCount === 0) return null;

  const indexOfFirst = (currentPage - 1) * pageSize;
  const indexOfLast = Math.min(indexOfFirst + pageSize, totalCount);
  const pageBlock = getPageBlock(currentPage, totalPages);

  return (
    <div
      className={`flex flex-col items-center gap-3 border-t border-gray-200 bg-gray-50/50 px-6 py-4 dark:border-gray-800 dark:bg-white/2 ${className ?? ""}`}
    >
      {/* Page buttons */}
      <div className="flex items-center gap-1">
        {/* First */}
        <button
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
          className={dt.navBtn}
          aria-label="First page"
        >
          <ChevronsLeft className="h-4 w-4" />
        </button>

        {/* Prev */}
        <button
          onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
          disabled={currentPage === 1}
          className={dt.navBtn}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {/* Page block */}
        {pageBlock.map((page) => (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={currentPage === page ? dt.pageBtnActive : dt.pageBtn}
            aria-current={currentPage === page ? "page" : undefined}
          >
            {page}
          </button>
        ))}

        {/* Next */}
        <button
          onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
          disabled={currentPage === totalPages}
          className={dt.navBtn}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        {/* Last */}
        <button
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages}
          className={dt.navBtn}
          aria-label="Last page"
        >
          <ChevronsRight className="h-4 w-4" />
        </button>
      </div>

      {/* Info text */}
      <span className={dt.footerText}>
        Showing {indexOfFirst + 1}–{indexOfLast} of {totalCount} entries
      </span>
    </div>
  );
}
