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

## 📹 5–15 Minute Demo Script (For Brightspace Submission)

When recording your video for your assigned TA, follow this exact flow:

### 1. Database Design Walkthrough (0:00 – 2:00) [Deliverable 1]
- Open [`server/src/db/schema.sql`](file:///c:/Users/aru_a/.gemini/antigravity-ide/scratch/cs348-project/server/src/db/schema.sql).
- Highlight the relational design:
  - Tables: `users`, `categories`, `products`, `health_posts`, `product_recommendations`.
  - Primary Keys: `SERIAL PRIMARY KEY` on all entities.
  - Foreign Keys: `REFERENCES categories(category_id)`, `REFERENCES users(user_id) ON DELETE CASCADE / SET NULL`.
  - Check Constraints: `CHECK (price >= 0)`, `CHECK (rating >= 1.0 AND rating <= 5.0)`.

### 2. Dynamic Dropdowns Demonstration (2:00 – 3:30) [Deliverable 2c]
- Show the web app at [http://localhost:5173](http://localhost:5173).
- Click **"Add Health Product"** to open the modal.
- Point out the **"Category (Loaded from DB)"** and **"Reviewing Doctor (Loaded from DB)"** dropdowns.
- Show the code in `App.jsx` (`fetchDynamicDropdowns`) calling `/api/categories` and `/api/doctors`, proving options are queried dynamically from PostgreSQL and **not** hardcoded in the interface.

### 3. Filtered Report & Live Analytics Demo (3:30 – 5:30) [Deliverable 2b]
- In the **"Marketplace & Health Catalog"** view, show the top metric cards (Matching Products, Average Price, Average Rating, Doctor Approved count).
- Set your filter criteria in the Filter bar:
  - **Price Range**: $20.00 to $80.00
  - **Rating Range**: 4.5 to 5.0 stars
  - **Category**: "All Categories" (or a specific category)
- Point out how the catalog and aggregate metrics calculate live via the backend SQL query `SELECT COUNT(*), AVG(price), AVG(rating) FROM products WHERE price >= $1 AND price <= $2...`.

### 4. Insert, Update, and Delete Demonstration (5:30 – 9:00) [Deliverable 2a]
- **Insert**: Click **"Add Health Product"**. Create a new item (e.g., *"Smart ECG Heart Monitor"*, Brand: *"KardiaTech"*, Category: *"Heart & Cardiovascular"*, Price: `$65.00`, Rating: `4.8`, Doctor Approved: Checked, Reviewer: *dr_emily_chen*). Click "Add to Catalog".
- Point out that it appears immediately in the catalog.
- **Update**: Click **"Edit"** on a product (e.g., change its price from `$65.00` to `$49.99` or adjust stock). Save changes.
- **Delete**: Click **"Remove"** on a test product, confirm the dialog, and show it is removed from PostgreSQL.
- Show the backend code in `server/src/index.js` showing parameterized SQL queries (`$1, $2, ...`) for prepared statements.

### 5. Report Before & After Comparison (9:00 – 10:30) [Deliverable 2b]
- Show that **on the very same screen**, the aggregate averages (Total Matching Items, Average Price) updated in real-time right after the insert/update/delete operation occurred, proving live database synchronization!
- Toggle between **Gallery Grid View** and **Detailed Analytics Table View** to show product imagery and table layouts.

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
GitHub Copilot in VS Code assisted with reviewing the project requirements and code, refining SQL/API validation and transaction handling, checking index choices, and drafting documentation and demo notes. I reviewed and tested the resulting changes: the client production build passed, the database seed completed, the health and report endpoints returned expected data, invalid report ranges returned `400`, and a temporary product passed insert/update/delete testing. I will review this disclosure for accuracy and can explain the submitted code and design decisions.

## Stage 3 Final Demo Script (5–10 minutes)

1. **0:00–0:45 — Project overview:** Show the application and identify React/Vite, Express, and PostgreSQL/Supabase. State whether you are showing the local app or the final hosted URL.
2. **0:45–2:15 — SQL injection protection:** In `server/src/index.js`, show parameterized SQL using `$1`, `$2`, etc. and values passed as a separate array. Show the numeric/ID validation helpers and demonstrate that an invalid report range returns `400`. Explain that validation complements parameter binding; it does not replace it.
3. **2:15–4:00 — Indexes:** In `server/src/db/schema.sql`, identify the product report indexes and `idx_users_role_username`. Connect each to `/api/reports/products` or `/api/doctors`, then show `EXPLAIN ANALYZE`. Explain the plan actually returned; with the small sample data a sequential scan may be cheaper.
4. **4:00–5:45 — Transactions/concurrency:** Show the update handler in `server/src/index.js`: `BEGIN`, `READ COMMITTED`, `SELECT ... FOR UPDATE`, `UPDATE`, and `COMMIT`/`ROLLBACK`. Explain that concurrent updates to the same row serialize, while edits to different products can proceed independently.
5. **5:45–6:30 — Stage 2 app behavior:** Demonstrate database-loaded category/doctor dropdowns, a filtered report, and one insert or update reflected in the results.
6. **6:30–7:15 — AI Usage:** Name the tools actually used, what they assisted with, and how you reviewed and tested their suggestions. Explain that you understand the final code.

### Submission checklist

- Record one final demo lasting **5–10 minutes** and include the Stage 3 code/concepts above.
- Include the application URL if deployed and the code/GitHub URL.
- Keep `server/.env` and all credentials out of the repository; use `.env.example` for setup guidance.
- If you resume GCP extra-credit work, verify the live app, database, budget settings, and final URL, and remove temporary resources after the grading window.

