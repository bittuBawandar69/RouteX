# RouteX — Smart Route Optimizer

A full-stack shortest-path finder using **Dijkstra's Algorithm**, built with Java (backend) and HTML/CSS/JS (frontend).

---

## Project Structure

```
RouteX/
├── backend/
│   └── src/
│       ├── Main.java          ← HTTP Server (port 8080)
│       ├── RouteService.java  ← Request handler + JSON parser
│       ├── Dijkstra.java      ← Shortest path algorithm
│       ├── Graph.java         ← Graph + Node data structures
│       └── Result.java        ← (defined inside Dijkstra.java)
├── frontend/
│   ├── index.html             ← Main UI
│   ├── style.css              ← Styling
│   └── app.js                 ← Frontend logic + presets
├── run.bat                    ← Windows one-click launcher
└── README.md
```

---

## Requirements

| Tool        | Version    | Download |
|-------------|------------|----------|
| Java JDK    | 11 or higher | https://adoptium.net |
| Web Browser | Any modern | Chrome recommended |

> No Node.js, Maven, or any other tool needed!

---

## How to Run (Windows)

### Option 1 — Double-click (easiest)
1. Double-click `run.bat`
2. A terminal will open showing `RouteX Server running on :8080`
3. `index.html` will open in your browser automatically

### Option 2 — Manual (VS Code Terminal)
```bash
# Step 1: Compile all Java files
cd backend/src
javac *.java

# Step 2: Start the server
java Main

# Step 3: Open frontend
# Open frontend/index.html in your browser (just double-click it)
```

---

## How to Use

1. The app loads with a **Delhi Metro** example pre-filled
2. Click **▶ Optimize Route** to find the shortest path
3. Results show: total distance, number of stops, estimated time, and the full path
4. Use **City Presets** tab to load Mumbai Roads or Bangalore IT Corridor
5. All computed routes are saved in the **History** tab

### Edge Format
Each line in the Edges box:
```
CityA,CityB,distance
```
Example:
```
Connaught Place,Karol Bagh,5
Karol Bagh,Dwarka,12
```

---

## Modules — 50% Demo (3 of 5)

| Module | Status | Description |
|--------|--------|-------------|
| ✅ Module 1 | **Complete** | Graph Input — nodes, edges, source, destination |
| ✅ Module 2 | **Complete** | Dijkstra Engine — shortest path computation (Java backend) |
| ✅ Module 3 | **Complete** | Route Visualizer — animated path display, stats, history |
| 🔲 Module 4 | *Planned* | Live Maps API — render routes on Google Maps / Leaflet.js |
| 🔲 Module 5 | *Traffic Weights* | Real-time traffic data to dynamically adjust edge weights |

---

## What's Coming (Next 50%)

- **Google Maps / OpenStreetMap integration** — see your route drawn on an actual map
- **Traffic weight system** — connect to a traffic API to adjust distances dynamically (rush hour = higher weight)
- **User authentication** — save personal route collections
- **Export routes** — download path as PDF or share link
- **Multi-stop routing** — find optimal path through 3+ waypoints (Travelling Salesman variant)

---

## Known Algorithm Details

- **Algorithm**: Dijkstra's (greedy, works on non-negative weights)
- **Time Complexity**: O((V + E) log V) — V = nodes, E = edges
- **Space Complexity**: O(V) for distance map and priority queue
- **Graph type**: Undirected, weighted

---

## Bug Fixes Applied

1. `RouteService.java` — replaced fragile `split("\"")` with a proper JSON field extractor
2. `Main.java` — added **CORS headers** so browser can call localhost:8080
3. `Dijkstra.java` — added stale-entry skip, null-safety, unreachable node detection
4. `Graph.java` — added `.trim()` on node names to avoid whitespace bugs
5. `app.js` — proper error handling, loading state, null-safe result rendering
# RouteX
