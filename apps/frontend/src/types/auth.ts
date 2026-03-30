export interface LoginRequest {
  usernameOrEmail: string;
  password: string;
}

export interface ActiveSessionInfo {
  deviceInfo: string | null;
  ipAddress: string | null;
  createdAt: string;
  lastActivityAt: string;
}

export interface LoginResponse {
  token: string | null;
  user: UserInfo | null;
  modules: ModuleItem[];
  hasActiveSession: boolean;
  activeSession: ActiveSessionInfo | null;
}

export interface UserInfo {
  id: string;
  username: string | null;
  title: string | null;
  fname: string | null;
  lname: string | null;
  email: string | null;
  roleCode: string;
  roleDescription: string | null;
}

export interface ModulePermissions {
  isAccess: boolean;
  isCreate: boolean;
  isEdit: boolean;
  isView: boolean;
  isDelete: boolean;
}

export interface ModuleItem {
  code: string;
  parentId: string | null;
  title: string | null;
  subTitle: string | null;
  moduleType: string | null;
  path: string | null;
  icon: string | null;
  sort: number | null;
  permissions: ModulePermissions;
  children: ModuleItem[];
}

export interface ApiResponse<T> {
  success: boolean;
  message: string | null;
  data: T | null;
  errors: string[] | null;
}
