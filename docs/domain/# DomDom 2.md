# DomDom 2.0

房地產 買賣及租賃平台 功能列表

## 開發計劃與流程

### 開發週期與會議

- 每2週進行一次 Sprint 開發週期，2 個 Sprint 加一週整合測試與修正，提供一個Beta版本發布。
- 每12週（一季），進行一次release版本發布，發布前進兩週功能測試與修正，確保版本的穩定性與可靠性。
- 備註：若Beta版本測試結果良好，且業務功能完整，則可直接進行release版本發布。
- 每週兩次團隊會議，檢視開發進度與討論問題。

- 一年度開發計劃，功能開發4次大迭代每次迭代約12週時間，有四次release版本發布(v2.1, v2.2, v2.3, v2.4)
  - 1-2wk: v1 既有功能分析、需求收集、開發人員敲定
  - 3-4wk: v2 系統架構設計、技術選型、專案建構、定義第一版 v2.1 版本 MVP 功能列表
  - 5-16wk: v2.1 開發、測試、發布
  - 17-28wk: v2.2 開發、測試、發布
  - 29-40wk: v2.3 開發、測試、發布
  - 41-52wk: v2.4 開發、測試、發布

### 開發角色與流程

- 角色：
  - Business Analyst(BA)
  - Architect(Arch)
  - Visual Design(VD)
  - UI/UX Designer(UX)
  - Devops Engineer(Devops)
  - Backend Developer(Backend)
  - Frontend Developer(Frontend)
  - Mobile Developer(Mobile)
  - QA Engineer(QA)

1. 需求分析與設計
   - BA, Arch 進行需求分析與系統架構設計
   - UX 進行流程設計與線框圖設計，接續 VD與 UI 進行視覺與介面設計
   - Arch 排定 Sprint 開發計劃與任務分配
2. 功能開發: 根據Sprint計劃進行功能開發與測試
   - Devops 負責系統管線部署、維運、監控、預算評估
   - Backend 負責 API 開發與維護、資料庫設計與維護
   - Frontend 負責前端頁面開發與維護、系統網站開發與維護
   - Mobile 負責移動端開發與維護、App 開發與維護
3. 測試與發布 (測試週)
   - QA, Developer 負責功能測試與修正
   - Devops 負責版本發布與部署

### 系統架構候選

- database： RDS(PostgreSQL/MongoDB 待定), S3(圖片/文件儲存), ElastiCache(Redis 待定), RebbitMQ (待定), OpenSearch (待定)
- Api： NestJS (TypeScript)
- CronJob： NestJS (TypeScript) + BullMQ (待定)
- Frontstage： React (TypeScript) + NextJS
- Backstage： React (TypeScript) + React Router (SSR or CSR 待定) + shadcn/ui
- Devops： Terraform + Github Actions(待定) + CodePipeline + CodeBuild + ECR
- Deploy：Docker + ECS + Application Load Balancer + API Gateway + CloudFront + Route53 + ACM
- APP: Flutter WebView
- Watch：CloudWatch

## 現行 V1 問題

1. 國外訪問嚴重 Lag, 無快取
2. 不合理功能設計，如：
   - 新建案內容不多卻提供極多的篩選條件
   - 奇怪的Loading動畫等
   - 每次都入都需要OTP
   - 中文模式下有韓文
3. 後台使用體驗差

## V5 功能列表(等待討論)

### 用戶(End User)

#### 未登入用戶(Guest)

- 站內信：聯絡我們
- 社會組織的回饋

#### 個人中心(User)

- 通知中心
- 個人資料
- 個人設定
  - 密碼更改
  - email 訂閱管理
- 聊天室
- 收藏列表
- 站內信: 用戶反饋
- 申請建立商戶

### 商戶(Merchant)

#### 商戶儀表板(Dashboard)

- 個人化儀表板
  - 商戶資訊
  - 個人資訊
- 平台公告訊息

#### 房源管理

- 房源: 上架下架
- 專案
- 新建案
- 聊天室：客戶諮詢 & 自身諮詢
- 經理人評分

#### 商戶管理

- 協作夥伴管理 (工作人員經理/員工管理)
- 商戶設定

#### 商城交易

- 點數商城
- 點數交易 & 紀錄
- 充值與點數錢包

### 平台(Platform)

#### 用戶管理

- 用戶管理
  - OTP 管理 (Google Authenticator)
  - 封鎖
  - 標籤: 新刪改
  - 通知中心:查看用戶通知紀錄
- 聊天室:平台與用戶聊天

#### 房源管理

- 房源管理: 上架、下架、授權
- 專案管理: 上架、下架、授權
- 新建案管理: 上架、下架、授權
- 設施管理

#### 商戶管理

- 商戶管理
  - 封鎖
- 商戶錢包
- 充值設定
  - 人工充值點數+變更紀錄
  - PayMe費用配置+變更紀錄

#### 點數商城管理

- 產品類型
- 房源套餐管理
- 推送發布套餐管理
- 系統費用配置+變更紀錄

- 商城交易紀錄

#### 平台管理

- 權限管理
- 發送平台公告訊息給商戶
- 黑名單關鍵字列表
- 站內信：用戶反饋、聯絡我們
- 社會組織的回饋

#### 網站管理

- 横幅區塊管理
- 代理區塊管理
- 常見區塊問題
- 條款區塊管理
  - 條款與條件
  - 隱私權政策
  - 爭議解決
  - 業主服務協議
  - 租賃協議
  - 營運規定

#### 市場統計報表

- 賣租 總數量
- 各產品類型 總數量
- 各產品類型 總數量漲跌百分比
- 各產品類型 平均售價
- 各產品類型 平均租價
- 瀏覽量最高 5套待售房產
- 瀏覽量最高 5個出租房源
- 按地區劃分 待售房源數量
- 按地區劃分 出租房源數量
- 按地區劃分 平均售價
- 按地區劃分 平均租金
