"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  LockIcon,
  CheckLineIcon,
} from "@/icons";
import { ChevronDown, ChevronLeft, Save } from "lucide-react";
import { toast } from "sonner";
import { roleService } from "@/services/roleService";
import type { ModuleItem } from "@/types/auth";
import type { ModulePermissionItem } from "@/types/role";
import { btn } from "@/styles/button";
import { dt } from "@/styles/dataTable";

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
        roleService.getModules(),
        roleService.getPermissions(roleCode),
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

      // Build permissions map for ALL modules (both standalone roots and children)
      const permMap: Record<string, Record<string, boolean>> = {};
      for (const mod of allModules) {
        const perm = rolePerms.find((p) => p.moduleCode === mod.code);
        permMap[mod.code] = {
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

      const res = await roleService.updatePermissions(roleCode, modules);
      if (res.data.success) {
        toast.success("บันทึกสิทธิ์สำเร็จ");
        await loadData();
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
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-brand-500" />
          <span>กำลังโหลดข้อมูล...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-brand-500">
              <LockIcon />
            </span>
            <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
              Module & Permission
            </h2>
          </div>
          <p className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">
            กำลังกำหนดสิทธิ์ให้กับ:{" "}
            <span className="font-bold text-brand-600 dark:text-brand-400">
              {roleCode}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          {saveMessage && (
            <span
              className={`text-sm font-bold ${saveMessage.type === "success" ? "text-success-600" : "text-error-600"}`}
            >
              {saveMessage.text}
            </span>
          )}
          <button
            onClick={() => {
              if (window.history.length > 1) {
                router.back();
              } else {
                router.push("/permission/roles");
              }
            }}
            className={`${btn.base} ${btn.secondary} ${btn.md}`}
          >
            <ChevronLeft className="h-4 w-4" />
            <span>ย้อนกลับ</span>
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className={`${btn.base} ${btn.primary} ${btn.md}`}
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
          </button>
        </div>
      </div>

      {/* Permission Table */}
      <div className={dt.wrapper}>
        <div className={dt.scrollArea}>
          <table className={dt.table}>
            <thead className={dt.thead}>
              <tr>
                <th className={`${dt.th} w-1/3`}>
                  Module Name
                </th>
                <th className={`${dt.thCenter} w-32`}>
                  Type
                </th>
                {["Access", "Create", "View", "Edit", "Delete"].map(
                  (action) => (
                    <th
                      key={action}
                      className={dt.thCenter}
                    >
                      {action}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className={dt.tbody}>
              {moduleGroups.map((group) => {
                const isExpanded = expandedGroups[group.code];
                return (
                  <React.Fragment key={group.code}>
                    {/* Group Header Row */}
                    <tr
                      onClick={() => {
                        if (group.children.length > 0) {
                          toggleGroup(group.code);
                        }
                      }}
                      className={`select-none transition-colors ${group.children.length > 0 ? "cursor-pointer" : ""
                        } ${isExpanded
                          ? "bg-brand-50/50 dark:bg-brand-900/20"
                          : "hover:bg-gray-50 dark:hover:bg-gray-800/50"
                        }`}
                    >
                      <td className={`border-l-4 py-3 pl-4 pr-4 font-bold text-gray-800 transition-all dark:text-white ${isExpanded && group.children.length > 0 ? "border-brand-500" : "border-transparent"
                        }`}>
                        <div className="flex items-center gap-2">
                          {group.children.length > 0 ? (
                            <div
                              className={`transition-transform duration-200 ${isExpanded ? "rotate-180 text-brand-500" : "text-gray-400"
                                }`}
                            >
                              <ChevronDown className="h-5 w-5" />
                            </div>
                          ) : (
                            <div className="w-5" />
                          )}
                          {group.title}
                        </div>
                      </td>
                      <td className={dt.tdCenter}>
                        <span className={`rounded-md border px-2 py-0.5 text-xs font-bold ${group.children.length > 0
                          ? "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400"
                          }`}>
                          {group.children.length > 0 ? "GROUP" : "BASIC"}
                        </span>
                      </td>
                      {group.children.length === 0 ? (
                        /* Render checkboxes for standalone roots */
                        ["access", "create", "view", "edit", "delete"].map((action) => {
                          const isChecked = permissions[group.code]?.[action] ?? false;
                          return (
                            <td key={action} className={dt.tdCenter}>
                              <div
                                onClick={() => togglePermission(group.code, action)}
                                className={`mx-auto flex h-6 w-6 cursor-pointer items-center justify-center rounded border transition-all ${isChecked
                                  ? "border-brand-500 bg-brand-500"
                                  : "border-gray-300 bg-white hover:border-brand-400 dark:border-gray-600 dark:bg-gray-800"
                                  }`}
                              >
                                <div className={`transition-all duration-200 ${isChecked ? "scale-100 opacity-100 text-white" : "scale-50 opacity-0"}`}>
                                  <CheckLineIcon className="h-4 w-4" />
                                </div>
                              </div>
                            </td>
                          );
                        })
                      ) : (
                        <td colSpan={5} className={dt.td}></td>
                      )}
                    </tr>

                    {/* Sub-module Items */}
                    {isExpanded &&
                      group.children.map((child) => (
                        <tr
                          key={child.code}
                          className={dt.tr}
                        >
                          <td className="border-l-4 border-transparent py-3 pl-12 pr-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                            {child.title}
                          </td>
                          <td className={dt.tdCenter}>
                            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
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
                                  className={dt.tdCenter}
                                >
                                  <div
                                    onClick={() =>
                                      togglePermission(child.code, action)
                                    }
                                    className={`mx-auto flex h-6 w-6 cursor-pointer items-center justify-center rounded border transition-all ${isChecked
                                      ? "border-brand-500 bg-brand-500"
                                      : "border-gray-300 bg-white hover:border-brand-400 dark:border-gray-600 dark:bg-gray-800"
                                      }`}
                                  >
                                    <div className={`transition-all duration-200 ${isChecked ? "scale-100 opacity-100 text-white" : "scale-50 opacity-0"}`}>
                                      <CheckLineIcon className="h-4 w-4" />
                                    </div>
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
