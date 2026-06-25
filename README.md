# NVIDIA Earth-2 Structural Integration Platform
**A Geospatial Digital Twin Registry MVP**

![NVIDIA Earth-2 Platform](demo_assets/initial_page_load_1782398347475.png)

This project is a high-performance web application built for visualizing, managing, and registering structural digital twin nodes. It integrates a local database registry with live physical footprint data from OpenStreetMap.

## 📸 Platform Previews

| Live OSM Integration | Node Inspection & Telemetry |
| :---: | :---: |
| ![Live OSM](demo_assets/after_sync_1782398370663.png) | ![Telemetry](demo_assets/building_selected_1782398451499.png) |

| Secure Operator Registration | Twin Node Profile Dashboard |
| :---: | :---: |
| ![Auth](demo_assets/registration_form_filled_1782398405384.png) | ![Profile](demo_assets/profile_modal_1782398478743.png) |

> **Note:** A full video demonstration is available in the `demo_assets/` folder.

## 🚀 Features

*   **Live Geospatial Data Integration**: Dynamically fetches real-world physical building boundaries using the **OpenStreetMap Overpass API**, routing requests through a custom Node.js proxy to guarantee CORS compliance and performance.
*   **Dual-Source Rendering Engine**: Powered by **Leaflet.js** and **React-Leaflet**, rendering database-registered nodes (Emerald) and live physical OSM footprints (Indigo) as distinct interactive polygon layers on a CARTO Dark Matter base map.
*   **Real-Time Telemetry Simulation**: Utilizes **Recharts** to display animated, real-time data streams (e.g., HVAC load, structural stress) when inspecting a digital twin node, simulating IoT sensor integrations.
*   **Hierarchical Node Registry**: A dynamic sidebar that breaks down physical boundaries into logical structural layers (Building ➔ Floors ➔ Units).
*   **Role-Based Operator Dashboard**: JWT-secured authentication flow allowing platform operators to securely register nodes. Includes a dedicated Profile Dashboard to manage claimed twin registries.

## 🛠️ Technology Stack (MERN)

*   **Frontend**: React (Vite), TailwindCSS, Leaflet.js, Recharts, Lucide Icons.
*   **Backend**: Node.js, Express.js.
*   **Database**: MongoDB (Mongoose ORM) with GeoJSON spatial data structures.
*   **Authentication**: JSON Web Tokens (JWT) & bcrypt.
*   **External APIs**: OpenStreetMap Overpass API (via HTTP POST Proxy).

## 🧠 Architectural Highlights

1.  **Backend Overpass Proxy**: Solves browser CORS restrictions and unreliable GET query lengths by securely fetching OSM XML/JSON data server-side via HTTP POST form bodies.
2.  **GeoJSON Standardization**: All data (both local MongoDB polygons and live OSM boundaries) are normalized into standard GeoJSON formats before reaching the Leaflet rendering engine, ensuring high performance and UI consistency.
3.  **Null-Safe Rendering**: Implemented defensive filtering on the frontend mapping component to handle race conditions during asynchronous tile loading and API fetches.

## ⚙️ How to Run Locally

### 1. Environment Setup
Ensure you have Node.js installed. In the `server` directory, create a `.env` file with the following variables:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.ybdc6r2.mongodb.net/?appName=Cluster0
JWT_SECRET=your_super_secret_key
```

### 2. Start the Backend (Node/Express)
```bash
cd server
npm install
npm start
```
*The server will run on http://localhost:5000*

### 3. Start the Frontend (React/Vite)
Open a new terminal window:
```bash
cd client
npm install
npm run dev
```
*The application will run on http://localhost:5173*

## 🔮 Future Roadmap (Scaling to Production)

*   **Spatial Indexing**: Implement MongoDB `$geoIntersects` and `$near` indexes tied to the Leaflet viewport bounds to dynamically load nodes as the map pans, allowing global scale.
*   **IoT WebSockets**: Replace the simulated React `setInterval` telemetry with a live `Socket.io` connection streaming actual hardware sensor data.
*   **Redis Caching**: Cache the Overpass API physical boundaries in a Redis layer to reduce external API dependency and achieve sub-10ms load times.
*   **3D Extrusion**: Migrate from 2D Leaflet polygons to Mapbox GL JS / Deck.gl using the `building:levels` property to render full 3D digital twins.

---
*Developed as a technical demonstration for Shivalik.*
