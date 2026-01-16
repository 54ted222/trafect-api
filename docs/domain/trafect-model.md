# Trafect Model

## TODO

"idempotencyKey": "unique-key-123", // 幂等鍵，防止重複事件
uk2: (idempotencyKey) WHERE idempotencyKey IS NOT NULL

UserEntity 要加入最後登入時間

## User

- User

```json
{
  "id": 1,
  "email": "", // unique
  "nickName": "",
  "avatarUrl": "",

  // 登入資訊
  "auth": {
    "provider": {
      "password": {
        "password": ""
      }
    }, // password | google
    "loginCount": 0,
    "lastLoginAt": "2024-01-01T00:00:00Z"
  },

  "isParntner": false, // 是否為商戶夥伴
  "isMember": false, // 是否為會員

  // 敏感個資資訊，加密存儲
  "profile": {
    "phone": ""
  },
  "key": "", // 用於加密 profile 的 key
  "status": "active", // active | inactive | banned
  "version": 1,
  "updatedAt": "2024-01-01T00:00:00Z",
  "createdAt": "2024-01-01T00:00:00Z",
  "deletedAt": "2024-01-01T00:00:00Z" // 軟刪除時間
}
```

## Token

- Token Model

```json
{
  "id": 1, // 自動遞增流水號
  "reflashToken": "", // 必填 reflash token jwt
  "device": "", // 必填 裝置識別
  "userId": 1, // 唯一識別 reference to User.id
  "payload": {}, // jsonb
  "revokedAt": "2024-01-01T00:00:00Z", // session 被撤銷時間
  "expiresAt": "2024-01-01T00:00:00Z", // 必填 session 過期時間
  "updatedAt": "2024-01-01T00:00:00Z",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

uk: (userId, device) // 呼叫API時使用
idx: (expiresAt) where revokedAt IS NOT NULL

```typescript
// jwt payload data included {userId:ProfileSecurity.create(key).encrypt(userId).value, device, type};

session.revokeAllSessions({
  userId,
  type, // optional, default all types
  device, // optional, default all devices
}); // private
const refreshToken = session.createRefreshToken(userId, device);

session.verifyRefreshToken(refreshToken); //private, verify jwt token only
const accessToken = session.createAccessToken(refreshToken);

// verify jwt token only
const tf = session.verifyAccessToken(accessToken);

// for cron job
session.cleanUpExpiredTokens();

// if token not found, then create new session
// if token is revoked or expired, then throw error
// if token is refresh token, then throw error
const session = session.ensureSessionExists(token);
```

## Event Sourcing

- PlatformEventStreamHead

```json
{
  "streamType": "User", // Aggregate Type
  "streamId": "", // Aggregate ID
  "currentVersion": 1, // 最新的 Aggregate Version
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

pk: (streamType, streamId)
constraint：currentVersion >= 0

使用悲觀鎖 (SELECT ... FOR UPDATE)

- PlatformEventStore

```json
{
  "id": 1, // pk 自動遞增流水號
  "uuid": "", // 必填 auto-generated uuid v4

  "streamType": "User", //必填 事件所屬的 Aggregate Type， StreamType 使用 ModuleEnum 定義
  "streamId": "", //必填 事件所屬的 Aggregate ID
  "version": 1, //必填 事件所屬的 Aggregate Version 從 1 開始遞增
  "name": "", // 必填 事件名稱

  "occurredAt": "2024-01-01T00:00:00Z", // DEFAULT now()

  "metadata": {
    "correlationId": "", // 選填 同一條業務流程（Business Flow / Trace）共用的 uuid
    "causationId": "" // 選填 被哪一個前一個事件 / 命令造成的 uuid
  }, // jsonb 不含上面的 metadata
  "payload": {}, // jsonb

  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

StreamType 使用 ModuleEnum 定義

pk: (id, occurredAt)
idx: (occurredAt, streamType)
uk1: (streamType, streamId, version)

// 未來規劃 idx: (metadata->correlationId, id, occurredAt) WHERE correlationId IS NOT NULL
// 未來規劃 partitioned by: range(occurredAt) INTERVAL '1 month' 後 uk1, uk2,只針對當月資料與前一個月建立索引,歷史資料只建立 uk1

## Bath JOB

```json
{
  "id": 1, // 自動遞增流水號
  "code": "", // 投影代碼 唯一識別
  "name": "", // 投影名稱
  "status": "running", // running | paused（暫停） | failed (等待重試) | startup(啟動)
  "maxRetry": 5, // 最大重試次數 -1 表示無限重試
  "currentRetry": 0, // 當前重試次數
  "retryInterval": 60, // 重試間隔秒數，參考 last_updated_at

  "type": "projection", // projection | other types
  "lastEventId": 100, // 最後處理的 event_store_events.id default 0
  // jsonb array maxItems > max(maxRetry,20)
  "logs": [
    {
      "level": "info", // info | warning | error
      "timestamp": "2024-01-01T00:00:00Z",
      "message": "Projection started"
    }
  ],

  "updatedAt": "2024-01-01T00:00:00Z",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

uk: (code)
code 使用 ModuleEnum 定義

## User

```json
{
  "id": 1,
  "email": "", // unique
  "nickName": "",
  "avatarUrl": "",

  // 登入資訊
  "auth": {
    "provider": {
      "password": {
        "password": ""
      }
    }, // password | google
    "loginCount": 0,
    "lastLoginAt": "2024-01-01T00:00:00Z"
  },

  "isParntner": false, // 是否為商戶夥伴
  "isMember": false, // 是否為會員

  // 敏感個資資訊，加密存儲
  "profile": {
    "phone": ""
  },
  "key": "", // 用於加密 profile 的 key
  "status": "active", // active | inactive | banned
  "version": 1,
  "updatedAt": "2024-01-01T00:00:00Z",
  "createdAt": "2024-01-01T00:00:00Z",
  "deletedAt": "2024-01-01T00:00:00Z" // 軟刪除時間
}
```

## Merchant

```json
{
  "id": 1,
  "ownerId": 1, // reference to User.id
  // 商戶夥伴：獨立 table 儲存關聯，要做 foreign key 約束
  "partners": [
    {
      "userId": 1, // reference to User.id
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
    "reviewerId": 1, // reference to User.id
    "rejectionReason": ""
  },
  "payload": {}
}
```

## Brand

```json
{
  "id": 1,
  "merchantId": 1, // reference to Merchant.id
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
