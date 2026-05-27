// ============================================================
//  RouteX — Frontend Logic (v3.0 - GPS, Nav & Map Clicks)
// ============================================================

let mapInstance = null;
let mapLayerGroup = null;
let routeHistory = [];

// Store exact coordinates if the user clicks the map or uses GPS
let exactCoords = { source: null, destination: null };
let clickToggle = 'destination'; // Alternates between source and dest on map click

// ── UI TOGGLES ──
function toggleGlobalMode() {
    const isGlobal = document.getElementById("global-mode").checked;
    document.getElementById("local-graph-inputs").style.display = isGlobal ? "none" : "block";
    
    // Clear custom coordinates when toggling
    exactCoords = { source: null, destination: null };
    
    document.getElementById("source").value = isGlobal ? "London" : "Clock Tower";
    document.getElementById("destination").value = isGlobal ? "Paris" : "ISBT";
    
    if (isGlobal && mapInstance) {
        mapInstance.invalidateSize();
    }
}

function switchTab(name) {
    document.querySelectorAll(".tab-content").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
    document.getElementById("tab-" + name).classList.add("active");
}

// ══════════════════════════════════════════════
//  MODULE 5: LIVE GPS INTEGRATION
// ══════════════════════════════════════════════
function useCurrentLocation() {
    const btn = document.getElementById("btn-gps");
    btn.innerText = "⏳ Locating...";
    
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(async (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;
            
            exactCoords.source = { lat, lon };
            document.getElementById("source").value = "📍 Current GPS Location";
            btn.innerText = "📍 Use GPS";
            
            // Ensure global mode is on since we are using real coordinates
            if (!document.getElementById("global-mode").checked) {
                document.getElementById("global-mode").checked = true;
                toggleGlobalMode();
                document.getElementById("source").value = "📍 Current GPS Location";
            }
            
            // Center map on user
            initMap([lat, lon], 13);
            L.circleMarker([lat, lon], { radius: 8, color: '#0ea5e9', fillOpacity: 1 }).addTo(mapLayerGroup).bindPopup("You are here").openPopup();
            
        }, (error) => {
            alert("Could not get GPS location. Please allow location permissions.");
            btn.innerText = "📍 Use GPS";
        });
    } else {
        alert("Geolocation is not supported by your browser.");
        btn.innerText = "📍 Use GPS";
    }
}

// ══════════════════════════════════════════════
//  LOCAL DIJKSTRA (CASE INSENSITIVE)
// ══════════════════════════════════════════════
function buildGraph(edgesText) {
    const graph = {};
    const isTraffic = document.getElementById("traffic-enabled").checked;
    const lines = edgesText.split("\n");

    for (let line of lines) {
        line = line.trim();
        if (!line) continue;
        const parts = line.split(",");
        if (parts.length < 3) continue;
        
        const u = parts[0].trim().toLowerCase();
        const v = parts[1].trim().toLowerCase();
        let w = parseInt(parts[2].trim());
        if (isNaN(w)) continue;

        if (isTraffic) w = Math.round(w * (1.2 + (Math.random() * 1.8)));

        if (!graph[u]) graph[u] = [];
        if (!graph[v]) graph[v] = [];
        graph[u].push({ node: v, weight: w, originalName: parts[1].trim() });
        graph[v].push({ node: u, weight: w, originalName: parts[0].trim() });
    }
    return graph;
}

function dijkstra(graph, src, dest) {
    src = src.toLowerCase();
    dest = dest.toLowerCase();

    if (!graph[src]) return { distance: -1, path: ["Source not found in graph"] };
    if (!graph[dest]) return { distance: -1, path: ["Destination not found in graph"] };

    const dist = {};
    const parent = {};
    const parentName = {};
    const visited = new Set();

    for (const node of Object.keys(graph)) dist[node] = Infinity;
    dist[src] = 0;

    const pq = [{ node: src, dist: 0 }];

    while (pq.length > 0) {
        pq.sort((a, b) => a.dist - b.dist);
        const { node: curr } = pq.shift();

        if (visited.has(curr)) continue;
        visited.add(curr);

        for (const edge of (graph[curr] || [])) {
            const nei = edge.node;
            const newDist = dist[curr] + edge.weight;
            if (newDist < dist[nei]) {
                dist[nei] = newDist;
                parent[nei] = curr;
                parentName[nei] = edge.originalName;
                pq.push({ node: nei, dist: newDist });
            }
        }
    }

    if (dist[dest] === Infinity) return { distance: -1, path: ["No path exists"] };

    const path = [];
    let cur = dest;
    while (cur !== undefined) {
        const display = cur.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
        path.unshift(display);
        cur = parent[cur];
    }
    return { distance: dist[dest], path };
}

// ══════════════════════════════════════════════
//  GLOBAL EARTH ROUTING API (OSRM)
// ══════════════════════════════════════════════
async function geocode(placeName) {
    // If it's a GPS or map click coordinate, we already have it
    if (placeName === "📍 Current GPS Location" && exactCoords.source) return exactCoords.source;
    if (placeName === "📍 Map Click (Start)" && exactCoords.source) return exactCoords.source;
    if (placeName === "📍 Map Click (End)" && exactCoords.destination) return exactCoords.destination;

    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(placeName)}`);
    const data = await res.json();
    if (!data || data.length === 0) throw new Error(`Could not find location: ${placeName}`);
    return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon), name: data[0].display_name.split(',')[0] };
}

async function fetchGlobalRoute(sourceStr, destinationStr) {
    const srcCoords = await geocode(sourceStr);
    const dstCoords = await geocode(destinationStr);

    // Requesting steps=true to get Turn-by-Turn navigation
    const url = `https://router.project-osrm.org/route/v1/driving/${srcCoords.lon},${srcCoords.lat};${dstCoords.lon},${dstCoords.lat}?overview=full&geometries=geojson&steps=true`;
    const routeRes = await fetch(url);
    const routeData = await routeRes.json();

    if (routeData.code !== 'Ok') throw new Error("Could not find a driving route between these locations.");

    const route = routeData.routes[0];
    const distanceKm = (route.distance / 1000).toFixed(1);
    const durationMin = Math.round(route.duration / 60);
    const coordinates = route.geometry.coordinates; 
    
    // Extract Navigation Steps
    const steps = route.legs[0].steps.map(step => {
        let instruction = step.maneuver.type;
        if (step.maneuver.modifier) instruction += ` ${step.maneuver.modifier}`;
        if (step.name) instruction += ` onto ${step.name}`;
        return { instruction: instruction, distance: Math.round(step.distance) };
    });

    return {
        distance: distanceKm,
        time: durationMin,
        path: [srcCoords.name || sourceStr, dstCoords.name || destinationStr],
        geoJsonCoords: coordinates,
        steps: steps,
        srcLat: srcCoords.lat, srcLon: srcCoords.lon,
        dstLat: dstCoords.lat, dstLon: dstCoords.lon
    };
}

// ══════════════════════════════════════════════
//  MAIN EXECUTION
// ══════════════════════════════════════════════
async function findRoute() {
    const isGlobal = document.getElementById("global-mode").checked;
    const source = document.getElementById("source").value.trim();
    const destination = document.getElementById("destination").value.trim();

    if (!source || !destination) return showError("Please enter Source and Destination.");

    setLoading(true);
    hideAll();

    try {
        if (isGlobal) {
            const data = await fetchGlobalRoute(source, destination);
            showGlobalResult(data, source, destination);
        } else {
            const edges = document.getElementById("edges").value.trim();
            const graph = buildGraph(edges);
            const data = dijkstra(graph, source, destination);
            if (data.distance < 0) showError(data.path[0]);
            else showLocalResult(data, source, destination);
        }
    } catch (err) {
        showError(err.message);
    } finally {
        setLoading(false);
    }
}

// ── RESULT RENDERING ──
function showLocalResult(data, source, destination) {
    document.getElementById("result-panel").classList.remove("hidden");
    const isTraffic = document.getElementById("traffic-enabled").checked;
    
    document.getElementById("stat-distance").textContent = data.distance;
    document.getElementById("stat-unit-label").innerHTML = isTraffic ? "<span style='color:var(--warn)'>km (Traffic)</span>" : "km";
    document.getElementById("stat-stops").textContent = data.path.length;
    document.getElementById("stops-box").style.display = "block";
    document.getElementById("stat-time").textContent = Math.round(data.distance * (isTraffic ? 3.5 : 2.5));
    document.getElementById("algo-note-text").innerText = "Algorithm: Local Dijkstra's Shortest Path";
    document.getElementById("nav-container").style.display = "none"; // Hide turn-by-turn for local

    renderPathVisual(data.path);
    document.getElementById("map-container").style.display = "none";
}

function showGlobalResult(data, source, destination) {
    document.getElementById("result-panel").classList.remove("hidden");
    
    document.getElementById("stat-distance").textContent = data.distance;
    document.getElementById("stat-unit-label").innerHTML = "km";
    document.getElementById("stops-box").style.display = "none"; 
    document.getElementById("stat-time").textContent = data.time;
    document.getElementById("algo-note-text").innerText = "Algorithm: OSRM Global Routing API";

    renderPathVisual(data.path);
    renderGlobalMap(data.geoJsonCoords, [data.srcLat, data.srcLon], [data.dstLat, data.dstLon]);
    renderNavigation(data.steps);
}

function renderPathVisual(path) {
    const pathDiv = document.getElementById("pathVisual");
    pathDiv.innerHTML = "";
    path.forEach((node, i) => {
        const el = document.createElement("div");
        el.className = "path-node";
        el.innerText = node;
        pathDiv.appendChild(el);
        if (i < path.length - 1) {
            const arrow = document.createElement("span");
            arrow.className = "path-arrow";
            arrow.innerText = "→";
            pathDiv.appendChild(arrow);
        }
    });
}

function renderNavigation(steps) {
    const navDiv = document.getElementById("nav-container");
    const list = document.getElementById("directions-list");
    list.innerHTML = "";
    navDiv.style.display = "block";

    steps.forEach((step, i) => {
        // Skip tiny instructions
        if (step.distance < 5 && i !== 0 && i !== steps.length - 1) return; 
        
        const el = document.createElement("div");
        el.style.fontSize = "12px";
        el.style.paddingBottom = "4px";
        el.style.borderBottom = "1px solid rgba(255,255,255,0.1)";
        
        // Format string nicely (e.g., Turn right -> ↗ Turn right)
        let text = step.instruction.charAt(0).toUpperCase() + step.instruction.slice(1);
        text = text.replace('Turn right', '↗ Turn right').replace('Turn left', '↖ Turn left').replace('depart', '🟢 Depart').replace('arrive', '🏁 Arrive');
        
        el.innerHTML = `<b>${text}</b> <span style="color:var(--muted); float:right; font-family:var(--font-mono);">${step.distance}m</span>`;
        list.appendChild(el);
    });
}

// ══════════════════════════════════════════════
//  MODULE 3 & 4: MAP INITIALIZATION & CLICK LOGIC
// ══════════════════════════════════════════════
function initMap(centerLatLon = [20.5937, 78.9629], zoom = 4) { // Default to India center
    document.getElementById("map-container").style.display = "block";
    
    if (!mapInstance) {
        mapInstance = L.map('map-container').setView(centerLatLon, zoom);
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png').addTo(mapInstance);
        mapLayerGroup = L.layerGroup().addTo(mapInstance);

        // MAP CLICK EVENT
        mapInstance.on('click', function(e) {
            if (!document.getElementById("global-mode").checked) return; // Only allow clicks in global mode
            
            const lat = e.latlng.lat;
            const lon = e.latlng.lng;

            if (clickToggle === 'source') {
                exactCoords.source = { lat, lon };
                document.getElementById("source").value = "📍 Map Click (Start)";
                clickToggle = 'destination';
                L.circleMarker([lat, lon], { radius: 8, color: '#0ea5e9', fillOpacity: 1 }).addTo(mapLayerGroup).bindPopup("Start set!").openPopup();
            } else {
                exactCoords.destination = { lat, lon };
                document.getElementById("destination").value = "📍 Map Click (End)";
                clickToggle = 'source';
                L.circleMarker([lat, lon], { radius: 8, color: '#ef4444', fillOpacity: 1 }).addTo(mapLayerGroup).bindPopup("End set!").openPopup();
            }
        });
    } else {
        mapInstance.setView(centerLatLon, zoom);
    }
}

function renderGlobalMap(geoJsonCoords, srcLatLon, dstLatLon) {
    initMap(srcLatLon, 13);
    mapLayerGroup.clearLayers();

    const latlngs = geoJsonCoords.map(coord => [coord[1], coord[0]]);

    L.circleMarker(srcLatLon, { radius: 8, color: '#0ea5e9', fillOpacity: 1 }).addTo(mapLayerGroup).bindPopup("Start");
    L.circleMarker(dstLatLon, { radius: 8, color: '#ef4444', fillOpacity: 1 }).addTo(mapLayerGroup).bindPopup("Destination");
    
    const polyline = L.polyline(latlngs, { color: '#00e5a0', weight: 4 }).addTo(mapLayerGroup);
    mapInstance.fitBounds(polyline.getBounds(), { padding: [30, 30] });

    setTimeout(() => { mapInstance.invalidateSize(); }, 200);
}

function showError(msg) {
    document.getElementById("idle-state").classList.add("hidden");
    document.getElementById("result-panel").classList.add("hidden");
    document.getElementById("error-panel").classList.remove("hidden");
    document.getElementById("error-msg").textContent = msg;
}

function hideAll() {
    document.getElementById("idle-state").classList.add("hidden");
    document.getElementById("result-panel").classList.add("hidden");
    document.getElementById("error-panel").classList.add("hidden");
}

function setLoading(on) {
    document.getElementById("btn-text").classList.toggle("hidden", on);
    document.getElementById("btn-loader").classList.toggle("hidden", !on);
}

// ── PRESETS ──
const PRESETS = {
    dehradun_main: {
        nodes: "Clock Tower,ISBT,Paltan Bazaar",
        edges: "Clock Tower,Paltan Bazaar,2\nClock Tower,ISBT,3\nPaltan Bazaar,ISBT,2",
        source: "Clock Tower",
        destination: "ISBT"
    }
};

function loadPreset(name) {
    const p = PRESETS[name];
    if (p) {
        document.getElementById("nodes").value = p.nodes;
        document.getElementById("edges").value = p.edges;
        document.getElementById("source").value = p.source;
        document.getElementById("destination").value = p.destination;
    }
}

// Initialize empty map on load if global mode is on
window.onload = () => {
    if (document.getElementById("global-mode").checked) {
        initMap();
    }
};