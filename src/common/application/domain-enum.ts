export enum DomainCommand {
  User_Register = 'command.user.register',
  User_Login = 'command.user.login',
  User_UpdateProfile = 'command.user.update_profile',
  Merchant_Create = 'command.merchant.create',
  Merchant_Delete = 'command.merchant.delete',
  Merchant_UpdateDetail = 'command.merchant.update_detail',
  Merchant_AddPartner = 'command.merchant.add_partner',
  Merchant_RemovePartner = 'command.merchant.remove_partner',
  Merchant_LeavePartner = 'command.merchant.leave_partner',
}

export enum DomainEvent {
  User_Registered = 'event.user.registered',
  User_ProfileUpdated = 'event.user.profile_updated',
  User_LoggedIn = 'event.user.logged_in',
  Merchant_Created = 'event.merchant.created',
  Merchant_Deleted = 'event.merchant.deleted',
  Merchant_DetailUpdated = 'event.merchant.detail_updated',
  Merchant_PartnerAdded = 'event.merchant.partner_added',
  Merchant_PartnerRemoved = 'event.merchant.partner_removed',
  Merchant_PartnerLeft = 'event.merchant.partner_left',
}

export enum StreamType {
  User = 'stream.user',
  Merchant = 'stream.merchant',
}

export enum DomainQuery {
  User_Profile = 'query.user.profile',
  Merchant_List = 'query.merchant.list',
  Merchant_Detail = 'query.merchant.detail',
}
