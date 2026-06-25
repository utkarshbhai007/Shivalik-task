import React, { useState, useEffect } from 'react';
import { Landmark, ShieldCheck, MapPin, Coins, Sparkles, Building, Layers, Activity } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer, YAxis, Tooltip } from 'recharts';

// Component to simulate live IoT telemetry stream for a digital twin node
function LiveTelemetryChart() {
  const [data, setData] = useState(Array.from({ length: 15 }, (_, i) => ({ time: i, value: 50 + Math.random() * 20 })));

  useEffect(() => {
    const interval = setInterval(() => {
      setData(prev => {
        const newData = [...prev.slice(1)];
        const lastVal = newData[newData.length - 1].value;
        const nextVal = Math.max(20, Math.min(100, lastVal + (Math.random() - 0.5) * 15));
        newData.push({ time: Date.now(), value: nextVal });
        return newData;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-16 w-full mt-2 bg-slate-950/50 rounded-lg p-2 border border-indigo-500/10">
      <div className="flex justify-between items-center mb-1">
        <span className="text-[9px] text-indigo-400 font-mono uppercase tracking-widest flex items-center gap-1">
          <Activity className="w-3 h-3 animate-pulse text-indigo-400" /> Live Telemetry
        </span>
        <span className="text-[9px] text-slate-500 font-mono">{data[data.length - 1].value.toFixed(1)} kW</span>
      </div>
      <ResponsiveContainer width="100%" height="70%">
        <LineChart data={data}>
          <YAxis domain={['auto', 'auto']} hide />
          <Tooltip 
            contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: 'none', borderRadius: '4px', fontSize: '10px', color: '#818cf8' }} 
            itemStyle={{ color: '#818cf8' }}
            labelStyle={{ display: 'none' }}
          />
          <Line type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function Sidebar({ 
  selectedBuilding, 
  onClose, 
  user, 
  onTriggerAuth, 
  onClaimSuccess 
}) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [claimingId, setClaimingId] = useState(null);
  const [expandedFloor, setExpandedFloor] = useState(null);

  // Fetch building hierarchy details (floors and units) when selection changes
  useEffect(() => {
    if (selectedBuilding) {
      if (selectedBuilding.isOsm) {
        // Automatically generate a dynamic, infinite-like mock hierarchy for live OSM structures!
        setLoading(true);
        setTimeout(() => {
          const floors = [
            { _id: `f1-${selectedBuilding._id}`, floorNumber: 1, name: "Level 1 - Structural Sensors" },
            { _id: `f2-${selectedBuilding._id}`, floorNumber: 2, name: "Level 2 - HVAC Controller Node" },
            { _id: `f3-${selectedBuilding._id}`, floorNumber: 3, name: "Level 3 - Main Server Rack" }
          ];
          const units = [];
          floors.forEach(f => {
            for (let u = 1; u <= 3; u++) {
              const unitNumber = `${f.floorNumber}0${u}`;
              units.push({
                _id: `u-${selectedBuilding._id}-${f._id}-${u}`,
                buildingId: selectedBuilding._id,
                floorId: f._id,
                unitNumber: unitNumber,
                name: u === 1 ? 'Primary Node Controller' : u === 2 ? 'Telemetry Transceiver' : 'Secondary System Monitor',
                price: Math.floor(Math.random() * 2000) + 1000,
                status: 'Available',
                owner: null
              });
            }
          });
          setDetails({ building: selectedBuilding, floors, units });
          setExpandedFloor(floors[0]._id);
          setLoading(false);
        }, 300);
      } else {
        setLoading(true);
        fetch(`http://localhost:5000/api/buildings/${selectedBuilding._id}/details`)
          .then(res => res.json())
          .then(data => {
            setDetails(data);
            if (data.floors && data.floors.length > 0) {
              setExpandedFloor(data.floors[0]._id);
            }
            setLoading(false);
          })
          .catch(err => {
            console.error(err);
            setLoading(false);
          });
      }
    } else {
      setDetails(null);
    }
  }, [selectedBuilding]);

  const handleClaim = async (unitId) => {
    if (!user) {
      onTriggerAuth();
      return;
    }

    setClaimingId(unitId);
    
    // For live OSM structures, perform local claim simulation
    if (selectedBuilding.isOsm) {
      setTimeout(() => {
        const updatedUnits = details.units.map(u => 
          u._id === unitId 
            ? { ...u, status: 'Claimed', owner: { username: user.username } } 
            : u
        );
        setDetails({ ...details, units: updatedUnits });
        onClaimSuccess("Digital Twin Node Registered Successfully!");
        setClaimingId(null);
      }, 500);
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/api/units/${unitId}/claim`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('earthToken')}`
        }
      });
      const data = await response.ok ? await response.json() : null;
      if (data) {
        const updatedUnits = details.units.map(u => 
          u._id === unitId ? data.unit : u
        );
        setDetails({ ...details, units: updatedUnits });
        onClaimSuccess("Digital Twin Node Registered Successfully!");
      } else {
        const errorData = await response.json();
        alert(errorData.message || "Failed to register node");
      }
    } catch (err) {
      console.error(err);
      alert("Error connecting to registration endpoint");
    } finally {
      setClaimingId(null);
    }
  };

  if (!selectedBuilding) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-slate-950/40">
        <div className="p-4 bg-blue-500/10 text-blue-400 rounded-full mb-4 border border-blue-500/20 animate-pulse">
          <Landmark className="w-10 h-10" />
        </div>
        <h3 className="text-lg font-bold font-outfit text-slate-100">Select Structural Twin Node</h3>
        <p className="text-xs text-slate-400 max-w-xs mt-2 leading-relaxed">
          Click any highlighted boundary near Vaishnodevi Circle on the map to inspect its digital twin telemetry and structural layers.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-slate-950/90 text-slate-100">
      
      {/* Building Banner / Info */}
      <div className="p-6 border-b border-white/10 bg-slate-900/30">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-[10px] text-blue-400 font-bold uppercase tracking-widest bg-blue-400/10 px-2 py-0.5 rounded border border-blue-500/25">
              {selectedBuilding.isOsm ? 'Live OSM Footprint' : 'MERN Registry Node'}
            </span>
            <h2 className="text-2xl font-extrabold font-outfit mt-2 tracking-wide text-white">{selectedBuilding.name}</h2>
          </div>
          <button 
            onClick={onClose} 
            className="text-slate-400 hover:text-white text-xs border border-white/10 hover:border-white/20 bg-slate-900/40 px-2 py-1 rounded transition-colors cursor-pointer"
          >
            Collapse
          </button>
        </div>
        
        <p className="text-xs text-slate-400 mt-2 flex items-start gap-1">
          <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
          <span>{selectedBuilding.address}</span>
        </p>
        <p className="text-xs text-slate-300 mt-3 italic leading-relaxed">
          "{selectedBuilding.description}"
        </p>
      </div>

      {/* Main Hierarchy Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {loading ? (
          <div className="h-48 flex flex-col items-center justify-center space-y-2">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-xs text-slate-400">Loading Twin Node Sub-layers...</span>
          </div>
        ) : details ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400 border-b border-white/5 pb-2">
              <span className="font-semibold uppercase tracking-wider flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" /> Structural Data Layers
              </span>
              <span>{details.units.length} Monitored Sub-Nodes</span>
            </div>

            {/* List Floors */}
            {details.floors.map((floor) => {
              const floorUnits = details.units.filter(u => u.floorId === floor._id || u.floorId?._id === floor._id);
              const isExpanded = expandedFloor === floor._id;

              return (
                <div key={floor._id} className="border border-white/5 rounded-xl overflow-hidden bg-slate-900/10">
                  {/* Floor Header */}
                  <button 
                    onClick={() => setExpandedFloor(isExpanded ? null : floor._id)}
                    className="w-full flex items-center justify-between p-4 bg-slate-900/40 hover:bg-slate-900/60 transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-600/10 text-blue-400 rounded-lg border border-blue-500/10">
                        <Building className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">{floor.name}</h4>
                        <p className="text-[10px] text-slate-400">Floor level {floor.floorNumber}</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
                      {floorUnits.length} Nodes
                    </span>
                  </button>

                  {/* Floor Units List */}
                  {isExpanded && (
                    <div className="p-3 bg-slate-950/40 divide-y divide-white/5">
                      {floorUnits.map((unit) => (
                        <div key={unit._id} className="py-3 flex items-center justify-between first:pt-1 last:pb-1">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white font-mono">{unit.unitNumber}</span>
                              <span className="text-xs text-slate-300">{unit.name}</span>
                            </div>
                            
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[10px] flex items-center gap-0.5 text-blue-400 font-semibold">
                                <Coins className="w-3 h-3 text-slate-500" /> compute price: {unit.price} units
                              </span>
                              {unit.status === 'Claimed' && (
                                <span className="text-[9px] text-slate-400 font-mono">
                                  Operator: <span className="text-blue-400 font-bold">@{unit.owner?.username || 'user'}</span>
                                </span>
                              )}
                            </div>
                            
                            {/* LIVE TELEMETRY CHART */}
                            <LiveTelemetryChart />
                            
                          </div>

                          {/* Action Button */}
                          {unit.status === 'Claimed' ? (
                            <div className="flex items-center gap-1 text-[10px] text-blue-400 font-bold bg-blue-500/15 border border-blue-500/25 px-2.5 py-1.5 rounded-lg select-none">
                              <ShieldCheck className="w-3.5 h-3.5" /> Twin Registered
                            </div>
                          ) : (
                            <button
                              onClick={() => handleClaim(unit._id)}
                              disabled={claimingId === unit._id}
                              className="group text-[10px] flex items-center gap-1 text-blue-400 hover:text-white font-bold bg-blue-500/10 hover:bg-blue-500 border border-blue-500/30 hover:border-blue-500 px-3 py-1.5 rounded-lg transition-all shadow-md cursor-pointer"
                            >
                              {claimingId === unit._id ? (
                                <div className="w-3.5 h-3.5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                              ) : (
                                <>
                                  Register Node <Sparkles className="w-3 h-3 group-hover:animate-bounce" />
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center text-xs text-slate-500">Error loading structural layers.</div>
        )}
      </div>
    </div>
  );
}
