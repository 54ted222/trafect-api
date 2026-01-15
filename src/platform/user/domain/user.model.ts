// 1. 領域模型介面
export interface UserModel {
  id: number;
  email: string;
  nickName?: string;
  avatarUrl?: string;
  auth: UserAuth;
  isParntner: boolean;
  isMember: boolean;
  profile?: UserProfile;
  key?: string;
  status: UserStatus;
  version: number;
  updatedAt: Date;
  createdAt: Date;
  deletedAt?: Date;
}

// Auth 信息介面
export interface UserAuth {
  provider: UserAuthProvider;
  loginCount: number;
  lastLoginAt?: Date | null;
}

export interface UserAuthProvider {
  password?: {
    password: string;
  };
  google?: {
    id: string;
  };
}

// Profile 信息介面
export interface UserProfile {
  phone?: string;
}

// 2. 定義 User 領域模型相關 Enum
export enum UserStatus {
  Active = 'active',
  Inactive = 'inactive',
  Banned = 'banned',
}
