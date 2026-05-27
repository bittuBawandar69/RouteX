import java.util.*;

public class Graph {

    Map<String, List<Node>> adj = new HashMap<>();

    void addEdge(String u, String v, int w) {
        u = u.trim();
        v = v.trim();
        adj.putIfAbsent(u, new ArrayList<>());
        adj.putIfAbsent(v, new ArrayList<>());
        adj.get(u).add(new Node(v, w));
        adj.get(v).add(new Node(u, w));
    }
}

class Node {
    String name;
    int weight;

    Node(String n, int w) {
        name = n;
        weight = w;
    }
}
