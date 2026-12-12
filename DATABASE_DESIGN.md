# CS348: Information Systems — Stage 2 Database Design

**Project**: VitalityHub (Community Health Education & Doctor-Approved Marketplace)  
**Database Management System**: PostgreSQL (Cloud Hosted via Supabase with SSL)  
**Student Submission Deliverable**: Stage 2 Database Design (10% of Stage 2 Grade)  

---

## 1. System Overview & Scope
VitalityHub is a health and wellness platform that combines safe peer-to-peer educational discussions with a curated wellness marketplace featuring doctor-approved and community-recommended health products. 

The database architecture is designed with **strong relational integrity**, explicit **Primary Keys (PK)**, **Foreign Keys (FK)**, domain integrity **CHECK constraints**, and performance-optimized **B-tree indexes**.

---

## 2. Relational Table Specifications

### 2.1. Table: `categories`
Stores health & wellness classifications (e.g., Heart & Cardiovascular, Sleep Health, Nutrition).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `category_id` | `SERIAL` | **PRIMARY KEY** | Unique auto-incrementing identifier |
| `name` | `VARCHAR(80)` | `NOT NULL, UNIQUE` | Name of the health category |
| `description` | `TEXT` | `NULL` | Detailed description of category focus |
| `icon` | `VARCHAR(50)` | `DEFAULT 'heart'` | Visual icon key for UI rendering |

---

### 2.2. Table: `users`
Stores platform members and verified medical professionals (doctors/clinicians).

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `user_id` | `SERIAL` | **PRIMARY KEY** | Unique auto-incrementing identifier |
| `username` | `VARCHAR(50)` | `NOT NULL, UNIQUE` | Member handle or doctor handle |
| `email` | `VARCHAR(100)` | `NOT NULL, UNIQUE` | Contact email address |
| `role` | `VARCHAR(20)` | `NOT NULL, DEFAULT 'member'`,<br>`CHECK (role IN ('member', 'doctor', 'admin'))` | System access role |
| `medical_specialty` | `VARCHAR(100)` | `NULL` | Specialty if user is a doctor (e.g. *Cardiologist*) |
| `avatar_url` | `TEXT` | `NULL` | Profile portrait URL for doctors and community members |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT CURRENT_TIMESTAMP` | Account creation timestamp |

---

### 2.3. Table: `products` *(Primary Entity for CRUD & Range Reports)*
Stores wellness products, supplements, and clinical equipment.

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `product_id` | `SERIAL` | **PRIMARY KEY** | Unique auto-incrementing product identifier |
| `category_id` | `INT` | `NOT NULL`,<br>**FOREIGN KEY** `REFERENCES categories(category_id) ON DELETE RESTRICT` | Associated health category |
| `approved_by_doctor_id` | `INT` | `NULL`,<br>**FOREIGN KEY** `REFERENCES users(user_id) ON DELETE SET NULL` | Reviewing clinician ID if verified |
| `name` | `VARCHAR(150)` | `NOT NULL` | Full commercial product name |
| `brand` | `VARCHAR(100)` | `NOT NULL` | Manufacturer or laboratory brand |
| `price` | `NUMERIC(10, 2)` | `NOT NULL, CHECK (price >= 0)` | Product retail price in USD |
| `rating` | `NUMERIC(3, 2)` | `NOT NULL, DEFAULT 5.00`,<br>`CHECK (rating >= 1.00 AND rating <= 5.00)` | Community recommendation score (1.00–5.00) |
| `is_doctor_approved` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | Flag indicating clinical endorsement |
| `stock_quantity` | `INT` | `NOT NULL, DEFAULT 0`,<br>`CHECK (stock_quantity >= 0)` | Available inventory units |
| `description` | `TEXT` | `NULL` | Health benefits, dosage, or validation notes |
| `image_url` | `TEXT` | `NULL` | High-resolution product photography URL |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT CURRENT_TIMESTAMP` | Catalog entry timestamp |

---

### 2.4. Table: `health_posts`
Stores peer-to-peer educational articles and community discussions.

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `post_id` | `SERIAL` | **PRIMARY KEY** | Unique discussion post identifier |
| `author_id` | `INT` | `NOT NULL`,<br>**FOREIGN KEY** `REFERENCES users(user_id) ON DELETE CASCADE` | Creator of the discussion |
| `category_id` | `INT` | `NOT NULL`,<br>**FOREIGN KEY** `REFERENCES categories(category_id) ON DELETE CASCADE` | Health topic category |
| `title` | `VARCHAR(200)` | `NOT NULL` | Post subject title |
| `content` | `TEXT` | `NOT NULL` | Educational body text |
| `likes_count` | `INT` | `NOT NULL, DEFAULT 0, CHECK (likes_count >= 0)` | Community reaction count |
| `is_doctor_endorsed` | `BOOLEAN` | `NOT NULL, DEFAULT FALSE` | Flag for verified clinician approval |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT CURRENT_TIMESTAMP` | Post timestamp |

---

### 2.5. Table: `product_recommendations`
Stores user and clinician reviews on marketplace products.

| Column Name | Data Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `recommendation_id` | `SERIAL` | **PRIMARY KEY** | Unique review identifier |
| `product_id` | `INT` | `NOT NULL`,<br>**FOREIGN KEY** `REFERENCES products(product_id) ON DELETE CASCADE` | Reviewed product |
| `user_id` | `INT` | `NOT NULL`,<br>**FOREIGN KEY** `REFERENCES users(user_id) ON DELETE CASCADE` | Reviewing user |
| `rating` | `NUMERIC(3, 2)` | `NOT NULL, CHECK (rating >= 1.00 AND rating <= 5.00)` | Individual score |
| `review_notes` | `TEXT` | `NULL` | Qualitative feedback |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT CURRENT_TIMESTAMP` | Review timestamp |

---

## 3. Referential Integrity & Relationship Mapping

```
[ categories ] ──────(1 : N, ON DELETE RESTRICT)─────► [ products ]
      │                                                     ▲
      │ (1 : N, CASCADE)                                    │ (1 : N, SET NULL)
      ▼                                                     │
[ health_posts ] ◄───(1 : N, CASCADE)─── [ users ] ─────────┘
                                           │
                                           │ (1 : N, CASCADE)
                                           ▼
                                 [ product_recommendations ]
```

1. **`categories` ➔ `products` (1 to Many)**:
   - Enforced by `products.category_id REFERENCES categories(category_id) ON DELETE RESTRICT`.
   - Prevents deletion of a health category if products are actively categorized under it.
2. **`users` (Doctors) ➔ `products` (1 to Many, Optional)**:
   - Enforced by `products.approved_by_doctor_id REFERENCES users(user_id) ON DELETE SET NULL`.
   - If a clinician account is removed, the product remains in the catalog with its reviewer set to `NULL`.
3. **`users` ➔ `health_posts` (1 to Many)**:
   - Enforced by `health_posts.author_id REFERENCES users(user_id) ON DELETE CASCADE`.
   - Deleting a user safely cascades to delete their associated posts.
4. **`products` ➔ `product_recommendations` (1 to Many)**:
   - Enforced by `product_recommendations.product_id REFERENCES products(product_id) ON DELETE CASCADE`.
   - Deleting a product removes all associated reviews.

---

## 4. Performance Indexes

The schema defines these B-tree indexes for the report, dynamic doctor selector, and foreign-key actions:

```sql
CREATE INDEX idx_products_category_price ON products(category_id, price);
CREATE INDEX idx_products_price_rating ON products(price, rating);
CREATE INDEX idx_products_approved_rating_price
    ON products(rating DESC, price ASC)
    WHERE is_doctor_approved = TRUE;
CREATE INDEX idx_users_role_username ON users(role, username);
CREATE INDEX idx_health_posts_category ON health_posts(category_id);
CREATE INDEX idx_health_posts_author ON health_posts(author_id);
CREATE INDEX idx_product_recommendations_product ON product_recommendations(product_id);
```

- `idx_products_category_price` supports `/api/reports/products` when a category and price range are selected.
- `idx_products_price_rating` supports the report's price/rating ranges, using the leading price range to narrow candidates before checking rating.
- `idx_products_approved_rating_price` is a partial index for the doctor-approved checkbox in `/api/reports/products`; its key order also matches that report's rating-descending, price-ascending output.
- `idx_users_role_username` supports `/api/doctors`, which filters `users` to doctors and sorts by username.
- `idx_health_posts_category`, `idx_health_posts_author`, and `idx_product_recommendations_product` support lookups and referential-action checks on their foreign keys, including parent deletes with `ON DELETE CASCADE`.

The unique constraints on `categories.name`, `users.username`, and `users.email` also create indexes used by their lookups. The optimizer may choose a sequential scan for the small seeded tables; show `EXPLAIN ANALYZE` and describe the observed plan rather than claiming an index scan is guaranteed.

---

## 5. Security: SQL Injection Protection
All database operations in the Express API are executed using **parameterized queries** through the `pg` client:

```javascript
// Safe Parameterized Query Example (from server/src/index.js)
const query = `
  INSERT INTO products (
    category_id, approved_by_doctor_id, name, brand, 
    price, rating, is_doctor_approved, stock_quantity, description
  )
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
  RETURNING *;
`;
await pool.query(query, [category_id, doctor_id, name, brand, price, rating, is_doctor_approved, stock, description]);
```
User inputs are treated strictly as bound parameters, rendering SQL injection attacks impossible.

