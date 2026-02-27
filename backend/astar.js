function heuristic(nodeA, nodeB) {
    // Euclidean distance formula
    return Math.sqrt(
        Math.pow(nodeA.x - nodeB.x, 2) +
        Math.pow(nodeA.y - nodeB.y, 2)
    );
}

function aStar(graph, start, goal) {
    // Check if start and goal exist
    if (!graph[start] || !graph[goal]) {
        console.error('Start or goal node not found in graph');
        return [];
    }

    let openSet = new Set([start]);
    let closedSet = new Set();
    let cameFrom = {};

    let gScore = {};
    let fScore = {};

    // Initialize all scores to Infinity
    Object.keys(graph).forEach(node => {
        gScore[node] = Infinity;
        fScore[node] = Infinity;
    });

    gScore[start] = 0;
    fScore[start] = heuristic(graph[start], graph[goal]);

    while (openSet.size > 0) {
        // Get node with lowest fScore
        let current = [...openSet].reduce((a, b) =>
            fScore[a] < fScore[b] ? a : b
        );

        // Goal reached
        if (current === goal) {
            return reconstructPath(cameFrom, current);
        }

        openSet.delete(current);
        closedSet.add(current);

        // Check all neighbors
        graph[current].neighbors.forEach(neighbor => {
            if (closedSet.has(neighbor.id)) return;

            let tentativeG = gScore[current] + neighbor.distance;

            if (!openSet.has(neighbor.id)) {
                openSet.add(neighbor.id);
            } else if (tentativeG >= gScore[neighbor.id]) {
                return;
            }

            // This path is the best so far
            cameFrom[neighbor.id] = current;
            gScore[neighbor.id] = tentativeG;
            fScore[neighbor.id] = gScore[neighbor.id] + 
                heuristic(graph[neighbor.id], graph[goal]);
        });
    }

    // No path found
    return [];
}

function reconstructPath(cameFrom, current) {
    let totalPath = [current];
    while (cameFrom[current]) {
        current = cameFrom[current];
        totalPath.unshift(current);
    }
    return totalPath;
}

module.exports = { aStar, heuristic };