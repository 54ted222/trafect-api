export enum ReturnCode {
  // Success
  Success = 'success',

  // Common Errors
  ServerError = 'server.error', // 伺服器錯誤
  ClientError = 'client.error', // 客戶端錯誤
  ServerRetryable = 'server.retryable', // 可重試的伺服器錯誤

  // User Module Errors
  UserEmailExists = 'user.email_exists', // Email 已存在
  UserInvalidEmail = 'user.invalid_email', // 無效的 Email
  UserInvalidPassword = 'user.invalid_password', // 無效的密碼
  UserCreated = 'user.created', // 使用者已建立
  UserNotFound = 'user.not_found', // 使用者不存在
  UserInvalidCredentials = 'user.invalid_credentials', // 無效的憑證

  // Merchant Module Errors
  MerchantNotFound = 'merchant.not_found', // 商戶不存在
  MerchantForbidden = 'merchant.forbidden', // 無權限
  MerchantInvalidStatus = 'merchant.invalid_status', // 無效狀態
  MerchantPartnerExists = 'merchant.partner_exists', // 夥伴已存在
  MerchantPartnerNotFound = 'merchant.partner_not_found', // 夥伴不存在
  MerchantOwnerRequired = 'merchant.owner_required', // 需要擁有者權限
  MerchantOwnerCannotLeave = 'merchant.owner_cannot_leave', // 擁有者不可離開
}
