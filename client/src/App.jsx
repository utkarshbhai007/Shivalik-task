import React, { useState, useEffect } from 'react';
import GeospatialMap from './components/MapContainer';
import Sidebar from './components/Sidebar';
import AuthModal from './components/AuthModal';
import ProfileModal from './components/ProfileModal';
import { 
  Landmark, 
  Search, 
  LogOut, 
  Compass, 
  Coins, 
  User, 
  AlertCircle, 
  CheckCircle2, 
  Building,
  RefreshCw
} from 'lucide-react';

export default function App() {
  const [dbBuildings, setDbBuildings] = useState([]);
  const [osmBuildings, setOsmBuildings] = useState([]);
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [user, setUser] = useState(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [toast, setToast] = useState({ message: '', type: '' });
  const [fetchingOsm, setFetchingOsm] = useState(false);
  
  // Map positioning state centered on Vaishnodevi Circle, Ahmedabad
  const [mapCenter, setMapCenter] = useState([23.1295, 72.5448]);
  const [mapZoom, setMapZoom] = useState(16);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch db buildings, dynamic OSM Overpass buildings, and initialize user session
  useEffect(() => {
    fetchDbBuildings();
    fetchLiveOsmBuildings();
    
    const storedUser = localStorage.getItem('earthUser');
    const token = localStorage.getItem('earthToken');
    if (storedUser && token) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const fetchDbBuildings = () => {
    fetch('http://localhost:5000/api/buildings')
      .then(res => res.json())
      .then(data => setDbBuildings(data))
      .catch(err => console.error("Error fetching database nodes:", err));
  };

  const fetchLiveOsmBuildings = async () => {
    setFetchingOsm(true);
    try {
      // Call our Express backend proxy — it fetches from Overpass API server-side (no CORS!)
      const response = await fetch('http://localhost:5000/api/osm/buildings');
      if (!response.ok) throw new Error(`Server proxy error: ${response.status}`);
      const parsed = await response.json();
      setOsmBuildings(parsed);
      showToast(`Live OSM sync: ${parsed.length} physical twin nodes loaded!`, 'info');
    } catch (err) {
      console.error("Error fetching live OSM nodes:", err);
      showToast("Live OSM sync failed. Displaying MERN registry nodes only.", "error");
    } finally {
      setFetchingOsm(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast({ message: '', type: '' });
    }, 4000);
  };

  const handleLogout = () => {
    localStorage.removeItem('earthToken');
    localStorage.removeItem('earthUser');
    setUser(null);
    showToast('Logged out of NVIDIA Earth-2 platform.', 'info');
  };

  const handleRecenter = () => {
    setMapCenter([23.1295, 72.5448]);
    setMapZoom(16);
  };

  // Combine both MERN database nodes and live dynamic Overpass API nodes
  const allBuildings = [...dbBuildings, ...osmBuildings];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    const matched = allBuildings.find(b => 
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.address.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (matched) {
      const coords = matched.location.coordinates[0];
      const latSum = coords.reduce((acc, c) => acc + c[1], 0);
      const lngSum = coords.reduce((acc, c) => acc + c[0], 0);
      const centerLat = latSum / coords.length;
      const centerLng = lngSum / coords.length;

      setMapCenter([centerLat, centerLng]);
      setMapZoom(17.5);
      setSelectedBuilding(matched);
      showToast(`Focused on twin node ${matched.name}`, 'success');
    } else {
      showToast("No digital twin nodes found matching that description.", 'error');
    }
  };

  // If selecting an OSM building that is not saved in DB, mock a DB node structure so sidebar works seamlessly
  const handleSelectBuilding = (building) => {
    if (building.isOsm) {
      // Create a transient local representation with virtual floors
      const transientBuilding = {
        ...building,
        // Map transient ID to a deterministic string
        _id: building._id
      };
      setSelectedBuilding(transientBuilding);
    } else {
      setSelectedBuilding(building);
    }
  };

  return (
    <div className="w-screen h-screen flex flex-col bg-slate-950 font-inter overflow-hidden select-none">
      
      {/* Premium Header */}
      <header className="glass h-16 shrink-0 flex items-center justify-between px-6 z-25 relative border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-lg text-white shadow-lg shadow-blue-500/20">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold font-outfit tracking-wide bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent m-0 leading-none">
              NVIDIA Earth-2
            </h1>
            <span className="text-[10px] text-blue-400 font-bold tracking-widest uppercase">
              Structural Integration Platform
            </span>
          </div>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative w-96">
          <input 
            type="text" 
            placeholder="Search structural digital twin nodes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900/60 border border-white/10 rounded-full py-1.5 pl-4 pr-10 text-xs text-white focus:outline-none focus:border-blue-500 transition-colors"
          />
          <button type="submit" className="absolute right-3 text-slate-400 hover:text-white cursor-pointer">
            <Search className="w-4 h-4" />
          </button>
        </form>

        {/* User profile controls */}
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchLiveOsmBuildings}
            disabled={fetchingOsm}
            className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white border border-white/10 hover:border-white/20 bg-slate-900/40 px-3 py-1.5 rounded-full transition-colors cursor-pointer disabled:opacity-50"
            title="Fetch live nodes from OpenStreetMap Overpass API"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-blue-400 ${fetchingOsm ? 'animate-spin' : ''}`} />
            {fetchingOsm ? 'Syncing OSM...' : 'Sync Live OSM'}
          </button>

          <button 
            onClick={handleRecenter}
            className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white border border-white/10 hover:border-white/20 bg-slate-900/40 px-3 py-1.5 rounded-full transition-colors cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-blue-400" />
            Recenter Vaishnodevi
          </button>

          {user ? (
            <div className="flex items-center gap-3 bg-slate-900/80 border border-white/10 pl-3 pr-2 py-1 rounded-full">
              <button 
                onClick={() => setIsProfileOpen(true)}
                className="flex flex-col items-end hover:opacity-80 transition-opacity text-left cursor-pointer"
              >
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <User className="w-3 h-3 text-blue-400" /> @{user.username}
                </span>
                <span className="text-[9px] text-slate-400 hover:text-indigo-400 transition-colors">View Profile & Nodes</span>
              </button>
              <button 
                onClick={handleLogout}
                className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-full transition-colors cursor-pointer"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setIsAuthOpen(true)}
              className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs px-4 py-2 rounded-full shadow-lg shadow-blue-600/20 transition-all cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Main Area */}
      <main className="flex-1 flex relative">
        {/* Full-screen Map */}
        <div className="flex-1 h-full z-1">
          <GeospatialMap 
            buildings={allBuildings}
            selectedBuilding={selectedBuilding}
            onSelectBuilding={handleSelectBuilding}
            mapCenter={mapCenter}
            mapZoom={mapZoom}
          />
        </div>

        {/* Floating Sidebar (Right Side) */}
        <div className="w-full md:w-105 h-full glass border-l border-white/10 z-10 relative flex flex-col shadow-2xl">
          <Sidebar 
            selectedBuilding={selectedBuilding}
            onClose={() => setSelectedBuilding(null)}
            user={user}
            onTriggerAuth={() => setIsAuthOpen(true)}
            onClaimSuccess={(msg) => {
              showToast(msg, 'success');
              fetchDbBuildings();
            }}
          />
        </div>
      </main>

      {/* Toast Notification */}
      {toast.message && (
        <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl border shadow-xl animate-bounce ${
          toast.type === 'error' 
            ? 'bg-red-950/80 border-red-500/30 text-red-200' 
            : toast.type === 'info'
            ? 'bg-blue-950/80 border-blue-500/30 text-blue-200'
            : 'bg-emerald-950/80 border-emerald-500/30 text-emerald-200'
        }`}>
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-400" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-blue-400" />
          )}
          <span className="text-xs font-semibold">{toast.message}</span>
        </div>
      )}

      {/* Authentication Modal */}
      <AuthModal 
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(u) => {
          setUser(u);
          showToast(`Welcome to NVIDIA Earth-2 console, @${u.username}!`, 'success');
        }}
      />

      {/* User Profile / Claims Modal */}
      <ProfileModal 
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        user={user}
      />
    </div>
  );
}
