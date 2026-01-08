# Project

## Overview

1. 這是 Trafect API 專案的開發規範與說明文件。
2. 本專案採用 NestJS 框架，並遵循 四層架構 (Four-Layer Architecture) 設計原則。
3. 專案結構分為多個模組 (Module)，每個模組負責特定的業務邏輯。

## 四層架構 (Four-Layer Architecture)

1. 入口層 (Entrypoint Layer)
   - 由基礎設施層分出來，專責外部觸發相關。
   - 負責接收與處理外部請求、事件或排程，將觸發轉發至應用層。
   - 負責驗證請求並返回響應。
   - 主要組件：Restful、GraphQL、GRPC、Event Handler、Scheduler 等。
   - 依賴：應用層、領域層、基礎設施層。
2. 應用層 (Application Layer)
   - 負責協調業務邏輯，調用領域層的服務。
   - 主要組件：Use Case、DTO、Application Service 等。
   - 依賴：領域層與基礎設施層。
3. 領域層 (Domain Layer)
   - 該層可以省略，視模組需求而定。
   - 負責核心業務邏輯與規則。
   - 只與應用層交互。
   - 主要組件：Model、Entity、Value Object、Domain Service、Domain Event 等。
   - 依賴： 無。
4. 基礎設施層 (Infrastructure Layer)
   - 負責與外部系統的交互，如資料庫、第三方服務等。
   - 主要組件：Repository、ORM Entity、External API Client 等。
   - 依賴：領域層。

## 模組結構 (Module Structure)

1. `(action-name)` 表示具體的操作名稱，如 `create-user`、`get-order` 等
   1. 遵守 kebab-case 命名規範、動詞-名詞結構。
   2. 遵守 one file, one action, multiple type/dto 原則，每個檔案只包含一個操作並且與相關型別定義在一起。
2. `(model-name)` 表示具體的模型名稱，如 `user`、`order` 等。
   1. 遵守 kebab-case 命名規範、單數形式。
   2. 遵守 one file, one model, multiple class 原則，每個檔案只包含一個模型完整定義。

```
module-name
 ├── entrypoint # 入口層
 |   ├── (action-name).cronjob.ts # 排程任務
 |   ├── (action-name).consumer.ts # 事件處理器
 |   └── (action-name).controller.ts # RESTful 控制器
 ├── application # 應用層
 |   ├── (action-name).facade.ts # 提供給其他模組使用的統一接口
 |   ├── (action-name).command.ts # 變更資料的操作
 |   ├── (action-name).query.ts # 僅限讀取資料的操作
 |   └── (action-name).usecase.ts # 共用的業務邏輯
 ├── domain # 可選，領域層
 |   ├── (model-name).event.ts # 領域事件
 |   ├── (model-name).model.ts # 聚合根模型
 |   ├── (action-name).action.ts # 聚合根模型的行為
 |   └── *.value.ts # 值物件
 └── infrastructure # 基礎設施層
     ├── entitys
		 |   └── *.entitys.ts
		 ├── (action-name).repository.ts # 資料庫存取庫
		 └── (action-name).client.ts # 外部 API 客戶端
```
