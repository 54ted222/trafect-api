# Domain API 列表

## USER

### User 個人 API 列表

1. v POST /v1/platform/auth/sign-up : 註冊
2. v POST /v1/platform/auth/sign-in : 登入（帳密）
3. v POST /v1/platform/auth/change-password : 變更密碼（需舊密碼）
4. POST /v1/platform/auth/forgot : 忘記密碼 => 發送重設密碼郵件
5. POST /v1/platform/auth/reset : 重設密碼 => 透過郵件連結重設密碼

6. v POST /v1/platform/auth/sign-out : 登出（撤銷目前 session）
7. v POST /v1/platform/auth/refresh : 刷新 token
8. v POST /v1/platform/auth/revoke : 踢除其他裝置登入 => only support revoke all device

9. v GET /v1/platform/self/summary : 查詢我的登入使用者資訊（Get Me）
10. v GET /v1/platform/self/detail : 查詢我的個人資料（My Profile）
11. v PUT /v1/platform/self/detail : 更新我的個人資料（name/avatar）
12. DELETE /v1/platform/self/delete-account : 刪除/停用帳號

### Admin 管理 User API 列表

1. GET /v1/admin/platform/user/list : 查使用者列表
2. POST /v1/admin/platform/user/ban : 封鎖使用者
3. POST /v1/admin/platform/user/unban : 解鎖使用者
4. GET /v1/admin/platform/user/detail : 查詢我的個人資料（My Profile）
5. DELETE /v1/admin/platform/auth/delete : 刪除使用者

6. POST /v1/admin/platform/auth/reset-password : 重設使用者密碼（發送重設密碼郵件）
7. POST /v1/admin/platform/auth/revoke-all-user : 踢除使用者所有 session
8. POST /v1/admin/platform/auth/revoke : 踢除使用者所有 session

## MERCHANT

### Merchant API 列表

1. POST /v1/platform/merchant/create : 建立商戶
2. DELETE /v1/platform/merchant/delete : 刪除商戶（Soft Delete，Owner）
3. PUT /v1/platform/merchant/summary : 更新商戶基本資料
4. GET /v1/platform/merchant/summary : 查商戶基本資料

5. PUT /v1/platform/merchant/detail : 更新商戶詳細資料 (Owner)
6. GET /v1/platform/merchant/detail : 查商戶詳細 (Owner)

7. GET /v1/platform/merchant/list : 查我的商戶列表

### Admin API 列表

1. GET /v1/admin/platform/merchant/list : 查商戶列表（List All merchant）
2. DELETE /v1/admin/platform/merchant/delete : 刪除商戶（Delete，平台 admin）
3. POST /v1/admin/platform/merchant/ban : 封禁商戶（Ban，平台 admin）
4. POST /v1/admin/platform/merchant/unban : 解封商戶（Unban，平台 admin）

## MERCHANT Team API 列表

- 方案1 邀請碼
  1. GET /v1/platform/merchant/team/invite-code : 取得商戶邀請碼
  2. POST /v1/platform/merchant/team/reset-invite-code : 重置商戶邀請碼
  3. POST /v1/platform/merchant/team/join-by-invite-code : 輸入邀請碼加入商戶
- 方案2 email 邀請
  1.  POST /v1/platform/merchant/team/invite-by-email : 以 email 邀請加入商戶（owner）
  2.  POST /v1/platform/merchant/team/join-by-invite-link : 透過邀請連結加入商戶（invitee）
- 方案3 連結邀請 (採用此方案)
  1.  GET /v1/platform/merchant/team/invite-link : 取得商戶邀請連結（owner）
  2.  POST /v1/platform/merchant/team/join-by-invite-link : 透過邀請連結加入商戶（invitee）

1. DELETE /v1/platform/merchant/teams/remove : 移除 team partner（owner）
2. POST /v1/platform/merchant/teams/leave : team 成員自行退出（team）
3. GET /v1/platform/merchant/teams/list : 查商戶 team 清單

4. POST /v1/platform/merchant/teams/transfer-owner : 轉移 owner to partner（owner）

## SPACE

1. POST /v1/merchant/spaces/create : 商戶建立 space
2. DELETE /v1/merchant/spaces/delete : 刪除 space
3. PUT /v1/merchant/spaces/summary : 更新 space 詳細
4. GET /v1/merchant/spaces/summary : 查看 space 簡介
5. GET /v1/merchant/spaces/list : 查商戶 spaces 清單
