// 1. Merchant domain model
export interface MerchantModel {
  id: string;
  ownerId: string;
  partners?: MerchantPartner[];
  name: string;
  description?: string;
  info: MerchantInfo;
  status: MerchantStatus;
  version: number;
}

export interface MerchantPartner {
  merchantId: string;
  userId: string;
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
