# Permission Documentation

## Domain Models

### Policy

```json
{
  "id": "",

  "target": "merchant", // base |  merchant  |  platform
  "targetId": "", // reference to Merchant.id

  "permissions": {
    "default": [""], // reference to Permission.id
    "merchant": [""], // reference to Permission.id
    "constraint": [""], // reference to Permission.id

    "inactive": [""] // reference to Permission.id
  },

  "roles": [
    {
      "id": "",
      "name": "owner",
      "users": [""] // reference to User.id
    },
    {
      "id": "",
      "name": "member",
      "users": [""] // reference to User.id
    }
  ]
}
```

### Permission 給User設定的最小單位

```json
{
  "id": "",
  "name": "",
  "description": "",

  "type": "base | default | merchant | custom | constraint | platform",
  "ownerId": "", // reference to policy.id if type is custom

  "effect": "allow", // allow | deny
  "subjects": ["type:target.id", "user:User.id", "role:policy.roleId"],
  "actions": ["module.function-group"],
  "resources": ["v1:service:resource.id"]
}
```

### Action 給User設定的最小單位

```json
{
  "id": "group.(list|read | create|modify|delete)",
  "name": "",
  "description": "",
  "code": ["project.module.codeId"]
}
```
