export enum ReturnCode {
  // Success
  Success = 'success',

  // Common Errors
  ServerError = 'server.error', // 伺服器錯誤
  ClientError = 'client.error', // 客戶端錯誤

  // User Module Errors
  UserEmailExists = 'user.email_exists', // Email 已存在
  UserInvalidEmail = 'user.invalid_email', // 無效的 Email
  UserInvalidPassword = 'user.invalid_password', // 無效的密碼
  UserCreated = 'user.created', // 使用者已建立
  UserNotFound = 'user.not_found', // 使用者不存在
}
