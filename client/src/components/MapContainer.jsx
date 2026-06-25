import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Polygon, useMap } from 'react-leaflet';
import L from 'leaflet';

// Component to dynamically manage map pan/zoom focus
function MapController({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom, { animate: true, duration: 1 });
    }
  }, [center, zoom, map]);
  return null;
}

export default function GeospatialMap({ buildings, selectedBuilding, onSelectBuilding, mapCenter, mapZoom }) {
  // Leaflet configuration to avoid default marker icon errors
  useEffect(() => {
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });
  }, []);

  return (
    <div className="w-full h-full relative">
      <MapContainer 
        center={mapCenter} 
        zoom={mapZoom} 
        scrollWheelZoom={true} 
        className="w-full h-full"
        zoomControl={false} // We will use a custom floating zoom controls or leave standard
      >
        {/* CARTO DB Dark Matter Maps for premium look */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        
        {/* Render building boundary polygons */}
        {buildings.filter(b =>
            b.location &&
            b.location.coordinates &&
            b.location.coordinates[0] &&
            b.location.coordinates[0].length > 0
          ).map((building) => {
          // Convert GeoJSON coords [[ [lng, lat], ... ]] to Leaflet coordinates [[lat, lng], ...]
          const leafletCoords = building.location.coordinates[0].map(coord => [coord[1], coord[0]]);

          
          const isOsm = building.isOsm;
          const isSelected = selectedBuilding && selectedBuilding._id === building._id;

          // Color coding: emerald = MERN registered node, indigo/blue = live OSM footprint
          const baseColor    = isOsm ? '#6366f1' : '#10b981';
          const selectedColor = isOsm ? '#818cf8' : '#3b82f6';
          const fillColor    = isOsm ? '#4f46e5' : '#059669';


          return (
            <Polygon
              key={building._id}
              positions={leafletCoords}
              pathOptions={{
                color: isSelected ? selectedColor : baseColor,
                fillColor: isSelected ? selectedColor : fillColor,
                fillOpacity: isSelected ? 0.45 : isOsm ? 0.15 : 0.25,
                weight: isSelected ? 3 : isOsm ? 1 : 1.5,
                dashArray: isOsm ? '2, 6' : isSelected ? '0' : '4, 4'
              }}
              eventHandlers={{
                mouseover: (e) => {
                  e.target.setStyle({
                    fillOpacity: 0.55,
                    weight: isSelected ? 4 : 2.5,
                    color: isOsm ? '#a5b4fc' : (isSelected ? '#60a5fa' : '#34d399')
                  });
                },
                mouseout: (e) => {
                  e.target.setStyle({
                    fillOpacity: isSelected ? 0.45 : isOsm ? 0.15 : 0.25,
                    weight: isSelected ? 3 : isOsm ? 1 : 1.5,
                    color: isSelected ? selectedColor : baseColor
                  });
                },
                click: () => {
                  onSelectBuilding(building);
                }
              }}
            />
          );
        })}

        <MapController center={mapCenter} zoom={mapZoom} />
      </MapContainer>

      {/* Map legend and coordinates indicator */}
      <div className="absolute bottom-6 left-6 z-10 glass px-4 py-3 rounded-xl text-xs font-mono border border-white/10 flex flex-col gap-2 pointer-events-none">
        <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">NVIDIA Earth-2 Grid Center</span>
        <span className="text-blue-300">LAT: {mapCenter[0].toFixed(5)}</span>
        <span className="text-blue-300">LNG: {mapCenter[1].toFixed(5)}</span>
        <div className="border-t border-white/5 pt-2 flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-emerald-400"></div>
            <span className="text-[9px] text-emerald-400">MERN Registry Node</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 border-t border-dashed border-indigo-400"></div>
            <span className="text-[9px] text-indigo-400">Live OSM Footprint</span>
          </div>
        </div>
      </div>
    </div>
  );
}
