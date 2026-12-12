import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runSeed() {
  console.log('🔄 Starting VitalityHub database initialization and seed with verified images...');

  try {
    // 1. Read and execute schema.sql
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('📦 Executing schema.sql (creating tables, constraints, indexes)...');
    await pool.query(schemaSql);
    console.log('✅ Tables created successfully.');

    // 2. Insert Users (Doctors and Community Members with Verified Avatars)
    console.log('👤 Seeding users (doctors and members)...');
    const usersQuery = `
      INSERT INTO users (username, email, role, medical_specialty, avatar_url) VALUES
      ('dr_emily_chen', 'dr.chen@vitalityhub.org', 'doctor', 'Cardiologist & Preventive Medicine', 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=160&q=80'),
      ('dr_marcus_vance', 'dr.vance@vitalityhub.org', 'doctor', 'Sleep Specialist & Neurologist', 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=160&q=80'),
      ('dr_aisha_patel', 'dr.patel@vitalityhub.org', 'doctor', 'Holistic & Sports Nutritionist', 'https://images.unsplash.com/photo-1594824813583-0941544280b1?auto=format&fit=crop&w=160&q=80'),
      ('sarah_wellness', 'sarah.k@example.com', 'member', NULL, 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80'),
      ('jordan_fit', 'jordan.m@example.com', 'member', NULL, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80'),
      ('alex_running', 'alex.t@example.com', 'member', NULL, 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80'),
      ('maya_health', 'maya.p@example.com', 'member', NULL, 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&q=80')
      RETURNING user_id, username, role;
    `;
    const usersRes = await pool.query(usersQuery);
    const doctorMap = {};
    usersRes.rows.forEach(u => {
      if (u.role === 'doctor') doctorMap[u.username] = u.user_id;
    });

    // 3. Insert Categories
    console.log('🏷️ Seeding categories...');
    const categoriesQuery = `
      INSERT INTO categories (name, description, icon) VALUES
      ('Heart & Cardiovascular', 'Blood pressure management, cholesterol care, and cardio health tools', 'activity'),
      ('Sleep & Circadian Health', 'Sleep quality tracking, light therapy, and recovery aids', 'moon'),
      ('Nutrition & Dietary Health', 'Doctor-formulated vitamins, gut health supplements, and organic superfoods', 'apple'),
      ('Ergonomics & Physical Therapy', 'Posture correctors, massage guns, and joint mobility support', 'shield'),
      ('Mental Wellness & Mindfulness', 'Aromatherapy, stress-relief devices, and mindfulness accessories', 'smile')
      RETURNING category_id, name;
    `;
    const categoriesRes = await pool.query(categoriesQuery);
    const catMap = {};
    categoriesRes.rows.forEach(c => {
      catMap[c.name] = c.category_id;
    });

    // 4. Insert Marketplace Products with Curated, Highly-Relevant Images
    console.log('🛍️ Seeding marketplace products with curated photos...');
    const products = [
      {
        cat: catMap['Heart & Cardiovascular'],
        doc: doctorMap['dr_emily_chen'],
        name: 'OMRON Evolv Wireless Blood Pressure Monitor',
        brand: 'OMRON Healthcare',
        price: 79.99,
        rating: 4.85,
        approved: true,
        stock: 45,
        desc: 'Clinically validated, FDA-cleared upper arm cuff with Bluetooth smartphone sync.',
        img: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=500&q=80'
      },
      {
        cat: catMap['Heart & Cardiovascular'],
        doc: doctorMap['dr_emily_chen'],
        name: 'CoQ10 Heart Health 200mg Softgels',
        brand: 'PureVital Labs',
        price: 28.50,
        rating: 4.60,
        approved: true,
        stock: 120,
        desc: 'Cardiologist-recommended high-absorption Ubiquinol for mitochondrial cellular energy.',
        img: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=500&q=80'
      },
      {
        cat: catMap['Nutrition & Dietary Health'],
        doc: doctorMap['dr_aisha_patel'],
        name: 'Triple-Strength Omega-3 Fish Oil (EPA/DHA)',
        brand: 'Nordic Purity',
        price: 34.99,
        rating: 4.90,
        approved: true,
        stock: 80,
        desc: 'Molecularly distilled deep sea wild fish oil with third-party purity certification.',
        img: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?auto=format&fit=crop&w=500&q=80'
      },
      {
        cat: catMap['Nutrition & Dietary Health'],
        doc: null,
        name: 'Organic Electrolyte Hydration Powder (30pk)',
        brand: 'HydraWave',
        price: 24.95,
        rating: 4.25,
        approved: false,
        stock: 200,
        desc: 'Zero-sugar mineral hydration mix with real lemon and Himalayan pink salt.',
        img: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=500&q=80'
      },
      {
        cat: catMap['Sleep & Circadian Health'],
        doc: doctorMap['dr_marcus_vance'],
        name: 'Circadian 10,000 Lux Light Therapy Lamp',
        brand: 'LuminaHealth',
        price: 59.99,
        rating: 4.75,
        approved: true,
        stock: 35,
        desc: 'UV-free daylight simulator designed to regulate melatonin and beat seasonal fatigue.',
        img: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=500&q=80'
      },
      {
        cat: catMap['Sleep & Circadian Health'],
        doc: null,
        name: 'Contoured Memory Foam Cervical Pillow',
        brand: 'RestRight',
        price: 39.99,
        rating: 4.30,
        approved: false,
        stock: 60,
        desc: 'Ergonomic neck support pillow designed by physical therapists for spine alignment.',
        img: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=500&q=80'
      },
      {
        cat: catMap['Ergonomics & Physical Therapy'],
        doc: null,
        name: 'Deep Tissue Percussion Massage Gun',
        brand: 'TheraPulse',
        price: 89.95,
        rating: 4.50,
        approved: false,
        stock: 40,
        desc: 'Whisper-quiet brushless motor with 6 interchangeable heads for myofascial relief.',
        img: 'https://images.unsplash.com/photo-1600618528240-fb9fc9645c34?auto=format&fit=crop&w=500&q=80'
      },
      {
        cat: catMap['Ergonomics & Physical Therapy'],
        doc: doctorMap['dr_emily_chen'],
        name: 'Orthopedic Ergonomic Lumbar Support Cushion',
        brand: 'SpineCare Pro',
        price: 32.00,
        rating: 4.70,
        approved: true,
        stock: 75,
        desc: 'Memory foam backrest recommended by orthopedic surgeons for desk workers.',
        img: 'https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=500&q=80'
      },
      {
        cat: catMap['Mental Wellness & Mindfulness'],
        doc: null,
        name: 'Weighted Sensory Calming Blanket (15 lbs)',
        brand: 'SerenaBed',
        price: 68.00,
        rating: 4.40,
        approved: false,
        stock: 25,
        desc: 'Glass bead evenly distributed pressure blanket for anxiety relief and nervous system calm.',
        img: 'https://images.unsplash.com/photo-1600121848594-d8644e57abab?auto=format&fit=crop&w=500&q=80'
      },
      {
        cat: catMap['Nutrition & Dietary Health'],
        doc: doctorMap['dr_aisha_patel'],
        name: 'Spore-Based Daily Probiotic 50 Billion CFU',
        brand: 'BiomeGuard',
        price: 42.50,
        rating: 4.80,
        approved: true,
        stock: 90,
        desc: 'Acid-resistant survivable probiotic strains for digestive comfort and immune resilience.',
        img: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?auto=format&fit=crop&w=500&q=80'
      }
    ];

    for (const p of products) {
      await pool.query(
        `INSERT INTO products (category_id, approved_by_doctor_id, name, brand, price, rating, is_doctor_approved, stock_quantity, description, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10);`,
        [p.cat, p.doc, p.name, p.brand, p.price, p.rating, p.approved, p.stock, p.desc, p.img]
      );
    }

    // 5. Insert Sample Educational Health Posts
    console.log('📝 Seeding health discussions & educational posts...');
    const member1 = usersRes.rows.find(u => u.role === 'member').user_id;
    const posts = [
      {
        author: doctorMap['dr_marcus_vance'],
        cat: catMap['Sleep & Circadian Health'],
        title: 'How Morning Sunlight Sets Your Sleep-Wake Cycle',
        content: 'Getting 10-15 minutes of natural sunlight within 30 minutes of waking suppresses melatonin and resets your cortisol circadian clock.',
        likes: 42,
        endorsed: true
      },
      {
        author: doctorMap['dr_emily_chen'],
        cat: catMap['Heart & Cardiovascular'],
        title: 'Understanding Blood Pressure Numbers: Systolic vs Diastolic',
        content: 'Systolic measures arterial pressure during heartbeats, while diastolic measures pressure between beats. Both are critical markers for cardiovascular longevity.',
        likes: 58,
        endorsed: true
      },
      {
        author: member1,
        cat: catMap['Ergonomics & Physical Therapy'],
        title: '5 Quick Desk Stretches to Relieve Lower Back Tension',
        content: 'Simple thoracic extensions and seated hamstring stretches you can do without leaving your chair during long study sessions.',
        likes: 27,
        endorsed: false
      }
    ];

    for (const post of posts) {
      await pool.query(
        `INSERT INTO health_posts (author_id, category_id, title, content, likes_count, is_doctor_endorsed)
         VALUES ($1, $2, $3, $4, $5, $6);`,
        [post.author, post.cat, post.title, post.content, post.likes, post.endorsed]
      );
    }

    console.log('🎉 VitalityHub database successfully seeded with clean images!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error during database seeding:', err);
    process.exit(1);
  }
}

runSeed();
