# 專案開發規範文件

## Overview

1. 這是該專案的開發規範與說明文件。
2. 本專案採用 NestJS 框架，並遵循 四層架構 (Four-Layer Architecture) 設計原則。
3. 專案結構分為多個模組 (Module)，每個模組負責特定的業務邏輯。
4. 使用 CQRS (Command Query Responsibility Segregation) 模式區分讀寫操作。
5. 使用 Event Sourcing 記錄系統中的所有狀態變更，事件儲存在事件存儲 (Event Store) 中，並可用於重建系統狀態。

## 四層架構 (Four-Layer Architecture)

1. 入口層 (Entrypoint Layer)
   - 由基礎設施層分出來，專責外部觸發相關。
   - 負責接收與處理外部請求、事件或排程，將觸發轉發至應用層、驗證請求並返回響應。
   - 主要組件：Restful、GraphQL、GRPC、Event Handler、Scheduler 等。
   - 依賴：應用層、領域層、基礎設施層。
1. 應用層 (Application Layer)
   - 負責協調業務邏輯，調用領域層的服務。
   - 主要組件：Use Case、DTO、Application Service 等。
   - 處理 Model 的相關業務邏輯
   - 依賴：領域層與基礎設施層。
1. 領域層 (Domain Layer)
   - 該層可以省略，視模組需求而定。
   - 負責核心業務邏輯與規則。
   - 只與應用層交互。
   - 主要組件：Model、Entity、Value Object、Domain Service、Domain Event 等。
   - 依賴： 無。
1. 基礎設施層 (Infrastructure Layer)
   - 負責與外部系統的交互，如資料庫、第三方服務等。
   - 處理 Model 與 Entity 的轉換與存取，例如: 回傳時會轉換成Model。
   - 避免 Infrastructure 層直直接暴露給其他層使用，應透過 function 或 callback 來進行存取。
   - 主要組件：Repository、ORM Entity、External API Client 等。
   - 依賴：領域層。

## 程式結構 (Project Structure)

`main.ts`: 根據環境變數 (RUN_TYPE) 載入不同模組，app.consumer.module.ts, app.restful.module.ts, app.scheduler.module.ts
`app.core.module.ts`：引用所有 app.core.module.ts
`app.consumer.module.ts`：引用 app.core.module.ts，所有 module-name.restful.module.ts
`app.restful.module.ts`：引用 app.core.module.ts，所有 module-name.consumer.module.ts
`app.scheduler.module.ts`：引用 app.core.module.ts，所有 module-name.scheduler.module.ts

```
.evn.example # 環境變數範例檔案
test # e2e 測試相關檔案
src
├── some-module
│   └── *.module.ts # 模組
├── migrations
|   ├── fake # 假資料遷移檔案
│   │   └── {timestamp}-fake-{fake-name}.ts # 假資料, 測試用, 需判斷環境 NODE_ENV, MIGRATION_FAkE
│   ├── {timestamp}-init.ts # 初始結構
│   ├── {timestamp}-schema-{description}.ts # 結構
│   └── {timestamp}-data-{description}.ts # 資料
├── common # 共用模組，提供給其他模組使用的共用功能
│   ├── shared # 共用程式碼
│   ├── application
│   ├── domain
│   ├── entrypoint
│   └── infrastructure
├── core
│   ├── config # 配置相關
│   ├── database # 資料庫配置相關
│   ├── services # core 專用服務
│   ├── utils # core 專用工具函式
│   ├── app.core.module.ts # 核心模組
│   ├── app.consumer.module.ts # 事件消費模組
│   ├── app.restful.module.ts # RESTful API 模組
│   └── app.scheduler.module.ts # 排程模組
└── main.ts # 程式唯一進入點，啟動 NestJS 應用

```

## 模組結構 (Module Structure)

1. `(action-name)` 表示具體的操作名稱，如 `create-user`、`get-order` 等
   1. 遵守 kebab-case 命名規範、動詞-名詞結構。
   2. 遵守 one file, one action, multiple type/dto 原則，每個檔案只包含一個操作並且與相關型別定義在一起。
2. `(model-name)` 表示具體的模型名稱，如 `user`、`order` 等。
   1. 遵守 kebab-case 命名規範、單數形式。
   2. 遵守 one file, one model, multiple class 原則，每個檔案只包含一個模型完整定義。
3. `(group-name)` 表示功能分類群組名稱，如 `user`、`merchant` 等。
   1. 遵守 kebab-case 命名規範。
   2. 用於將相關功能模組進行分類與組織，提升專案結構的可讀性與維護性。

4. 模組檔案說明：
   - `module-name.core.module.ts`：負責組裝本模組，匯出對外接口(Facade)，提供給其他模組使用，引入基礎設施層、領域層、應用層、外部模組等相關依賴
   - `module-name.restful.module.ts`：負責處理 HTTP 請求，引入 entrypoint 的相關 controller 與 module-name.core.module.ts
   - `module-name.consumer.module.ts`：負責處理事件消費，引入 entrypoint 的相關 consumer 與 module-name.core.module.ts
   - `module-name.scheduler.module.ts`：負責處理定時任務，引入 entrypoint 的相關 cronjob 與 module-name.core.module.ts

5. 模組目錄結構範例：

```
module-name
 ├── module-name.core.module.ts # 核心模組
 ├── module-name.restful.module.ts # RESTful模組
 ├── module-name.consumer.module.ts # 事件消費模組
 ├── module-name.scheduler.module.ts # 排程模組
 |
 ├── shared # 可選，共用模組，提供給本模組內其他模組使用的共用功能
 ├── (group-name) # 功能分類群組
 └── (group-name) # 功能分類群組
      ├── tests # 測試程式碼
      |   ├── mocks # 模擬物件
      |   └── (unit-group) # 單元測試
      |       └── (test-name).spec.ts
      ├── entrypoint # 入口層
      |   ├── (action-name).facade.ts # 提供給其他模組使用的統一接口
      |   ├── (action-name).cronjob.ts # 排程任務
      |   ├── (action-name).consumer.ts # 事件處理器
      |   └── (action-name).controller.ts # RESTful 控制器
      ├── application # 應用層
      |   ├── (action-name).command.ts # 變更資料的操作
      |   ├── (action-name).query.ts # 僅限讀取資料的操作
      |   └── (action-name).service.ts # 共用的業務邏輯
      ├── domain # 可選，領域層
      |   ├── (model-name).event.ts # 領域事件
      |   ├── (model-name).model.ts # 聚合根資料模型
      |   ├── (action-name).action.ts # 聚合根模型的行為
      |   └── *.value.ts # 值物件
      └── infrastructure # 基礎設施層
          ├── entitys
          |   └── *.entitys.ts
          ├── (action-name).repository.ts # 資料庫存取庫
          └── (action-name).client.ts # 外部 API 客戶端
```

1. 檔案職責
   1. EntryPoint 層
      - controller.ts: 負責處理 HTTP 請求，將請求轉發至應用層的相應功能。
      - consumer.ts: 負責處理事件，將事件轉發至應用層的相應功能。
      - cronjob.ts: 負責定時任務，調用應用層的相應功能。
      - facade.ts: 提供給其他模組使用的統一接口，調用應用層的相應功能。
   2. Application 層
      - command.ts: 定義變更資料的操作，包含輸入輸出 DTO，發事件等。
      - query.ts: 定義僅限讀取資料的操作，包含輸入輸出 DTO。
      - usecase.ts: 實現具體的業務流程，調用領域層的服務與基礎設施層的存取庫。
   3. Domain 層
      - model.ts: 定義聚合根資料模型，只有包含屬性。
      - action.ts: 定義聚合根模型的行為，包含方法。
      - value.ts: 定義值物件，包含不可變的屬性與行為。
   4. Infrastructure 層
      - repository.ts: 實現資料庫存取庫，負責與資料庫交互。
      - client.ts: 實現外部 API 客戶端，負責與第三方服務交互。
      - entity.ts: 定義 ORM 實體，對應資料庫表結構。
   5. Tests 層
      - mock.ts: 包含模擬物件，用於測試。
      - spec.ts: 包含單元測試與整合測試程式碼。

## 技術規範

1. 使用 TypeScript 作為主要開發語言。
2. 優先使用 type/interface 來定義資料結構與型別，只有要在需要檢核欄位才需要定義 class。
3. 使用 async/await 處理非同步操作，避免使用 Promise chaining。
4. 採用 RESTful 風格設計，並遵循 HTTP 狀態碼標準，版本控制使用 URL 路徑 (path) 方式，例如 `/v1/module-name/action-name`。
5. 重要必做：資料改動與事件儲存，必須要在同一個資料庫交易完成，確保資料一致性，使用 UnitOfWork 模式來管理交易
6. Cqrs 使用 @nestjs/event-emitter 套件來實現事件驅動架構
7. class dto 優先使用 class-transformer 與 class-validator 來做資料轉換與驗證
8. 所有 class Dto 都必須繼承(implements)自 BaseType，並且包含 metadata 與 payload 兩個屬性

9. `ModuleEnum` 格式，
   - key 使用 PascalCase 與 dash-case 命名法，value 使用 dot 和 snake-case 命名法
   - 範例: `ModuleName_CodeName = 'type_name.module_name.code_name',`
   - type_name 每種 enum 都是固定值，
   - module_name 使用模組名稱，例："user" 為使用者模組相關，依此類推
   - code_name 描述的具體情況，例如 "invalid_credentials"、"user_not_found", "created"

10. ReturnCode 的 Enum 格式採用 ModuleEnum 規範，
    - 範例: `Server_InternalError = 'server.internal_error',`
    - type_name: 無
    - module_name: "server","client","common" 固定為通用分類
    - code_name: 描述的具體情況，例如 "invalid_request", "database_error", "external_service_error"

11. 所有的 DomainEvent、DomainCommand、DomainQuery 都必須使用 Enum 來定義，並且遵守 ModuleEnum 規範
12. command-handler, controller, query-handler 接收的dto 和 事件發布的事件 dto 都必須是 BaseType 結構
13. 所有的時間格式都必須使用 ISO 8601 標準格式
14. 優先使用 `throw oops(msg: string, code?: ReturnCode, httpStatus?: number)` 來丟出自訂例外
15. `.env.example` 必須包含所有環境變數，並提供適當的預設值或說明

16. 每個模組只可以存取自己的 enity，禁止跨模組存取 entity，如果需要存取其他模組的資料，必須透過引入其他模組提供的 facade.ts 來存取
17. 時間格式程式處理優先使用 Date 物件表達，使用 ISO 8601 字串格式進行傳輸，使用 day.js 進行時間處理
18. 上下文追蹤欄位 (Context Tracking Fields)：
    - requestId: 用於追蹤請求的唯一識別碼
    - occurredAt: 事件發生時間
    - correlationId: 用於關聯同一業務流程中的多個事件
    - causationId: 用於標識導致當前事件的前一個事件
    - 這些欄位應包含在所有 DTO 的 metadata 中，以便於追蹤與調試

## API 規範

1. 所有 API 必須遵循 RESTful 風格設計，並使用適當的 HTTP 方法 (GET, POST, PUT, DELETE 等)。
2. API 路徑應使用名詞表示資源，並使用複數形式，例如 `/users`、`/orders`。
3. 使用 URL 路徑 (path) 方式進行版本控制，例如 `/v1/module-name/resource-name/{resourceId or key-name or type}/action-name`。
4. 所有 API 請求與回應必須使用 JSON 格式，並遵循統一的資料結構 BaseType。
5. API 回應必須包含標準的回應結構，包括狀態碼、訊息與資料。
6. 所有需要驗證的 API 必須使用適當的身份驗證與授權機制，例如 JWT、OAuth2 等。
7. 提供 API 文件，使用 OpenAPI 規範 (Swagger) 來描述 API 的結構與使用方式。

## 資料庫規範

1. db 命名規範
   - Table 命名規範：使用 snake_case 命名法，單數形式，例如：`user`, `order_item`
   - Column 命名規範：使用 snake_case 命名法，例如： `first_name`, `order_date`
   - 資源 命名規範：`{type}__{table_name}__{field1}__{field2}__...`
     - type: pk (primary key), uk (unique key), idx (index), pidx (partial index), gidx (GIN/GiST/SP-GiST/BRIN index), pgidx (partial special index), chk (check constraint), seq (sequence), trg (trigger), fk (foreign key), fn (function), sp (stored procedure)
     - table_name: 使用 snake_case 命名法，通常為表名稱
     - field: 使用 snake_case 命名法，若有多個欄位則以底線(\_\_)分隔，通常為欄位名稱
     - example: `pk__user_id`, `uk__order__order_number`, `idx__product__category_id__price`, `pidx__order__created_at__status`, `gidx__user_tags`, `pgidx__order__created_at__status`, `fk__order__user_id__user_id`
2. 盡量不要使用 db ENUM 型別，改用 文字 並在程式中做驗證
3. 文字當有嚴格的長度限制時，使用 VARCHAR(n)，否則直接使用 TEXT 型別

4. 資料庫操作優先使用樂觀鎖定 (Optimistic Locking) 機制與相關檢查(version 欄位)
5. 時間欄位優先使用 timestamp with time zone 型別

## Dto 基本框架

```typescript
export class BaseType {
  metadata: IBaseMetadata & Record<string, any>;
  payload: any;
}

type IBaseMetadata = {
  requestId: string;
  occurredAt: string;
} & IBaseMetadataType;

type IBaseMetadataType =
  | { type: 'request' }
  | { type: 'event'; name: DomainEvent; eventId: string }
  | { type: 'command'; name: DomainCommand }
  | { type: 'query'; name: DomainQuery }
  | {
      type: 'result';
      executionTimeMs: number;
      code: ReturnCode; // Return Code
      message?: string;
      systemMessage?: string; // debug use only
    };

export enum DomainCommand {
  User_Register = 'command.user.register',
}
export enum DomainQuery {
  // Reserved for future queries
}
export enum DomainEvent {
  User_Registered = 'event.user.registered',
}

export enum ReturnCode {
  Server_InternalError = 'server.internal_error',
}
```

## 列表查詢

- 所有列表查詢 API 至少都必須支援分頁
- 如果有支援分頁搜尋、篩選、排序功能，請使用以下定義
- 請求參數透過 query string 傳遞，使用 dot 格式，例如：`filter.status=active&sort[0].field=createdAt&sort[0].order=desc`

```typescript
//請求參數
export type ISearchable<TFilter = {}> = {
  pagination?: { page: number; size?: number }; //size default 20, max 100
  search?: { keyword: string }; // full-text search keyword
  filter?: Record<string, any> & TFilter;
  sort?: Array<{ field: string; order: 'asc' | 'desc' }>;
};

//回應內容
export type IListable<TItem = any> = ISearchable & {
  items: TItem[];
  pagination?: { total: number };
};

//範例
import qs from 'qs';

const obj = {
  pagination: { page: 1, size: 20 },
  search: { keyword: 'example' },
  filter: { status: 'active', category: 'general' },
  sort: [
    { field: 'createdAt', order: 'desc' },
    { field: 'name', order: 'asc' },
  ],
};
const query = qs.stringify(obj, {
  allowDots: true, // ✅ 使用 filter.status 風格
  indices: true, // ✅ sort[0].field
  encode: true, // （選擇性）避免 URL encode，方便閱讀
});

const parsedObj = qs.parse(query, {
  allowDots: true, // ✅ 使用 filter.status 風格
  indices: true, // ✅ sort[0].field
});
```

## 測試規範

1. 使用 Jest 作為主要測試框架。
2. 撰寫單元測試 (Unit Test) 與整合測試
3. 測試檔案命名規範為 `(file-name).spec.ts`，與被測試檔案放在同一目錄下的 `tests` 資料夾中。
4. 使用 mock 物件來模擬外部依賴，確保測試的獨立性與穩定性。
5. 測試覆蓋率目標至少達到 80%。

## 開發流程

1. 需求分析與設計
2. 撰寫單元測試與整合測試
3. 先開發 application 層 與 domain 層
4. 確保 application 層 與 domain 層通過測試
5. 開發 infrastructure 層
6. 開發 entrypoint 層
7. 代碼審查與合併
8. 持續改進與優化
