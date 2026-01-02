# Permission Documentation

## Role

```json
{
  "id": "",
  "name": "",
  "description": "",

  "type": "base", // base | admin | merchant
  "ownerId": "id", // if owner is merchant, merchantId is required

  "permission": {
    "codeset": ["id"],
    "resource": ["merchant.(merchantId):subresource.id"]
  }
}
```

## CodeSet 給用戶設定的最小單位

```json
{
  "id": "",
  "name": "",
  "description": "",
  "code": ["project.module.function"]
}
```
