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
  "ownerId": "", // reference to User.id
  // 商戶夥伴：獨立 table 儲存關聯，要做 foreign key 約束
  "partners": [
    {
      "userId": "", // reference to User.id
      "roles": ["owner", "staff"] // owner | staff
    }
  ],

  "name": "", // 商戶名稱
  "description": "", // 商戶描述
  "info": {
    "type": "corporate", // corporate | individual
    "taxId": "", // 必填，統一編號或身分證字號
    "name": "", // 必填，公司或個人名稱
    "email": "", // 必填，聯絡信箱
    "phone": "", // 必填，聯絡電話
    "address": "", // 公司或個人地址
    "website": "", // 官方網站
    "additionalInfo": "" // 其他補充資訊
  },

  // 狀態
  "status": "active" // 正常 active | 停用 inactive | 停權 banned | 刪除 deleted
}
```

新增 Merchant DomainModel

api GET /v1/merchant/list
使用者可以查看自己所屬的商戶列表與對應的角色，只能查詢狀態為(active,inactive,banned)

api POST /v1/merchant/create
使用者可以建立商戶，並成為該商戶的擁有者，需填寫 name 及 info 欄位
api DELETE /v1/merchant/delete?id={merchantId}
擁有者可以移除自己的商戶，商戶狀態改為 deleted，並移除所有夥伴關聯

api GET /v1/merchant/detail?id={merchantId}
擁有者可以查看特定商戶的詳細資訊，只有擁有者可以查看 info 欄位
api PUT /v1/merchant/detail
擁有者可以更新特定商戶的資訊 (name, description)

api POST /v1/merchant/partner/add
擁有者可以加入Partner至Merchant，只能指定其角色為 staff
api DELETE /v1/merchant/partner/remove?id={merchantId}&userId={userId}
擁有者可以從自己的Merchant移除Partner，不可以移除擁有者
api POST /v1/merchant/partner/leave
staff 可以自己離開商戶，擁有者不可以離開商戶

## 申請單 Application

```json
{
  "metadata": {
    "type": "application.merchant.active",
    "status": "pending", // pending | approved | rejected
    "submittedAt": "", // ISO 8601 date string
    "reviewedAt": "", // ISO 8601 date string
    "reviewerId": "", // reference to User.id
    "rejectionReason": ""
  },
  "payload": {}
}
```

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
