# Trafect Model

## User

```json
{
  "id": "",
  "email": "", // unique
  "auth": {
    "provider": "google", // password | google
    "password": ""
  },
  "profile": {
    // 非系統必須欄位
    "phone": "",
    "nickName": "",
    "avatarUrl": ""
  },
  "status": "active", // active | inactive | banned
  "roles": [""] // reference to Role.id
}
```

## Merchant

```json
{
  "id": "",
  "name": "",
  "description": "",
  "ownerId": "", // reference to User.id
  "memberId": [""], // reference to User.id
  "status": "active" // active | inactive | suspended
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
