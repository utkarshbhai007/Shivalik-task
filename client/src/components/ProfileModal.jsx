import React, { useState, useEffect } from 'react';
import { X, User, Database, MapPin, Activity } from 'lucide-react';

export default function ProfileModal({ isOpen, onClose, user }) {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && user) {
      fetchClaims();
    }
  }, [isOpen, user]);

  const fetchClaims = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('earthToken');
      const response = await fetch('http://localhost:5000/api/users/claims', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setClaims(data);
      }
    } catch (err) {
      console.error("Failed to fetch claims", err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md animate-fade-in">
      <div className="glass w-full max-w-2xl p-6 rounded-2xl shadow-2xl relative border border-white/10 text-slate-100 max-h-[85vh] flex flex-col">
        
        {/* Close Button */}
        <button 
          onClick={onClose} 
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-4 mb-6 border-b border-white/10 pb-4">
          <div className="p-4 bg-indigo-600/20 text-indigo-400 rounded-full border border-indigo-500/20">
            <User className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-2xl font-bold font-outfit tracking-wide">
              Operator Profile
            </h2>
            <p className="text-sm text-slate-400 mt-1 flex items-center gap-2">
              <span className="text-indigo-400 font-mono">@{user?.username}</span> • {user?.email}
            </p>
          </div>
        </div>

        {/* Claims List */}
        <div className="flex-1 overflow-y-auto pr-2">
          <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Database className="w-4 h-4" /> Registered Twin Nodes ({claims.length})
          </h3>
          
          {loading ? (
             <div className="flex justify-center items-center h-32">
               <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
             </div>
          ) : claims.length === 0 ? (
            <div className="text-center p-8 bg-slate-900/30 rounded-xl border border-white/5">
              <Activity className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-slate-400 text-sm">No digital twin nodes registered yet.</p>
              <p className="text-slate-500 text-xs mt-1">Explore the map and register available nodes to monitor telemetry.</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {claims.map((claim) => (
                <div key={claim._id} className="bg-slate-900/50 border border-white/10 rounded-xl p-4 flex justify-between items-center hover:bg-slate-900/80 transition-colors">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white font-mono">{claim.unitNumber}</span>
                      <span className="text-sm text-slate-300">{claim.name}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {claim.buildingId?.name || 'Live OSM Structure'}</span>
                      <span>•</span>
                      <span>{claim.floorId?.name || 'Level Layer'}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase text-emerald-400 tracking-wider font-semibold">Active</div>
                    <div className="text-xs text-slate-500 mt-1 font-mono">ID: {claim._id.slice(-6)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
