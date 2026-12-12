import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, testConnection } from './db/db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class ValidationError extends Error {}

function parseRequiredPositiveId(value, fieldName) {
  const text = String(value);
  if (!/^\d+$/.test(text)) {
    throw new ValidationError(`${fieldName} must be a positive integer.`);
  }
  const parsed = Number.parseInt(text, 10);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new ValidationError(`${fieldName} must be a positive integer.`);
  }
  return parsed;
}

function parseOptionalPositiveId(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  return parseRequiredPositiveId(value, fieldName);
}

function parseNonNegativeInteger(value, fieldName) {
  const text = String(value);
  if (!/^\d+$/.test(text)) {
    throw new ValidationError(`${fieldName} must be zero or a positive integer.`);
  }
  const parsed = Number.parseInt(text, 10);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new ValidationError(`${fieldName} must be zero or a positive integer.`);
  }
  return parsed;
}

function parseBoundedNumber(value, fieldName, minimum, maximum) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < minimum || parsed > maximum) {
    throw new ValidationError(`${fieldName} must be between ${minimum} and ${maximum}.`);
  }
  return parsed;
}

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

app.get('/api/status', async (req, res) => {
  let dbConnected = false;
  let dbTime = null;
  try {
    const dbRes = await pool.query('SELECT NOW() as current_time;');
    dbConnected = true;
    dbTime = dbRes.rows[0].current_time;
  } catch (err) {
    dbConnected = false;
  }

  res.json({
    status: dbConnected ? 'HEALTHY' : 'DATABASE_PENDING_CONFIG',
    backend: 'connected',
    database: dbConnected ? 'PostgreSQL (Supabase)' : 'Disconnected (Check DATABASE_URL in .env)',
    databaseTime: dbTime,
    timestamp: new Date().toISOString()
  });
});

// 1. Get all Health Categories dynamically from PostgreSQL
app.get('/api/categories', async (req, res) => {
  try {
    const query = 'SELECT category_id, name, description, icon FROM categories ORDER BY name ASC;';
    const result = await pool.query(query);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. Get verified Doctors dynamically from PostgreSQL
app.get('/api/doctors', async (req, res) => {
  try {
    const query = `
      SELECT user_id, username, medical_specialty, avatar_url 
      FROM users 
      WHERE role = 'doctor' 
      ORDER BY username ASC;
    `;
    const result = await pool.query(query);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Error fetching doctors:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// READ: Get all products (with Category and Approving Doctor details)
app.get('/api/products', async (req, res) => {
  try {
    const query = `
      SELECT 
        p.product_id,
        p.name,
        p.brand,
        p.price,
        p.rating,
        p.is_doctor_approved,
        p.stock_quantity,
        p.description,
        p.image_url,
        p.created_at,
        c.category_id,
        c.name AS category_name,
        u.user_id AS doctor_id,
        u.username AS approved_by_doctor,
        u.medical_specialty,
        u.avatar_url AS doctor_avatar
      FROM products p
      JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN users u ON p.approved_by_doctor_id = u.user_id
      ORDER BY p.product_id DESC;
    `;
    const result = await pool.query(query);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Error fetching products:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// CREATE: Insert a new health product into PostgreSQL (Parameterized)
app.post('/api/products', async (req, res) => {
  const {
    category_id,
    approved_by_doctor_id,
    name,
    brand,
    price,
    rating,
    is_doctor_approved,
    stock_quantity,
    description,
    image_url
  } = req.body;

  try {
    if (typeof name !== 'string' || !name.trim()) {
      throw new ValidationError('Name is required.');
    }
    if (typeof brand !== 'string' || !brand.trim()) {
      throw new ValidationError('Brand is required.');
    }

    const cleanCategoryId = parseRequiredPositiveId(category_id, 'Category ID');
    const cleanDoctorId = parseOptionalPositiveId(approved_by_doctor_id, 'Doctor ID');
    const cleanPrice = parseBoundedNumber(price, 'Price', 0, 99999999.99);
    const cleanRating = rating === undefined || rating === ''
      ? 5
      : parseBoundedNumber(rating, 'Rating', 1, 5);
    const cleanStock = stock_quantity === undefined || stock_quantity === ''
      ? 0
      : parseNonNegativeInteger(stock_quantity, 'Stock quantity');

    const query = `
      INSERT INTO products (
        category_id, approved_by_doctor_id, name, brand, 
        price, rating, is_doctor_approved, stock_quantity, description, image_url
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *;
    `;
    const values = [
      cleanCategoryId,
      cleanDoctorId,
      name.trim(),
      brand.trim(),
      cleanPrice,
      cleanRating,
      Boolean(is_doctor_approved),
      cleanStock,
      description || '',
      image_url || null
    ];

    const result = await pool.query(query, values);
    res.status(201).json({ success: true, message: 'Product inserted successfully!', data: result.rows[0] });
  } catch (err) {
    console.error('Error inserting product:', err);
    const status = err instanceof ValidationError ? 400 : 500;
    res.status(status).json({
      success: false,
      error: err instanceof ValidationError ? err.message : 'Product insertion failed.'
    });
  }
});

// UPDATE: Update an existing product in PostgreSQL (Parameterized)
app.put('/api/products/:id', async (req, res) => {
  let productId;
  let cleanCategoryId;
  let cleanDoctorId;
  let cleanPrice;
  let cleanRating;
  let cleanStock;
  let cleanIsApproved;

  try {
    productId = parseRequiredPositiveId(req.params.id, 'Product ID');
    cleanCategoryId = parseOptionalPositiveId(req.body.category_id, 'Category ID');
    cleanDoctorId = parseOptionalPositiveId(req.body.approved_by_doctor_id, 'Doctor ID');
    cleanPrice = req.body.price !== undefined && req.body.price !== ''
      ? parseBoundedNumber(req.body.price, 'Price', 0, 99999999.99)
      : null;
    cleanRating = req.body.rating !== undefined && req.body.rating !== ''
      ? parseBoundedNumber(req.body.rating, 'Rating', 1, 5)
      : null;
    cleanStock = req.body.stock_quantity !== undefined && req.body.stock_quantity !== ''
      ? parseNonNegativeInteger(req.body.stock_quantity, 'Stock quantity')
      : null;
    cleanIsApproved = req.body.is_doctor_approved !== undefined
      ? Boolean(req.body.is_doctor_approved)
      : null;
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }

  const {
    category_id,
    approved_by_doctor_id,
    name,
    brand,
    price,
    rating,
    is_doctor_approved,
    stock_quantity,
    description,
    image_url
  } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');

    const existing = await client.query(
      'SELECT product_id FROM products WHERE product_id = $1 FOR UPDATE;',
      [productId]
    );
    if (existing.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, error: 'Product not found.' });
    }

    const query = `
      UPDATE products
      SET 
        category_id = COALESCE($1, category_id),
        approved_by_doctor_id = $2,
        name = COALESCE($3, name),
        brand = COALESCE($4, brand),
        price = COALESCE($5, price),
        rating = COALESCE($6, rating),
        is_doctor_approved = COALESCE($7, is_doctor_approved),
        stock_quantity = COALESCE($8, stock_quantity),
        description = COALESCE($9, description),
        image_url = COALESCE($10, image_url)
      WHERE product_id = $11
      RETURNING *;
    `;
    const values = [
      cleanCategoryId,
      cleanDoctorId,
      name || null,
      brand || null,
      cleanPrice,
      cleanRating,
      cleanIsApproved,
      cleanStock,
      description !== undefined ? description : null,
      image_url !== undefined ? image_url : null,
      productId
    ];

    const result = await client.query(query, values);
    await client.query('COMMIT');
    res.json({ success: true, message: 'Product updated successfully!', data: result.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error updating product:', err);
    res.status(500).json({ success: false, error: 'Product update failed.' });
  } finally {
    client.release();
  }
});

// DELETE: Delete a product from PostgreSQL
app.delete('/api/products/:id', async (req, res) => {
  let productId;
  try {
    productId = parseRequiredPositiveId(req.params.id, 'Product ID');
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }

  try {
    const query = 'DELETE FROM products WHERE product_id = $1 RETURNING *;';
    const result = await pool.query(query, [productId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Product not found.' });
    }
    res.json({ success: true, message: 'Product deleted successfully!', data: result.rows[0] });
  } catch (err) {
    console.error('Error deleting product:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Filtered Report with Aggregations
app.get('/api/reports/products', async (req, res) => {
  try {
    const {
      minPrice = 0,
      maxPrice = 1000,
      minRating = 1.0,
      maxRating = 5.0,
      categoryId,
      doctorApprovedOnly
    } = req.query;

    const minPriceValue = parseBoundedNumber(minPrice, 'Minimum price', 0, 99999999.99);
    const maxPriceValue = parseBoundedNumber(maxPrice, 'Maximum price', 0, 99999999.99);
    const minRatingValue = parseBoundedNumber(minRating, 'Minimum rating', 1, 5);
    const maxRatingValue = parseBoundedNumber(maxRating, 'Maximum rating', 1, 5);
    if (minPriceValue > maxPriceValue) {
      throw new ValidationError('Minimum price cannot exceed maximum price.');
    }
    if (minRatingValue > maxRatingValue) {
      throw new ValidationError('Minimum rating cannot exceed maximum rating.');
    }

    const conditions = [];
    const params = [];

    // Filter by Price Range
    params.push(minPriceValue);
    conditions.push(`p.price >= $${params.length}`);

    params.push(maxPriceValue);
    conditions.push(`p.price <= $${params.length}`);

    // Filter by Rating Range
    params.push(minRatingValue);
    conditions.push(`p.rating >= $${params.length}`);

    params.push(maxRatingValue);
    conditions.push(`p.rating <= $${params.length}`);

    // Optional Filter: Category Dropdown Selection
    if (categoryId && categoryId !== 'all') {
      params.push(parseRequiredPositiveId(categoryId, 'Category ID'));
      conditions.push(`p.category_id = $${params.length}`);
    }

    // Optional Filter: Doctor Approved Only Toggle
    if (doctorApprovedOnly === 'true') {
      conditions.push(`p.is_doctor_approved = TRUE`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const dataQuery = `
      SELECT 
        p.product_id,
        p.category_id,
        p.approved_by_doctor_id,
        p.name,
        p.brand,
        p.price,
        p.rating,
        p.is_doctor_approved,
        p.stock_quantity,
        p.description,
        p.image_url,
        c.name AS category_name,
        u.username AS approved_by_doctor,
        u.medical_specialty,
        u.avatar_url AS doctor_avatar
      FROM products p
      JOIN categories c ON p.category_id = c.category_id
      LEFT JOIN users u ON p.approved_by_doctor_id = u.user_id
      ${whereClause}
      ORDER BY p.rating DESC, p.price ASC;
    `;

    const summaryQuery = `
      SELECT 
        COUNT(*) AS total_items,
        COALESCE(ROUND(AVG(p.price), 2), 0.00) AS avg_price,
        COALESCE(ROUND(AVG(p.rating), 2), 0.00) AS avg_rating,
        COUNT(CASE WHEN p.is_doctor_approved = TRUE THEN 1 END) AS doctor_approved_count
      FROM products p
      ${whereClause};
    `;

    const [dataResult, summaryResult] = await Promise.all([
      pool.query(dataQuery, params),
      pool.query(summaryQuery, params)
    ]);

    res.json({
      success: true,
      filtersApplied: {
        minPrice,
        maxPrice,
        minRating,
        maxRating,
        categoryId: categoryId || 'all',
        doctorApprovedOnly: doctorApprovedOnly === 'true'
      },
      summary: summaryResult.rows[0],
      reportData: dataResult.rows
    });
  } catch (err) {
    console.error('Error generating report:', err);
    const status = err instanceof ValidationError ? 400 : 500;
    res.status(status).json({
      success: false,
      error: err instanceof ValidationError ? err.message : 'Report generation failed.'
    });
  }
});

// Community Health Discussions
app.get('/api/posts', async (req, res) => {
  try {
    const query = `
      SELECT 
        hp.post_id,
        hp.title,
        hp.content,
        hp.likes_count,
        hp.is_doctor_endorsed,
        hp.created_at,
        u.username AS author_name,
        u.role AS author_role,
        u.medical_specialty,
        u.avatar_url,
        c.name AS category_name,
        c.icon AS category_icon
      FROM health_posts hp
      JOIN users u ON hp.author_id = u.user_id
      JOIN categories c ON hp.category_id = c.category_id
      ORDER BY hp.post_id DESC;
    `;
    const result = await pool.query(query);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('Error fetching posts:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Serve the production React build from the same Cloud Run service.
const clientDistPath = path.resolve(__dirname, '../../client/dist');
app.use(express.static(clientDistPath));
app.get('*', (req, res) => {
  res.sendFile(path.join(clientDistPath, 'index.html'));
});

// Start the server
app.listen(PORT, async () => {
  console.log(`=======================================================`);
  console.log(`🏥 VitalityHub Backend running on http://localhost:${PORT}`);
  console.log(`📦 Testing PostgreSQL database connection...`);
  await testConnection();
  console.log(`=======================================================`);
});
