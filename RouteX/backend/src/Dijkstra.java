import java.util.*;

class Result {
    int distance;
    List<String> path;

    Result(int d, List<String> p) {
        distance = d;
        path = p;
    }
}

public class Dijkstra {

    public static Result shortest(Graph g, String src, String dest) {

        src = src.trim();
        dest = dest.trim();

        Map<String, Integer> dist = new HashMap<>();
        Map<String, String> parent = new HashMap<>();

        PriorityQueue<Node> pq = new PriorityQueue<>(Comparator.comparingInt(n -> n.weight));

        for (String node : g.adj.keySet()) {
            dist.put(node, Integer.MAX_VALUE);
        }

        if (!dist.containsKey(src) || !dist.containsKey(dest)) {
            return new Result(-1, Collections.singletonList("Node not found in graph"));
        }

        dist.put(src, 0);
        pq.add(new Node(src, 0));

        while (!pq.isEmpty()) {
            Node curr = pq.poll();
            int currDist = dist.get(curr.name);

            // Skip stale entries
            if (curr.weight > currDist) continue;

            for (Node nei : g.adj.get(curr.name)) {
                int newDist = currDist + nei.weight;

                if (newDist < dist.get(nei.name)) {
                    dist.put(nei.name, newDist);
                    parent.put(nei.name, curr.name);
                    pq.add(new Node(nei.name, newDist));
                }
            }
        }

        if (dist.get(dest) == Integer.MAX_VALUE) {
            return new Result(-1, Collections.singletonList("No path found"));
        }

        List<String> path = new ArrayList<>();
        String cur = dest;

        while (cur != null) {
            path.add(cur);
            cur = parent.get(cur);
        }

        Collections.reverse(path);

        return new Result(dist.get(dest), path);
    }
}
