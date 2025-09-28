import L from "leaflet";
import { showMessage } from "./helpers.js";

let mapInstances = {};

export const destroyMap = (mapId) => {
  if (mapInstances[mapId]) {
    try {
      mapInstances[mapId].off();
      mapInstances[mapId].remove();
      console.log(`Map ${mapId} destroyed successfully`);
    } catch (error) {
      console.warn("Error removing map instance:", error);
    }
    mapInstances[mapId] = null;
  }

  const mapContainer = document.getElementById(mapId);
  if (mapContainer) {
    mapContainer.innerHTML = "";
  }
};

export const initMap = async (mapId, lat = -6.2, lon = 106.8, zoom = 13) => {
  const mapContainer = document.getElementById(mapId);
  if (!mapContainer) {
    throw new Error(`Map container with id '${mapId}' not found`);
  }

  // If map already exists, return it
  if (mapInstances[mapId]) {
    return mapInstances[mapId];
  }

  // Clear container
  mapContainer.innerHTML = "";

  // Set basic styling
  mapContainer.style.height = "400px";
  mapContainer.style.width = "100%";

  const map = L.map(mapId).setView([lat, lon], zoom);

  // Add tile layer
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  mapInstances[mapId] = map;
  return map;
};

export const clearMapMarkers = (map) => {
  if (map) {
    try {
      map.eachLayer((layer) => {
        if (layer instanceof L.Marker) {
          map.removeLayer(layer);
        }
      });
    } catch (error) {
      console.warn("Error clearing map markers:", error);
    }
  }
};

export const addMarker = (map, lat, lon, popupText = "") => {
  try {
    const marker = L.marker([lat, lon]).addTo(map);
    if (popupText) {
      marker.bindPopup(popupText);
    }
    return marker;
  } catch (error) {
    console.error("Error adding marker:", error);
    return null;
  }
};
