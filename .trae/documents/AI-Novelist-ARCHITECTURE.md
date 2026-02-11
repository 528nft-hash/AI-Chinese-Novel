## 1. 架构设计

```mermaid
graph TD
    A[用户浏览器] --> B[React前端应用]
    B --> C[Express后端API]
    C --> D[OpenAI API]
    C --> E[Supabase数据库]
    C --> F[文件存储服务]

    subgraph "前端层"
        B
    end

    subgraph "后端服务层"
        C
    end

    subgraph "外部服务层"
        D
        E
        F
    end
```

## 2. 技术描述

- **前端**: React@18 + TailwindCSS@3 + Vite
- **初始化工具**: vite-init
- **后端**: Node.js + Express@4
- **数据库**: Supabase (PostgreSQL)
- **AI服务**: OpenAI API
- **认证**: Supabase Auth
- **状态管理**: React Context + useReducer

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 登录页面，用户认证入口 |
| /dashboard | 创作主页，小说类型选择和生成 |
| /novel/:id | 小说结果页面，展示生成内容 |
| /history | 历史记录页面，查看过往作品 |
| /profile | 用户资料页面，管理账户信息 |

## 4. API定义

### 4.1 认证相关API

**用户登录/注册**
```
POST /api/auth/login
```

请求参数：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| email | string | 是 | 用户邮箱地址 |

响应参数：
| 参数名 | 参数类型 | 描述 |
|--------|----------|------|
| token | string | JWT认证令牌 |
| user | object | 用户信息对象 |

### 4.2 小说生成API

**生成小说**
```
POST /api/novels/generate
```

请求参数：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| genre | string | 是 | 小说类型(romance/scifi/mystery/historical) |
| wordCount | number | 是 | 目标字数 |
| style | string | 否 | 写作风格描述 |

响应参数：
| 参数名 | 参数类型 | 描述 |
|--------|----------|------|
| novelId | string | 小说唯一标识 |
| content | string | 生成的小说内容 |
| wordCount | number | 实际字数 |
| genre | string | 小说类型 |

### 4.3 历史记录API

**获取用户历史记录**
```
GET /api/novels/history
```

查询参数：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| page | number | 否 | 页码，默认1 |
| limit | number | 否 | 每页数量，默认10 |
| genre | string | 否 | 按类型筛选 |

## 5. 服务器架构图

```mermaid
graph TD
    A[客户端/前端] --> B[认证中间件]
    B --> C[小说控制器]
    C --> D[小说服务层]
    D --> E[AI服务集成]
    D --> F[数据访问层]
    F --> G[(Supabase数据库)]
    E --> H[OpenAI API]

    subgraph "服务器端"
        B
        C
        D
        F
    end

    subgraph "外部服务"
        G
        H
    end
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    USER ||--o{ NOVEL : creates
    NOVEL {
        string id PK
        string user_id FK
        string genre
        string content
        integer word_count
        string style
        datetime created_at
        datetime updated_at
    }
    USER {
        string id PK
        string email UK
        datetime created_at
        datetime last_login
    }
```

### 6.2 数据定义语言

**用户表 (users)**
```sql
-- 创建用户表
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_created_at ON users(created_at DESC);
```

**小说表 (novels)**
```sql
-- 创建小说表
CREATE TABLE novels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    genre VARCHAR(50) NOT NULL CHECK (genre IN ('romance', 'scifi', 'mystery', 'historical')),
    content TEXT NOT NULL,
    word_count INTEGER NOT NULL,
    style TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_novels_user_id ON novels(user_id);
CREATE INDEX idx_novels_genre ON novels(genre);
CREATE INDEX idx_novels_created_at ON novels(created_at DESC);

-- 设置权限
GRANT SELECT ON novels TO anon;
GRANT ALL PRIVILEGES ON novels TO authenticated;
```

## 7. AI集成设计

### 7.1 提示词模板
基于用户提供的"中国小说家"提示词，构建如下模板：
```
你是一位专业的小说家，请根据以下要求创作一部小说：

类型：{genre}
字数：{wordCount}字
风格：{style}

请创作一部引人入胜的小说，要求情节完整，人物形象鲜明，语言生动。
```

### 7.2 API调用参数
- **模型**: gpt-3.5-turbo 或 gpt-4
- **温度**: 0.8 (保持创造性)
- **最大令牌数**: 根据字数要求计算
- **流式输出**: 支持实时显示生成进度

### 7.3 错误处理
- API调用失败时自动重试3次
- 超时处理（30秒）
- 内容过滤和安全检查
- 生成失败时提供友好的错误提示