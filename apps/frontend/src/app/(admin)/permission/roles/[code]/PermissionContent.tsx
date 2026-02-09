"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  LockIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  CheckLineIcon,
} from "@/icons";
import api from "@/lib/api";
import type { ApiResponse, ModuleItem } from "@/types/auth";
import type { RolePermission, ModulePermissionItem } from "@/types/role";

interface ModuleGroup {
  code: string;
  title: string;
  children: ModuleItem[];
}

export default function PermissionContent({
  roleCode,
}: {
  roleCode: string;
}) {
  const router = useRouter();
  const [moduleGroups, setModuleGroups] = useState<ModuleGroup[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  );
  const [permissions, setPermissions] = useState<
    Record<string, Record<string, boolean>>
  >({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [modulesRes, permissionsRes] = await Promise.all([
        api.get<ApiResponse<ModuleItem[]>>("/role/modules"),
        api.get<ApiResponse<RolePermission>>(
          `/role/${roleCode}/permissions`
        ),
      ]);

      const allModules = modulesRes.data.data || [];
      const rolePerms = permissionsRes.data.data?.modules || [];

      // Build groups: modules with no parentId are groups, rest are children
      const parentModules = allModules.filter((m) => !m.parentId);
      const childModules = allModules.filter((m) => m.parentId);

      const groups: ModuleGroup[] = parentModules.map((parent) => ({
        code: parent.code,
        title: parent.title || parent.code,
        children: childModules
          .filter((c) => c.parentId === parent.code)
          .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0)),
      }));

      setModuleGroups(groups);

      // First group auto-expanded
      const expanded: Record<string, boolean> = {};
      groups.forEach((g, i) => {
        expanded[g.code] = i === 0;
      });
      setExpandedGroups(expanded);

      // Build permissions map
      const permMap: Record<string, Record<string, boolean>> = {};
      for (const child of childModules) {
        const perm = rolePerms.find((p) => p.moduleCode === child.code);
        permMap[child.code] = {
          access: perm?.isAccess ?? false,
          create: perm?.isCreate ?? false,
          view: perm?.isView ?? false,
          edit: perm?.isEdit ?? false,
          delete: perm?.isDelete ?? false,
        };
      }
      setPermissions(permMap);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [roleCode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleGroup = (groupCode: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupCode]: !prev[groupCode],
    }));
  };

  const togglePermission = (moduleCode: string, action: string) => {
    setPermissions((prev) => ({
      ...prev,
      [moduleCode]: {
        ...prev[moduleCode],
        [action]: !prev[moduleCode]?.[action],
      },
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setSaveMessage(null);

      const modules: ModulePermissionItem[] = Object.entries(permissions).map(
        ([moduleCode, perms]) => ({
          moduleCode,
          isAccess: perms.access ?? false,
          isCreate: perms.create ?? false,
          isView: perms.view ?? false,
          isEdit: perms.edit ?? false,
          isDelete: perms.delete ?? false,
        })
      );

      const res = await api.put<ApiResponse<object>>(
        `/role/${roleCode}/permissions`,
        modules
      );
      if (res.data.success) {
        setSaveMessage({ type: "success", text: "บันทึกสิทธิ์สำเร็จ" });
        setTimeout(() => setSaveMessage(null), 3000);
      }
    } catch {
      setSaveMessage({
        type: "error",
        text: "เกิดข้อผิดพลาดในการบันทึก",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400">
        Loading...
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-col items-center justify-between gap-4 px-0 pt-2 md:flex-row">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push("/permission/roles")}
            className="rounded-2xl border border-slate-200 bg-white p-3 text-slate-600 shadow-sm transition-all hover:bg-slate-100 active:scale-90 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
          >
            <ChevronLeftIcon />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-blue-600">
                <LockIcon />
              </span>
              <h1 className="text-2xl font-black uppercase tracking-tight text-slate-800 dark:text-white">
                Module & Permission
              </h1>
            </div>
            <p className="text-sm font-bold text-slate-500 dark:text-gray-400">
              กำลังกำหนดสิทธิ์ให้กับ:{" "}
              <span className="ml-1 rounded-md border border-blue-100 bg-blue-50 px-2 py-0.5 text-[#004a99] dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                {roleCode}
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          {saveMessage && (
            <span
              className={`text-sm font-bold ${saveMessage.type === "success" ? "text-emerald-600" : "text-red-600"}`}
            >
              {saveMessage.text}
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center space-x-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-10 py-3.5 text-sm font-black text-white shadow-xl transition-all hover:bg-emerald-600 active:scale-95 disabled:opacity-50"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
            <span>{saving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>

      {/* Permission Table */}
      <div className="mb-12 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-gray-700 dark:bg-gray-800">
                <th className="w-1/3 px-8 py-6 text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-gray-400">
                  Module Name
                </th>
                <th className="w-32 px-6 py-6 text-center text-[11px] font-black uppercase text-slate-500 dark:text-gray-400">
                  Type
                </th>
                {["Access", "Create", "View", "Edit", "Delete"].map(
                  (action) => (
                    <th
                      key={action}
                      className="px-4 py-6 text-center text-[11px] font-black uppercase text-slate-500 dark:text-gray-400"
                    >
                      {action}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-gray-700">
              {moduleGroups.map((group) => {
                const isExpanded = expandedGroups[group.code];
                return (
                  <React.Fragment key={group.code}>
                    {/* Group Header Row */}
                    <tr
                      onClick={() => toggleGroup(group.code)}
                      className={`cursor-pointer select-none transition-colors ${
                        isExpanded
                          ? "bg-blue-50/30 dark:bg-blue-900/10"
                          : "bg-white hover:bg-slate-50 dark:bg-gray-900 dark:hover:bg-gray-800"
                      }`}
                    >
                      <td className="border-l-4 border-transparent px-8 py-5 font-black text-slate-800 transition-all active:border-blue-600 dark:text-white">
                        <div className="flex items-center">
                          <div
                            className={`mr-3 rounded-lg p-1 transition-all ${
                              isExpanded
                                ? "rotate-180 bg-blue-600 text-white shadow-md"
                                : "bg-slate-100 text-slate-400 dark:bg-gray-700 dark:text-gray-500"
                            }`}
                          >
                            <ChevronDownIcon />
                          </div>
                          {group.title}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <span className="rounded-md border border-indigo-100 bg-indigo-50 px-3 py-1 text-[9px] font-black uppercase tracking-wider text-indigo-700 dark:border-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400">
                          GROUP
                        </span>
                      </td>
                      <td colSpan={5} className="px-4 py-5"></td>
                    </tr>

                    {/* Sub-module Items */}
                    {isExpanded &&
                      group.children.map((child) => (
                        <tr
                          key={child.code}
                          className="group transition-colors hover:bg-blue-50/20 dark:hover:bg-gray-800/50"
                        >
                          <td className="border-l-4 border-blue-400/20 py-5 pl-16 pr-8 text-sm font-bold text-slate-600 dark:text-gray-300">
                            {child.title}
                          </td>
                          <td className="px-6 py-5 text-center">
                            <span className="rounded-md border border-emerald-100 bg-emerald-50 px-3 py-1 text-[9px] font-black uppercase tracking-wider text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                              BASIC
                            </span>
                          </td>

                          {["access", "create", "view", "edit", "delete"].map(
                            (action) => {
                              const isChecked =
                                permissions[child.code]?.[action] ?? false;
                              return (
                                <td
                                  key={action}
                                  className="px-4 py-5 text-center"
                                >
                                  <div
                                    onClick={() =>
                                      togglePermission(child.code, action)
                                    }
                                    className={`mx-auto flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border-2 transition-all ${
                                      isChecked
                                        ? "scale-110 border-blue-600 bg-blue-600 shadow-md"
                                        : "border-slate-200 bg-white hover:border-blue-400 dark:border-gray-600 dark:bg-gray-800"
                                    }`}
                                  >
                                    <span
                                      className={`text-white transition-all duration-200 ${
                                        isChecked
                                          ? "scale-100 opacity-100"
                                          : "scale-50 opacity-0"
                                      }`}
                                    >
                                      <CheckLineIcon />
                                    </span>
                                  </div>
                                </td>
                              );
                            }
                          )}
                        </tr>
                      ))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
