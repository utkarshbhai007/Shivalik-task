require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const https = require('https');
const { User, Building, Floor, Unit } = require('./models');

const app = express();
app.use(express.json());
app.use(cors());

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('Connected to MongoDB database.'))
  .catch(err => console.error('MongoDB connection error:', err));

// JWT Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ message: 'Access Token Required' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid or Expired Token' });
    req.user = user;
    next();
  });
};

// --- AUTHENTICATION ROUTES ---

// Sign Up
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Please fill in all fields' });
    }

    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) {
      return res.status(400).json({ message: 'Username or Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ username, email, password: hashedPassword });
    await user.save();

    const token = jwt.sign({ id: user._id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user._id, username: user.username, email: user.email } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Log In
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Please fill in all fields' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user._id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, username: user.username, email: user.email } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Verify Current User
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// --- GEOSPATIAL & REGISTRY ROUTES ---

// Get all buildings with their location boundaries
app.get('/api/buildings', async (req, res) => {
  try {
    const buildings = await Building.find();
    res.json(buildings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get detailed building hierarchy: Building -> Floors -> Units (including owners if claimed)
app.get('/api/buildings/:id/details', async (req, res) => {
  try {
    const building = await Building.findById(req.params.id);
    if (!building) return res.status(404).json({ message: 'Building not found' });

    const floors = await Floor.find({ buildingId: building._id }).sort({ floorNumber: 1 });
    const units = await Unit.find({ buildingId: building._id })
      .populate('owner', 'username email')
      .sort({ unitNumber: 1 });

    res.json({
      building,
      floors,
      units
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get user claimed properties
app.get('/api/users/claims', authenticateToken, async (req, res) => {
  try {
    const units = await Unit.find({ owner: req.user.id })
      .populate('buildingId', 'name address')
      .populate('floorId', 'name floorNumber');
    res.json(units);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Claim a Unit
app.post('/api/units/:id/claim', authenticateToken, async (req, res) => {
  try {
    const unit = await Unit.findById(req.params.id);
    if (!unit) return res.status(404).json({ message: 'Unit not found' });

    if (unit.status === 'Claimed') {
      return res.status(400).json({ message: 'This unit has already been claimed by another user.' });
    }

    unit.status = 'Claimed';
    unit.owner = req.user.id;
    unit.claimedAt = new Date();
    await unit.save();

    const populatedUnit = await Unit.findById(unit._id).populate('owner', 'username email');

    res.json({ message: 'Property claimed successfully!', unit: populatedUnit });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// --- OVERPASS OSM PROXY (bypasses CORS for live building footprints) ---
// Uses HTTP POST with form body — the correct, reliable Overpass API protocol
app.get('/api/osm/buildings', async (req, res) => {
  const bbox = '23.123,72.540,23.136,72.550'; // Vaishnodevi Circle, Ahmedabad
  const query = `[out:json][timeout:30];(way["building"](${bbox}););out geom;`;
  const postBody = `data=${encodeURIComponent(query)}`;

  try {
    const data = await new Promise((resolve, reject) => {
      const options = {
        hostname: 'overpass-api.de',
        path: '/api/interpreter',
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(postBody),
          'User-Agent': 'NvidiaEarth2DigitalTwinPlatform/1.0'
        }
      };

      const request = https.request(options, (apiRes) => {
        let body = '';
        apiRes.on('data', chunk => body += chunk);
        apiRes.on('end', () => {
          console.log(`Overpass responded: HTTP ${apiRes.statusCode}, body length: ${body.length}`);
          if (apiRes.statusCode !== 200) {
            return reject(new Error(`Overpass HTTP ${apiRes.statusCode}: ${body.substring(0, 200)}`));
          }
          try { resolve(JSON.parse(body)); }
          catch (e) { reject(new Error(`JSON parse failed. Body preview: ${body.substring(0, 200)}`)); }
        });
      });

      request.on('error', reject);
      request.setTimeout(35000, () => {
        request.destroy();
        reject(new Error('Overpass API request timed out after 35s'));
      });
      request.write(postBody);
      request.end();
    });

    // Transform Overpass way elements into GeoJSON-compatible objects
    const elements = data.elements || [];
    console.log(`Overpass returned ${elements.length} raw elements`);

    const buildings = elements
      .filter(el => el.type === 'way' && el.geometry && el.geometry.length >= 3)
      .map(el => {
        const coords = el.geometry.map(pt => [pt.lon, pt.lat]);
        // Close polygon ring if open
        const first = coords[0], last = coords[coords.length - 1];
        if (first[0] !== last[0] || first[1] !== last[1]) {
          coords.push([first[0], first[1]]);
        }
        const levels = el.tags['building:levels'];
        const name = el.tags.name
          || `OSM Node ${el.id}${levels ? ` (${levels} Lvl)` : ''}`;
        return {
          _id: `osm-${el.id}`,
          name,
          description: `Live physical footprint · OSM Overpass API · Type: ${el.tags.building || 'general'}.`,
          address: 'Vaishnodevi Circle Area, Ahmedabad, Gujarat',
          location: { type: 'Polygon', coordinates: [coords] },
          isOsm: true
        };
      });

    console.log(`Returning ${buildings.length} OSM building polygons to client`);
    res.json(buildings);
  } catch (err) {
    console.error('Overpass proxy error:', err.message);
    res.status(502).json({ message: 'Live OSM sync failed', error: err.message });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
