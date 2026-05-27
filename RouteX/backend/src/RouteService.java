public class RouteService {

    public static String handle(String json) {
        try {
            // Robust JSON field extraction
            String edgesStr = extractField(json, "edges");
            String source   = extractField(json, "source");
            String dest     = extractField(json, "destination");

            if (edgesStr == null || source == null || dest == null) {
                return "{\"distance\": -1, \"path\": [\"Missing fields in request\"]}";
            }

            Graph g = new Graph();

            for (String line : edgesStr.split("\\\\n|\\n")) {
                line = line.trim();
                if (line.isEmpty()) continue;
                String[] p = line.split(",");
                if (p.length < 3) continue;
                try {
                    g.addEdge(p[0].trim(), p[1].trim(), Integer.parseInt(p[2].trim()));
                } catch (NumberFormatException ex) {
                    // skip malformed edge
                }
            }

            Result r = Dijkstra.shortest(g, source.trim(), dest.trim());

            // Build proper JSON array for path
            StringBuilder pathJson = new StringBuilder("[");
            for (int i = 0; i < r.path.size(); i++) {
                pathJson.append("\"").append(r.path.get(i)).append("\"");
                if (i < r.path.size() - 1) pathJson.append(", ");
            }
            pathJson.append("]");

            return "{\"distance\": " + r.distance + ", \"path\": " + pathJson + "}";

        } catch (Exception e) {
            return "{\"distance\": -1, \"path\": [\"Server Error: " + e.getMessage().replace("\"", "'") + "\"]}";
        }
    }

    // Simple field extractor: finds "key":"value" or "key": value
    private static String extractField(String json, String key) {
        String search = "\"" + key + "\"";
        int idx = json.indexOf(search);
        if (idx < 0) return null;
        idx += search.length();
        // skip whitespace and colon
        while (idx < json.length() && (json.charAt(idx) == ' ' || json.charAt(idx) == ':')) idx++;
        if (idx >= json.length()) return null;
        if (json.charAt(idx) == '"') {
            // string value
            idx++;
            StringBuilder sb = new StringBuilder();
            while (idx < json.length() && json.charAt(idx) != '"') {
                if (json.charAt(idx) == '\\' && idx + 1 < json.length()) {
                    sb.append(json.charAt(idx + 1));
                    idx += 2;
                } else {
                    sb.append(json.charAt(idx++));
                }
            }
            return sb.toString();
        }
        return null;
    }
}
