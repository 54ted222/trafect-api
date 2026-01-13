# Trafect Model

## User

```json
{
  "id": "",
  "email": "", // unique
  "nickName": "",
  "version": 1,
  "auth": {
    "provider": ["password", "google"], // password | google
    "password": ""
  },
  "profile": {
    // 非系統必須欄位
    "phone": "",
    "avatarUrl": ""
  },
  "status": "active" // active | inactive | banned
}
```

## Merchant

```json
{
  "id": "",
  "name": "",
  "description": "",
  "ownerId": "", // reference to User.id
  "collaboratorIds": [""], // reference to User.id

  "info": {
    "businessRegistrationNumber": "",
    "address": "",
    "contactEmail": "",
    "contactPhone": ""
  },
  // 申請狀態
  "application": {
    "status": "pending", // pending | approved | rejected
    "submittedAt": "", // ISO 8601 date string
    "reviewedAt": "", // ISO 8601 date string
    "reviewerId": "", // reference to User.id
    "rejectionReason": ""
  },
  // 狀態
  "status": "active" // 正常 active | 不可用 inactive | 停權 banned
}
```

```json
{
  "id": "",
  "name": "",
  "description": "",
  "ownerId": "", // reference to User.id
  "collaboratorIds": [""], // reference to User.id

  "info": {
    "businessRegistrationNumber": "",
    "address": "",
    "contactEmail": "",
    "contactPhone": ""
  },
  // 申請狀態
  "application": {
    "status": "pending", // pending | approved | rejected
    "submittedAt": "", // ISO 8601 date string
    "reviewedAt": "", // ISO 8601 date string
    "reviewerId": "", // reference to User.id
    "rejectionReason": ""
  },
  // 狀態
  "status": "active" // 正常 active | 不可用 inactive | 停權 banned
}
```

新增 Merchant DomainModel

api /merchant/create
使用者可以建立商戶
api /merchant/list
使用者可以查看自己所屬的商戶列表
api /merchant/detail
使用者可以查看特定商戶的詳細資訊
api /merchant/update
使用者可以更新特定商戶的資訊

## Brand

```json
{
  "id": "",
  "merchantId": "", // reference to Merchant.id
  "name": "",
  "description": "",
  "line": [
    {
      "id": "",
      "type": "line-provider",
      "secret": {
        "channelSecret": "",
        "channelAccessToken": ""
      },
      "status": "active" // active | inactive | suspended
    }
  ],
  "status": "active" // active | inactive | discontinued
}
```

## line-rich-menu

```json
{
  "current": {},

  "list": [
    {
      "id": "",
      "description": "",
      "richMenuList": [{ "setting": {}, "menuImageUrl": "" }]
    }
  ]
}
```
