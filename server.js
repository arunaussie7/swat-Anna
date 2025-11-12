import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Initialize SQLite database
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// Promisify database methods
const dbRun = promisify(db.run.bind(db));
const dbGet = promisify(db.get.bind(db));
const dbAll = promisify(db.all.bind(db));

// Initialize database tables
async function initDatabase() {
  // Profiles table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      designation TEXT NOT NULL,
      city TEXT,
      photo_url TEXT,
      role TEXT NOT NULL CHECK(role IN ('admin', 'branch_officer', 'higher_officer')),
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Accused records table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS accused_records (
      id TEXT PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT,
      phone_1 TEXT NOT NULL,
      phone_2 TEXT,
      photo_url TEXT,
      photo_urls TEXT,
      fir_copy_url TEXT,
      crime_description TEXT NOT NULL,
      category TEXT NOT NULL,
      status TEXT DEFAULT 'Punishment Stage' NOT NULL,
      registered_by TEXT,
      modified_by TEXT,
      registered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      modified_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (registered_by) REFERENCES profiles(id),
      FOREIGN KEY (modified_by) REFERENCES profiles(id)
    )
  `);

  // Add photo_urls column if it doesn't exist (for existing databases)
  try {
    await dbRun(`ALTER TABLE accused_records ADD COLUMN photo_urls TEXT`);
  } catch (e) {
    // Column already exists, ignore
  }

  // Modifications table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS modifications (
      id TEXT PRIMARY KEY,
      accused_id TEXT NOT NULL,
      modified_by TEXT,
      changes TEXT NOT NULL,
      modification_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (accused_id) REFERENCES accused_records(id) ON DELETE CASCADE,
      FOREIGN KEY (modified_by) REFERENCES profiles(id)
    )
  `);

  // Create indexes
  await dbRun(`CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email)`);
  await dbRun(`CREATE INDEX IF NOT EXISTS idx_accused_category ON accused_records(category)`);
  await dbRun(`CREATE INDEX IF NOT EXISTS idx_modifications_accused_id ON modifications(accused_id)`);
  
  console.log('Database initialized');
}

initDatabase();

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let folder = 'uploads';
    if (file.fieldname === 'photo') {
      folder = 'uploads/accused-photos';
    } else if (file.fieldname === 'fir') {
      folder = 'uploads/fir-copies';
    } else if (file.fieldname === 'profilePhoto') {
      folder = 'uploads/profile-photos';
    }
    const uploadPath = path.join(__dirname, folder);
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Invalid file type. Only JPEG, PNG, and PDF are allowed.'));
  }
});

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Helper function to generate UUID
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Auth Routes
app.post('/api/signup', upload.single('profilePhoto'), async (req, res) => {
  try {
    const { firstName, lastName, email, phone, designation, city, password, confirmPassword, role } = req.body;

    if (!firstName || !lastName || !email || !phone || !designation || !password || !role) {
      return res.status(400).json({ error: 'All required fields must be provided' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if email already exists
    const existingUser = await dbGet('SELECT id FROM profiles WHERE email = ?', [email]);
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = generateUUID();
    const profileId = generateUUID();

    let photoUrl = null;
    if (req.file) {
      photoUrl = `http://localhost:3001/uploads/profile-photos/${req.file.filename}`;
    }

    await dbRun(
      `INSERT INTO profiles (id, user_id, first_name, last_name, email, phone, designation, city, photo_url, role, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [profileId, userId, firstName, lastName, email, phone, designation, city || null, photoUrl, role, passwordHash]
    );

    const token = jwt.sign(
      { userId, profileId, email, role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Account created successfully',
      token,
      user: {
        id: profileId,
        userId,
        firstName,
        lastName,
        email,
        role
      }
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await dbGet('SELECT * FROM profiles WHERE email = ?', [email]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { userId: user.user_id, profileId: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        userId: user.user_id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role,
        designation: user.designation
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Officers Routes
app.get('/api/officers', authenticateToken, async (req, res) => {
  try {
    // Check if user is admin
    const profile = await dbGet('SELECT role FROM profiles WHERE id = ?', [req.user.profileId]);
    if (profile.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can view all officers' });
    }

    const officers = await dbAll(
      'SELECT id, first_name, last_name, email, phone, designation, city, photo_url, role, created_at FROM profiles ORDER BY created_at DESC'
    );
    res.json(officers);
  } catch (error) {
    console.error('Get officers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Profile Routes
app.get('/api/profile', authenticateToken, async (req, res) => {
  try {
    const profile = await dbGet('SELECT id, first_name, last_name, email, phone, designation, city, photo_url, role FROM profiles WHERE id = ?', [req.user.profileId]);
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }
    res.json({
      id: profile.id,
      first_name: profile.first_name,
      last_name: profile.last_name,
      email: profile.email,
      phone: profile.phone,
      designation: profile.designation,
      city: profile.city,
      photo_url: profile.photo_url,
      role: profile.role
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Accused Records Routes
app.get('/api/accused', authenticateToken, async (req, res) => {
  try {
    const { search, category, page = 1, limit = 100 } = req.query;
    let query = `
      SELECT 
        ar.*,
        r.first_name || ' ' || r.last_name as registered_by_name,
        m.first_name || ' ' || m.last_name as modified_by_name
      FROM accused_records ar
      LEFT JOIN profiles r ON ar.registered_by = r.id
      LEFT JOIN profiles m ON ar.modified_by = m.id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ` AND (ar.first_name LIKE ? OR ar.last_name LIKE ? OR ar.category LIKE ?)`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (category) {
      query += ` AND ar.category = ?`;
      params.push(category);
    }

    query += ` ORDER BY ar.registered_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));

    const records = await dbAll(query, params);
    
    // Format records
    const formattedRecords = records.map(record => {
      let photoUrls = [];
      if (record.photo_urls) {
        try {
          photoUrls = JSON.parse(record.photo_urls);
        } catch (e) {
          photoUrls = record.photo_url ? [record.photo_url] : [];
        }
      } else if (record.photo_url) {
        photoUrls = [record.photo_url];
      }

      return {
        id: record.id,
        first_name: record.first_name,
        last_name: record.last_name,
        email: record.email,
        phone_1: record.phone_1,
        phone_2: record.phone_2,
        photo_url: record.photo_url,
        photo_urls: photoUrls,
        fir_copy_url: record.fir_copy_url,
        crime_description: record.crime_description,
        category: record.category,
        status: record.status,
        registered_at: record.registered_at,
        modified_at: record.modified_at,
        registered_officer: record.registered_by_name ? {
          first_name: record.registered_by_name.split(' ')[0],
          last_name: record.registered_by_name.split(' ').slice(1).join(' ')
        } : null,
        modified_officer: record.modified_by_name ? {
          first_name: record.modified_by_name.split(' ')[0],
          last_name: record.modified_by_name.split(' ').slice(1).join(' ')
        } : null
      };
    });

    res.json(formattedRecords);
  } catch (error) {
    console.error('Get accused records error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/accused/:id', authenticateToken, async (req, res) => {
  try {
    const record = await dbGet(
      `SELECT ar.*, 
        r.first_name || ' ' || r.last_name as registered_by_name,
        m.first_name || ' ' || m.last_name as modified_by_name
      FROM accused_records ar
      LEFT JOIN profiles r ON ar.registered_by = r.id
      LEFT JOIN profiles m ON ar.modified_by = m.id
      WHERE ar.id = ?`,
      [req.params.id]
    );

    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    res.json({
      id: record.id,
      first_name: record.first_name,
      last_name: record.last_name,
      email: record.email,
      phone_1: record.phone_1,
      phone_2: record.phone_2,
      photo_url: record.photo_url,
      fir_copy_url: record.fir_copy_url,
      crime_description: record.crime_description,
      category: record.category,
      status: record.status,
      registered_at: record.registered_at,
      modified_at: record.modified_at,
      registered_officer: record.registered_by_name ? {
        first_name: record.registered_by_name.split(' ')[0],
        last_name: record.registered_by_name.split(' ').slice(1).join(' ')
      } : null,
      modified_officer: record.modified_by_name ? {
        first_name: record.modified_by_name.split(' ')[0],
        last_name: record.modified_by_name.split(' ').slice(1).join(' ')
      } : null
    });
  } catch (error) {
    console.error('Get accused record error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/accused', authenticateToken, upload.fields([
  { name: 'photos', maxCount: 10 },
  { name: 'fir', maxCount: 1 }
]), async (req, res) => {
  try {
    const { firstName, lastName, email, phone1, phone2, crimeDescription, category } = req.body;

    if (!firstName || !lastName || !phone1 || !crimeDescription || !category) {
      return res.status(400).json({ error: 'All required fields must be provided' });
    }

    const recordId = generateUUID();
    let photoUrls = [];
    let firUrl = null;

    if (req.files?.photos && req.files.photos.length > 0) {
      photoUrls = req.files.photos.map((file: any) => 
        `http://localhost:3001/uploads/accused-photos/${file.filename}`
      );
    }

    if (req.files?.fir?.[0]) {
      firUrl = `http://localhost:3001/uploads/fir-copies/${req.files.fir[0].filename}`;
    }

    // Store first photo URL in photo_url field, and all URLs as JSON in photo_urls field
    const primaryPhotoUrl = photoUrls.length > 0 ? photoUrls[0] : null;
    const allPhotoUrls = JSON.stringify(photoUrls);

    await dbRun(
      `INSERT INTO accused_records 
       (id, first_name, last_name, email, phone_1, phone_2, photo_url, photo_urls, fir_copy_url, crime_description, category, status, registered_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [recordId, firstName, lastName, email || null, phone1, phone2 || null, primaryPhotoUrl, allPhotoUrls, firUrl, crimeDescription, category, 'Punishment Stage', req.user.profileId]
    );

    const record = await dbGet('SELECT * FROM accused_records WHERE id = ?', [recordId]);
    res.status(201).json({
      id: record.id,
      first_name: record.first_name,
      last_name: record.last_name,
      email: record.email,
      phone_1: record.phone_1,
      phone_2: record.phone_2,
      photo_url: record.photo_url,
      fir_copy_url: record.fir_copy_url,
      crime_description: record.crime_description,
      category: record.category,
      status: record.status,
      registered_at: record.registered_at
    });
  } catch (error) {
    console.error('Create accused record error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/accused/:id', authenticateToken, upload.fields([
  { name: 'photos', maxCount: 10 },
  { name: 'fir', maxCount: 1 }
]), async (req, res) => {
  try {
    const { firstName, lastName, email, phone1, phone2, crimeDescription, category, status } = req.body;
    const recordId = req.params.id;

    // Get old record for tracking changes
    const oldRecord = await dbGet('SELECT * FROM accused_records WHERE id = ?', [recordId]);
    if (!oldRecord) {
      return res.status(404).json({ error: 'Record not found' });
    }

    const changes = {};
    if (oldRecord.first_name !== firstName) changes.first_name = { old: oldRecord.first_name, new: firstName };
    if (oldRecord.last_name !== lastName) changes.last_name = { old: oldRecord.last_name, new: lastName };
    if (oldRecord.email !== email) changes.email = { old: oldRecord.email, new: email };
    if (oldRecord.phone_1 !== phone1) changes.phone_1 = { old: oldRecord.phone_1, new: phone1 };
    if (oldRecord.phone_2 !== phone2) changes.phone_2 = { old: oldRecord.phone_2, new: phone2 };
    if (oldRecord.category !== category) changes.category = { old: oldRecord.category, new: category };
    if (oldRecord.status !== status) changes.status = { old: oldRecord.status, new: status };
    if (oldRecord.crime_description !== crimeDescription) changes.crime_description = { old: oldRecord.crime_description, new: crimeDescription };

    let firUrl = oldRecord.fir_copy_url;

    const existingPhotoUrls = (() => {
      if (oldRecord.photo_urls) {
        try {
          const parsed = JSON.parse(oldRecord.photo_urls);
          if (Array.isArray(parsed)) {
            return parsed;
          }
        } catch (e) {
          // ignore parse error
        }
      }
      return oldRecord.photo_url ? [oldRecord.photo_url] : [];
    })();

    const newPhotoUrls = [];
    if (req.files?.photos && req.files.photos.length > 0) {
      req.files.photos.forEach((file) => {
        newPhotoUrls.push(`http://localhost:3001/uploads/accused-photos/${file.filename}`);
      });
    }

    const combinedPhotoUrls = [...existingPhotoUrls, ...newPhotoUrls];
    const primaryPhotoUrl = combinedPhotoUrls.length > 0 ? combinedPhotoUrls[0] : null;

    if (newPhotoUrls.length > 0) {
      changes.photo_urls = { old: existingPhotoUrls, new: combinedPhotoUrls };
      changes.photo_url = { old: oldRecord.photo_url, new: primaryPhotoUrl };
    }

    if (req.files?.fir?.[0]) {
      firUrl = `http://localhost:3001/uploads/fir-copies/${req.files.fir[0].filename}`;
      changes.fir_copy_url = { old: oldRecord.fir_copy_url, new: firUrl };
    }

    await dbRun(
      `UPDATE accused_records 
       SET first_name = ?, last_name = ?, email = ?, phone_1 = ?, phone_2 = ?, 
           photo_url = ?, photo_urls = ?, fir_copy_url = ?, crime_description = ?, category = ?, 
           status = ?, modified_by = ?, modified_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [firstName, lastName, email || null, phone1, phone2 || null, primaryPhotoUrl, JSON.stringify(combinedPhotoUrls), firUrl, 
       crimeDescription, category, status, req.user.profileId, recordId]
    );

    // Create modification entry
    if (Object.keys(changes).length > 0) {
      const modId = generateUUID();
      await dbRun(
        'INSERT INTO modifications (id, accused_id, modified_by, changes) VALUES (?, ?, ?, ?)',
        [modId, recordId, req.user.profileId, JSON.stringify(changes)]
      );
    }

    const updatedRecord = await dbGet('SELECT * FROM accused_records WHERE id = ?', [recordId]);
    res.json({
      id: updatedRecord.id,
      first_name: updatedRecord.first_name,
      last_name: updatedRecord.last_name,
      email: updatedRecord.email,
      phone_1: updatedRecord.phone_1,
      phone_2: updatedRecord.phone_2,
      photo_url: updatedRecord.photo_url,
      photo_urls: updatedRecord.photo_urls ? JSON.parse(updatedRecord.photo_urls) : [],
      fir_copy_url: updatedRecord.fir_copy_url,
      crime_description: updatedRecord.crime_description,
      category: updatedRecord.category,
      status: updatedRecord.status,
      modified_at: updatedRecord.modified_at
    });
  } catch (error) {
    console.error('Update accused record error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/accused/:id', authenticateToken, async (req, res) => {
  try {
    // Check if user is admin
    const profile = await dbGet('SELECT role FROM profiles WHERE id = ?', [req.user.profileId]);
    if (profile.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can delete records' });
    }

    await dbRun('DELETE FROM accused_records WHERE id = ?', [req.params.id]);
    res.json({ message: 'Record deleted successfully' });
  } catch (error) {
    console.error('Delete accused record error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

