// 1. Merchant domain model
export interface MerchantModel {
  id: number;
  ownerId: number;
  partners?: MerchantPartner[];
  name: string;
  description?: string;
  info: MerchantInfo;
  status: MerchantStatus;
  version: number;
}

export interface MerchantPartner {
  merchantId: number;
  userId: number;
  roles: MerchantPartnerRole[];
}

export interface MerchantInfo {
  type: MerchantInfoType;
  taxId: string;
  name: string;
  email: string;
  phone: string;
  address?: string;
  website?: string;
  additionalInfo?: string;
}

export enum MerchantPartnerRole {
  Owner = 'owner',
  Staff = 'staff',
}

export enum MerchantInfoType {
  Corporate = 'corporate',
  Individual = 'individual',
}

export enum MerchantStatus {
  Active = 'active',
  Inactive = 'inactive',
  Banned = 'banned',
  Deleted = 'deleted',
}
