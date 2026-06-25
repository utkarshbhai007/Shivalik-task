const mongoose = require('mongoose');

// User Schema
const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

// Building Schema (GeoJSON Polygon representing boundary)
const BuildingSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  address: { type: String },
  location: {
    type: {
      type: String,
      enum: ['Polygon'],
      required: true
    },
    coordinates: {
      type: [[[Number]]], // Array of arrays of arrays of numbers (longitude, latitude)
      required: true
    }
  }
});

// Floor Schema (Nested under Building)
const FloorSchema = new mongoose.Schema({
  buildingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Building', required: true },
  floorNumber: { type: Number, required: true },
  name: { type: String, required: true }
});

// Unit/Office Schema (Nested under Floor)
const UnitSchema = new mongoose.Schema({
  buildingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Building', required: true },
  floorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Floor', required: true },
  unitNumber: { type: String, required: true },
  name: { type: String, required: true },
  status: { type: String, enum: ['Available', 'Claimed'], default: 'Available' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  price: { type: Number, default: 1000 }, // price in digital tokens or currency
  claimedAt: { type: Date, default: null }
});

module.exports = {
  User: mongoose.model('User', UserSchema),
  Building: mongoose.model('Building', BuildingSchema),
  Floor: mongoose.model('Floor', FloorSchema),
  Unit: mongoose.model('Unit', UnitSchema)
};
