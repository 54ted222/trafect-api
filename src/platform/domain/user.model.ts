// 1. 領域模型介面
export interface UserModel {
  id: string;
  email: string;
  auth: UserAuth;
  profile?: UserProfile;
  nickName?: string;
  status: UserStatus;
  version: number;
}

// Auth 信息介面
export interface UserAuth {
  provider: AuthProvider[];
  password?: string;
}

// Profile 信息介面
export interface UserProfile {
  phone?: string;
  avatarUrl?: string;
}

// 2. 定義 User 領域模型相關 Enum
export enum AuthProvider {
  Password = 'password',
  Google = 'google',
}

export enum UserStatus {
  Active = 'active',
  Banned = 'banned',
}
