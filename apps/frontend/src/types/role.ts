export interface RoleListItem {
  code: string;
  description: string | null;
  userCount: number;
}

export interface CreateRoleRequest {
  code: string;
  description: string;
}

export interface RolePermission {
  roleCode: string;
  modules: ModulePermissionItem[];
}

export interface ModulePermissionItem {
  moduleCode: string;
  isAccess: boolean;
  isCreate: boolean;
  isEdit: boolean;
  isView: boolean;
  isDelete: boolean;
}
