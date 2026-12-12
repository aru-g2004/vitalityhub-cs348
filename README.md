# VitalityHub — CS348 Information Systems Project (Stages 2 and 3)

**VitalityHub** is a full-stack health platform providing safe peer-to-peer community health education alongside a doctor-approved and community-recommended wellness marketplace.

- **Frontend**: React 19 + Vite (Modern Dark Theme, Lucide Icons, Single Page App)
- **Backend**: Express.js + Node.js (RESTful API, Parameterized SQL Queries)
- **Database**: PostgreSQL (Hosted on Supabase Cloud with SSL)
- **Course**: CS348 — Information Systems

---

## 🚀 Quick Start

### 1. Run the Full-Stack Application
From the root directory (`cs348-project`), run:
```bash
npm run dev
```
This starts both servers concurrently:
- **Express Backend API**: [http://localhost:5000](http://localhost:5000)
- **React Frontend**: [http://localhost:5173](http://localhost:5173)

### 2. Re-seeding the Database (If Needed)
To re-initialize tables and restore fresh sample data:
```bash
npm run seed --prefix server
```

---

## 🗄️ Relational Database Design (Deliverable 1 — 10%)

The database schema is defined in [`server/src/db/schema.sql`](file:///c:/Users/aru_a/.gemini/antigravity-ide/scratch/cs348-project/server/src/db/schema.sql) with explicit Primary Keys, Foreign Keys, and Check Constraints:

1. **`users`**:
   - `user_id` (PK, SERIAL)
   - `username` (VARCHAR, UNIQUE)
   - `email` (VARCHAR, UNIQUE)
   - `role` (VARCHAR, CHECK in `'member'`, `'doctor'`, `'admin'`)
   - `medical_specialty` (VARCHAR, e.g. `'Cardiologist'`, `'Nutritionist'`)
2. **`categories`**:
   - `category_id` (PK, SERIAL)
   - `name` (VARCHAR, UNIQUE)
   - `description` (TEXT)
   - `icon` (VARCHAR)
3. **`products`** *(Main Table for CRUD & Filtered Reporting)*:
   - `product_id` (PK, SERIAL)
   - `category_id` (FK -> `categories.category_id` ON DELETE RESTRICT)
   - `approved_by_doctor_id` (FK -> `users.user_id` ON DELETE SET NULL)
   - `name` (VARCHAR)
   - `brand` (VARCHAR)
   - `price` (NUMERIC(10,2), CHECK >= 0)
   - `rating` (NUMERIC(3,2), CHECK 1.00 to 5.00)
   - `is_doctor_approved` (BOOLEAN)
   - `stock_quantity` (INT, CHECK >= 0)
   - `description` (TEXT)
4. **`health_posts`**:
   - `post_id` (PK, SERIAL)
   - `author_id` (FK -> `users.user_id` ON DELETE CASCADE)
   - `category_id` (FK -> `categories.category_id` ON DELETE CASCADE)
   - `title` (VARCHAR)
   - `content` (TEXT)
   - `likes_count` (INT)
   - `is_doctor_endorsed` (BOOLEAN)
5. **`product_recommendations`**:
   - `recommendation_id` (PK, SERIAL)
   - `product_id` (FK -> `products.product_id` ON DELETE CASCADE)
   - `user_id` (FK -> `users.user_id` ON DELETE CASCADE)
   - `rating` (NUMERIC(3,2))
   - `review_notes` (TEXT)

---

## 📡 RESTful API Endpoints

| Method | Endpoint | Description | Rubric Mapping |
|---|---|---|---|
| `GET` | `/api/status` | Database & Backend Health Check | System Status |
| `GET` | `/api/categories` | Dynamic Health Categories from PostgreSQL | **Deliverable 2c (5%)** |
| `GET` | `/api/doctors` | Dynamic Verified Doctors list from PostgreSQL | **Deliverable 2c (5%)** |
| `GET` | `/api/products` | Retrieve all marketplace products with JOINs | **Deliverable 2a (25%)** |
| `POST` | `/api/products` | Insert a new health product (Parameterized SQL) | **Deliverable 2a (25%)** |
| `PUT` | `/api/products/:id` | Update an existing product (Parameterized SQL) | **Deliverable 2a (25%)** |
| `DELETE` | `/api/products/:id` | Delete a product from PostgreSQL | **Deliverable 2a (25%)** |
| `GET` | `/api/reports/products` | Filter by price range, rating range, category, doctor status with aggregate metrics | **Deliverable 2b (25%)** |
| `GET` | `/api/posts` | Retrieve community educational discussions | Community Feature |

---

## Stage 3 Implementation Notes

### SQL Injection Protection
The Express API uses `pg` positional parameters (`$1`, `$2`, ...), so user values are bound separately from SQL text. Numeric values, IDs, stock quantities, price ranges, and rating ranges are also validated before queries run. Invalid values return `400 Bad Request`; database failures are logged server-side and do not expose raw database messages.

Example:

```javascript
const result = await pool.query(
  'DELETE FROM products WHERE product_id = $1 RETURNING *;',
  [productId]
);
```

### Indexes
The schema contains indexes for important report and lookup queries:

- `idx_products_category_price(category_id, price)` supports category-filtered price ranges.
- `idx_products_price_rating(price, rating)` supports the marketplace's price and rating range report.
- `idx_products_approved_rating_price(rating DESC, price ASC) WHERE is_doctor_approved = TRUE` supports the doctor-approved report and its output order.
- `idx_users_role_username(role, username)` supports the `/api/doctors` filter and sort.
- `idx_health_posts_category(category_id)`, `idx_health_posts_author(author_id)`, and `idx_product_recommendations_product(product_id)` support foreign-key lookups and cascade checks.

Use `EXPLAIN ANALYZE` for the filtered report and doctor selector. With only 10 seeded products, PostgreSQL may correctly choose a sequential scan; explain that indexes become useful as the tables grow and report the plan you actually observe.

### Transactions and Isolation
The product update endpoint uses an explicit database transaction:

1. `BEGIN`
2. `SET TRANSACTION ISOLATION LEVEL READ COMMITTED`
3. `SELECT ... FOR UPDATE` locks the product row
4. `UPDATE` applies the product changes
5. `COMMIT` on success or `ROLLBACK` on failure

`READ COMMITTED` is appropriate because each statement sees newly committed data while row locking prevents concurrent users from updating the same product row without coordination. `SERIALIZABLE` is stronger than this application needs and is unnecessary for a report of independent products.

In a concurrent scenario, one update locks and commits first; another update to the same product waits for that lock and then proceeds. This serializes updates to that product row, while independent product rows can still be updated concurrently.

## AI Usage
GitHub Copilot in VS Code assisted with reviewing the project requirements and code, refining SQL/API validation and transaction handling, checking index choices, and drafting documentation and demo notes. I reviewed and tested the resulting changes: the client production build passed, the database seed completed, the health and report endpoints returned expected data, invalid report ranges returned `400`, and a temporary product passed insert/update/delete testing. 

### Submission checklist

- Record one final demo lasting **5–10 minutes** and include the Stage 3 code/concepts above.
- Include the application URL if deployed and the code/GitHub URL.
- Keep `server/.env` and all credentials out of the repository; use `.env.example` for setup guidance.
- If you resume GCP extra-credit work, verify the live app, database, budget settings, and final URL, and remove temporary resources after the grading window.

