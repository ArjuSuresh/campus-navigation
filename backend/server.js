const express = require('express');
const cors = require('cors');
const { aStar } = require('./astar');
const db = require('./database');

const app = express();


// Middleware
app.use(cors());
app.use(express.json());

// Test endpoint
app.get('/', (req, res) => {
    res.json({ message: 'Campus Navigation API is running!' });
});

// Get all locations
app.get('/api/locations', async (req, res) => {
    try {
        const [nodes] = await db.promise().query(
            "SELECT id, name FROM nodes ORDER BY name"
        );
        res.json(nodes);
    } catch (err) {
        console.error('Error fetching locations:', err);
        res.status(500).json({ error: err.message });
    }
});

// Calculate path using A*
app.post('/api/calculate-path', async (req, res) => {
    const { from, to } = req.body;

    if (!from || !to) {
        return res.status(400).json({ error: 'Please provide both from and to locations' });
    }

    try {
        // Fetch all nodes and edges
        const [nodes] = await db.promise().query("SELECT * FROM nodes");
        const [edges] = await db.promise().query("SELECT * FROM edges");

        // Build graph
        const graph = buildGraph(nodes, edges);

        // Run A* algorithm
        const path = aStar(graph, from, to);

        if (path.length === 0) {
            return res.status(404).json({ error: 'No path found between locations' });
        }

        // Get full details for each node in path
        const pathDetails = path.map(nodeId => graph[nodeId]);

        // Calculate total distance
        const totalDistance = calculateTotalDistance(path, graph);

        res.json({ 
            path: pathDetails,
            distance: totalDistance,
            steps: path.length
        });

    } catch (err) {
        console.error('Error calculating path:', err);
        res.status(500).json({ error: err.message });
    }
});

// Build graph from nodes and edges
function buildGraph(nodes, edges) {
    const graph = {};

    // Create nodes
    nodes.forEach(node => {
        graph[node.id] = {
            id: node.id,
            name: node.name,
            x: node.x,
            y: node.y,
            floor: node.floor,
            neighbors: []
        };
    });

    // Add edges (bidirectional)
    edges.forEach(edge => {
        graph[edge.from_node].neighbors.push({
            id: edge.to_node,
            distance: edge.distance
        });
        graph[edge.to_node].neighbors.push({
            id: edge.from_node,
            distance: edge.distance
        });
    });

    return graph;
}

// Calculate total distance of path
function calculateTotalDistance(path, graph) {
    let total = 0;
    for (let i = 0; i < path.length - 1; i++) {
        const neighbor = graph[path[i]].neighbors.find(
            n => n.id === path[i + 1]
        );
        if (neighbor) {
            total += neighbor.distance;
        }
    }
    return total.toFixed(2);
}
//start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📍 API endpoints:`);
    console.log(`   GET  http://localhost:${PORT}/api/locations`);
    console.log(`   POST http://localhost:${PORT}/api/calculate-path`);
});