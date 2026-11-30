/* ============================================================
   示例库
   ============================================================ */
window.SAMPLES = [
  {
    id: 'flowchart',
    name: '流程图',
    tag: 'flowchart',
    desc: '登录与缓存读取的决策流程，含子图分组与自定义配色。',
    code: `flowchart TD
    A([用户发起请求]) --> B{是否已登录?}
    B -- 是 --> C[加载个人看板]
    B -- 否 --> D[/跳转登录页/]
    D --> E[手机号 + 验证码]
    E --> B

    C --> F[(读取本地缓存)]
    F --> G{缓存命中?}
    G -- 命中 --> H[直接返回数据]
    G -- 未命中 --> I[查询数据库]
    I --> J[写回缓存]
    J --> H

    H --> K([响应客户端])

    subgraph 降级策略
        direction LR
        L[接口限流] --> M[返回兜底数据]
    end

    I -. 查询超时 .-> M

    classDef hot fill:#ff3d71,stroke:#ff3d71,color:#fff
    classDef cool fill:#1f2937,stroke:#4b5563,color:#e5e7eb
    class A,K hot
    class F,J cool`
  },
  {
    id: 'sequence',
    name: '时序图',
    tag: 'sequence',
    desc: '下单支付的完整链路，含 loop / alt 分支与异步消息。',
    code: `sequenceDiagram
    autonumber
    participant U as 用户
    participant W as Web 前端
    participant A as API 网关
    participant S as 订单服务
    participant M as 消息队列

    U->>W: 提交订单
    W->>A: POST /orders
    A->>A: 鉴权 + 限流
    A->>S: 创建订单
    S-->>A: 201 Created
    A-->>W: 返回订单号
    W-->>U: 展示收银台

    S-)M: 发布 order.created
    Note over S,M: 异步扣库存 / 发优惠券

    loop 每 30 秒
        M-->>S: 消费确认
    end

    alt 支付成功
        U->>W: 完成支付
        W->>S: 回调支付结果
        S-->>U: 订单已生效
    else 支付超时
        S->>S: 自动关闭订单
        S-->>U: 推送关单通知
    end`
  },
  {
    id: 'class',
    name: '类图',
    tag: 'classDiagram',
    desc: '电商订单领域模型，含枚举、组合与一对多关系。',
    code: `classDiagram
    direction LR

    class User {
        +String id
        +String phone
        +String nickname
        +placeOrder() Order
    }

    class Order {
        +String id
        +Decimal amount
        +OrderStatus status
        +create() Order
        +cancel(reason) void
    }

    class OrderItem {
        +String sku
        +int qty
        +Decimal price
        +subtotal() Decimal
    }

    class Payment {
        +String channel
        +Decimal amount
        +pay() bool
        +refund() bool
    }

    class OrderStatus {
        <<enumeration>>
        CREATED
        PAID
        SHIPPED
        CLOSED
    }

    User "1" --> "*" Order : 下单
    Order "1" *-- "1..*" OrderItem : 包含
    Order "1" --> "0..1" Payment : 关联
    Order --> OrderStatus : 状态`
  },
  {
    id: 'state',
    name: '状态图',
    tag: 'stateDiagram',
    desc: '订单状态机，含复合状态与风控分支。',
    code: `stateDiagram-v2
    [*] --> Pending : 创建订单

    Pending --> Paid : 支付成功
    Pending --> Closed : 超时 30 分钟
    Paid --> Shipped : 商家发货
    Shipped --> Done : 确认收货
    Done --> [*]

    Paid --> Refunding : 申请退款
    Refunding --> Paid : 商家拒绝
    Refunding --> Closed : 商家同意

    state Paid {
        [*] --> RiskCheck
        RiskCheck --> Settled : 通过
        RiskCheck --> Frozen : 命中风控
        Frozen --> Settled : 人工放行
    }

    note right of Closed
        关单后库存自动回滚
    end note`
  },
  {
    id: 'er',
    name: 'ER 图',
    tag: 'erDiagram',
    desc: '用户 / 订单 / 商品的关系模型与字段定义。',
    code: `erDiagram
    USER ||--o{ ORDER : "下单"
    ORDER ||--|{ ORDER_ITEM : "包含"
    PRODUCT ||--o{ ORDER_ITEM : "被引用"
    USER ||--o{ ADDRESS : "维护"

    USER {
        string id PK
        string phone UK
        string nickname
        datetime created_at
    }

    ORDER {
        string id PK
        string user_id FK
        decimal amount
        string status
        datetime created_at
    }

    ORDER_ITEM {
        string id PK
        string order_id FK
        string sku
        int qty
        decimal price
    }

    PRODUCT {
        string id PK
        string title
        decimal price
        int stock
    }

    ADDRESS {
        string id PK
        string user_id FK
        string detail
        bool is_default
    }`
  },
  {
    id: 'gantt',
    name: '甘特图',
    tag: 'gantt',
    desc: '项目排期与里程碑，跳过周末并标注关键节点。',
    code: `gantt
    title 订单系统重构排期
    dateFormat YYYY-MM-DD
    axisFormat %m/%d

    section 设计
    领域建模          :a1, 2026-03-02, 3d
    接口契约          :a2, after a1, 2d
    技术评审          :milestone, m1, after a2, 0d

    section 开发
    订单核心          :active, b1, after m1, 4d
    支付对接          :b2, after b1, 3d

    section 上线
    全链路压测        :c1, after b2, 2d
    全量发布          :milestone, c2, after c1, 0d`
  },
  {
    id: 'pie',
    name: '饼图',
    tag: 'pie',
    desc: '流量来源占比，支持 showData 显示数值。',
    code: `pie showData
    title 流量来源占比
    "自然搜索" : 42
    "直接访问" : 26
    "社交媒体" : 18
    "付费广告" : 14`
  },
  {
    id: 'git',
    name: 'Git 分支图',
    tag: 'gitGraph',
    desc: '特性分支开发、合并与版本标签。',
    code: `gitGraph
    commit id: "init"
    commit id: "chore: 工程初始化"

    branch feature-checkout
    checkout feature-checkout
    commit id: "feat: 购物车"
    commit id: "feat: 优惠券"
    commit id: "fix: 并发锁"

    checkout main
    merge feature-checkout tag: "v1.2.0"

    branch hotfix-price
    checkout hotfix-price
    commit id: "fix: 价格精度"
    checkout main
    merge hotfix-price tag: "v1.2.1"
    commit id: "chore: 发布生产"`
  },
  {
    id: 'mindmap',
    name: '思维导图',
    tag: 'mindmap',
    desc: '产品路线图，用缩进组织层级。',
    code: `mindmap
  root((产品路线图))
    体验升级
      一键登录
      离线草稿
      全局命令面板
    性能
      首屏 1 秒内
      包体积 -30%
      骨架屏覆盖
    增长
      邀请裂变
      模板市场
      内容 SEO
    商业化
      团队版订阅
      按量计费
      API 开放平台`
  },
  {
    id: 'timeline',
    name: '时间线',
    tag: 'timeline',
    desc: '按年份罗列团队关键节点。',
    code: `timeline
    title 团队关键节点
    section 起步
        2023 : 立项
             : 完成原型
        2024 : 内测 500 用户
    section 成长
        2025 : 公测
             : 完成 A 轮融资
        2026 : 商业化
             : 出海东南亚`
  },
  {
    id: 'journey',
    name: '用户旅程',
    tag: 'journey',
    desc: '新用户下单旅程的情绪曲线。',
    code: `journey
    title 新用户下单旅程
    section 发现
      刷到推荐内容: 5: 用户
      点击落地页: 4: 用户
      浏览商品详情: 4: 用户
    section 决策
      对比价格: 3: 用户
      领取优惠券: 4: 用户
      加入购物车: 4: 用户
    section 支付
      填写收货地址: 2: 用户
      选择支付方式: 3: 用户
      完成支付: 5: 用户, 系统`
  },
  {
    id: 'quadrant',
    name: '四象限图',
    tag: 'quadrantChart',
    desc: '需求优先级矩阵，按成本与价值定位。',
    code: `quadrantChart
    title 需求优先级评估
    x-axis 低成本 --> 高成本
    y-axis 低价值 --> 高价值
    quadrant-1 立即做
    quadrant-2 规划做
    quadrant-3 不做
    quadrant-4 谨慎评估
    一键登录: [0.18, 0.86]
    全局搜索: [0.40, 0.70]
    离线模式: [0.78, 0.60]
    主题换肤: [0.20, 0.18]
    数据看板: [0.86, 0.90]
    多端同步: [0.60, 0.38]`
  },
  {
    id: 'sankey',
    name: '桑基图',
    tag: 'sankey',
    desc: '流量转化漏斗。注意：Sankey 词法暂不支持中文标签，节点名请用英文。',
    code: `sankey-beta

Organic Search,Home,4200
Social Post,Home,1800
Home,Product,3600
Home,Bounce,2400
Product,Cart,1500
Product,Bounce,2100
Cart,Paid,980
Cart,Abandon,520`
  }
];
