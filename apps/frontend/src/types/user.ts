export interface UserListItem {
  id: string;
  username: string | null;
  roleCode: string;
  roleDescription: string | null;
  fname: string | null;
  lname: string | null;
  email: string | null;
  isActive: boolean;
  loginAttemptCount: number;
}

export interface UserDetail extends UserListItem {
  phone: string | null;
  lastLogin: string | null;
  createdAt: string | null;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  fname: string;
  lname: string;
  email: string;
  roleCode: string;
  isActive: boolean;
}

export interface UpdateUserRequest {
  fname?: string;
  lname?: string;
  email?: string;
  phone?: string;
  roleCode?: string;
  isActive?: boolean;
}

export interface ChangePasswordRequest {
  newPassword: string;
}

export interface RoleOption {
  code: string;
  description: string | null;
}
