# Technical Specification: SaaS Retail Shop Management System

## 1. High-Level Architecture Diagram
```mermaid
graph TD
    Client[Web Browser / POS Client]
    LoadBalancer[Cloud Run Load Balancer]
    API_Gateway[Node.js / Express API Server]
    AI_Service[AI Prediction Service - Python/FastAPI]
    DB[(PostgreSQL - Cloud SQL)]
    Cache[(Redis Cache)]
    Auth[Firebase Authentication]

    Client -->|HTTPS| LoadBalancer
    LoadBalancer --> API_Gateway
    API_Gateway -->|Verify Token| Auth
    API_Gateway -->|Read/Write| DB
    API_Gateway -->|Cache/Read| Cache
    API_Gateway -->|REST/gRPC| AI_Service
    AI_Service -->|Read Analytics| DB
```

## 2. Recommended Project Folder Structure
```text
/
├── .env.example
├── package.json
├── tsconfig.json
├── vite.config.ts
├── server.ts               # Express entry point
├── openapi.yaml            # REST API Specification
├── TECHNICAL_SPEC.md       # This file
├── src/
│   ├── client/             # React Frontend
│   │   ├── components/     # Reusable UI components (Tailwind + Lucide)
│   │   ├── pages/          # Page components (Dashboard, POS, Inventory)
│   │   ├── hooks/          # Custom React hooks
│   │   ├── lib/            # Utilities, API client
│   │   ├── store/          # State management (Zustand/Redux)
│   │   ├── types/          # TypeScript interfaces
│   │   ├── App.tsx         # Root component
│   │   └── main.tsx        # React entry point
│   │
│   ├── server/             # Node.js Express Backend
│   │   ├── routes/         # API Route definitions
│   │   ├── controllers/    # Request handling logic
│   │   ├── services/       # Business logic (Billing, Inventory)
│   │   ├── middleware/     # Auth, Validation, Error Handling
│   │   ├── db/             # Drizzle ORM schema and instance
│   │   └── utils/          # Helper functions
│   │
│   └── ai/                 # AI Module Structure (Python)
│       ├── main.py         # FastAPI entry point
│       ├── models/         # ML Models (Demand forecasting, Sales Prediction)
│       ├── data/           # Data preprocessing pipelines
│       └── requirements.txt
```

## 3. Detailed Database Schema (PostgreSQL)

Below is the Drizzle ORM equivalent / SQL representation for the key tables:

```sql
-- Users and Roles
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    firebase_uid VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(50) NOT NULL, -- SUPER_ADMIN, SHOP_MANAGER, CASHIER, ACCOUNTANT
    shop_id INTEGER, -- Nullable for Super Admin
    created_at TIMESTAMP DEFAULT NOW()
);

-- Shops / Locations
CREATE TABLE shops (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address TEXT,
    gst_number VARCHAR(50),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Customers
CREATE TABLE customers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20) UNIQUE,
    email VARCHAR(255),
    loyalty_points INTEGER DEFAULT 0,
    ledger_balance DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Products & Inventory
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(100) UNIQUE NOT NULL,
    category VARCHAR(100),
    base_price DECIMAL(10, 2) NOT NULL,
    tax_rate DECIMAL(5, 2) NOT NULL, -- e.g., 18.00 for 18% GST
    reorder_point INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE inventory (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(id),
    shop_id INTEGER REFERENCES shops(id),
    quantity INTEGER DEFAULT 0,
    batch_number VARCHAR(100),
    expiry_date DATE,
    UNIQUE(product_id, shop_id, batch_number)
);

-- Billing & Sales
CREATE TABLE invoices (
    id SERIAL PRIMARY KEY,
    invoice_number VARCHAR(100) UNIQUE NOT NULL,
    shop_id INTEGER REFERENCES shops(id),
    customer_id INTEGER REFERENCES customers(id), -- Nullable for walk-in
    cashier_id INTEGER REFERENCES users(id),
    subtotal DECIMAL(10, 2) NOT NULL,
    tax_total DECIMAL(10, 2) NOT NULL,
    discount DECIMAL(10, 2) DEFAULT 0.00,
    total_amount DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(50), -- CASH, CARD, DIGITAL, SPLIT
    status VARCHAR(50) DEFAULT 'COMPLETED',
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE invoice_items (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER REFERENCES invoices(id),
    product_id INTEGER REFERENCES products(id),
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    tax_amount DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL
);

-- Expenses
CREATE TABLE expenses (
    id SERIAL PRIMARY KEY,
    shop_id INTEGER REFERENCES shops(id),
    category VARCHAR(100), -- Rent, Utilities, Salary
    amount DECIMAL(10, 2) NOT NULL,
    date DATE NOT NULL,
    description TEXT,
    logged_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);
```

## 4. Proposed Structure for the AI Service Module

The AI Service will run as a separate microservice (e.g., Python with FastAPI) and interface with the main Node.js backend.

### Responsibilities:
1.  **Sales Prediction (Predictive Analytics)**: Time-series forecasting (using models like ARIMA, Prophet, or LSTM) based on historical invoice data to predict next month's sales.
2.  **Smart Inventory Recommendations (Prescriptive Analytics)**: Analyzing sales velocity to dynamically adjust the `reorder_point` of products and generate recommended Purchase Orders.

### Integration Strategy:
*   **Data Sync**: The AI service will have read-only access to the replica database to pull historical data without affecting POS performance.
*   **API Interface**: The Node.js backend will call the AI service via an internal REST API (`GET /ai/forecast/product/:id`).
*   **Background Jobs**: The AI service will periodically (e.g., nightly) run batch predictions and cache the results in Redis or a dedicated table.

## 5. Next Steps for Implementation
1. Initialize the PostgreSQL database (Cloud SQL) and Drizzle ORM.
2. Set up Firebase Authentication for the roles defined in the PRD.
3. Scaffold the Express backend and React frontend (using Tailwind + Vite).
4. Implement the Product and Inventory management APIs.
5. Build the POS Interface.
