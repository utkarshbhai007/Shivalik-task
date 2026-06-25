require('dotenv').config();
const mongoose = require('mongoose');
const { Building, Floor, Unit } = require('./models');

const buildingsData = [
  {
    name: "Shivalik Satyamev",
    description: "Premium commercial business hub near Vaishnodevi Circle.",
    address: "SG Highway, near Vaishnodevi Circle, Ahmedabad, Gujarat 382421",
    location: {
      type: "Polygon",
      coordinates: [[
        [72.5458, 23.1280],
        [72.5466, 23.1280],
        [72.5466, 23.1286],
        [72.5458, 23.1286],
        [72.5458, 23.1280] // Outer ring must close
      ]]
    },
    floors: [
      { floorNumber: 1, name: "1st Floor - Retail & Lounge" },
      { floorNumber: 2, name: "2nd Floor - Corporate Suites" },
      { floorNumber: 3, name: "3rd Floor - Tech Incubator" }
    ]
  },
  {
    name: "Vaishnodevi Business Park",
    description: "Modern office towers with state-of-the-art infrastructure.",
    address: "Vaishnodevi Circle Corner, Ahmedabad, Gujarat 382421",
    location: {
      type: "Polygon",
      coordinates: [[
        [72.5435, 23.1300],
        [72.5443, 23.1300],
        [72.5443, 23.1306],
        [72.5435, 23.1306],
        [72.5435, 23.1300]
      ]]
    },
    floors: [
      { floorNumber: 1, name: "Ground Floor - Reception & Cafeteria" },
      { floorNumber: 2, name: "1st Floor - Creative Agencies" },
      { floorNumber: 3, name: "2nd Floor - Financial Hub" }
    ]
  },
  {
    name: "Satyamev Royal Heights",
    description: "High-end luxury corporate workspace towers.",
    address: "Vaishnodevi Road, Ahmedabad, Gujarat 382421",
    location: {
      type: "Polygon",
      coordinates: [[
        [72.5480, 23.1290],
        [72.5488, 23.1290],
        [72.5488, 23.1296],
        [72.5480, 23.1296],
        [72.5480, 23.1290]
      ]]
    },
    floors: [
      { floorNumber: 1, name: "1st Floor - Executive Lounges" },
      { floorNumber: 2, name: "2nd Floor - Shared Workspace" },
      { floorNumber: 3, name: "3rd Floor - Boardrooms & Penthouse Offices" }
    ]
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for seeding...");

    // Clear existing data
    await Building.deleteMany({});
    await Floor.deleteMany({});
    await Unit.deleteMany({});
    console.log("Cleared existing geospatial data.");

    for (const bData of buildingsData) {
      // Create Building
      const building = new Building({
        name: bData.name,
        description: bData.description,
        address: bData.address,
        location: bData.location
      });
      await building.save();
      console.log(`Seeded Building: ${building.name}`);

      for (const fData of bData.floors) {
        // Create Floor
        const floor = new Floor({
          buildingId: building._id,
          floorNumber: fData.floorNumber,
          name: fData.name
        });
        await floor.save();

        // Create 4 units/offices per floor
        for (let u = 1; u <= 4; u++) {
          const unitNumber = `${floor.floorNumber}0${u}`;
          const unit = new Unit({
            buildingId: building._id,
            floorId: floor._id,
            unitNumber: unitNumber,
            name: `Office Suite ${unitNumber}`,
            price: Math.floor(Math.random() * 5000) + 1500, // Random price between 1500 and 6500 tokens
            status: 'Available'
          });
          await unit.save();
        }
      }
    }

    console.log("Seeding completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Seeding error:", error);
    process.exit(1);
  }
}

seed();
