import { FlowEdge, FlowNode, GenerationGraph } from "./types";

export class GraphOptimizer {
  optimize(graph: GenerationGraph): GenerationGraph {
    const edges = this.dedupeEdges(graph.edges);
    const reachable = this.reachableNodes(graph.nodes, edges);

    const filteredNodes = graph.nodes.filter((node) => reachable.has(node.id));
    const filteredEdges = edges.filter(
      (edge) => reachable.has(edge.source) && reachable.has(edge.target),
    );

    const compactedNodes = filteredNodes.map((node, index) => ({
      ...node,
      position: {
        x: index * 320,
        y: node.position.y,
      },
    }));

    return {
      nodes: compactedNodes,
      edges: filteredEdges,
    };
  }

  private dedupeEdges(edges: FlowEdge[]) {
    const seen = new Set<string>();
    const deduped: FlowEdge[] = [];

    for (const edge of edges) {
      const key = `${edge.source}:${edge.sourceHandle ?? ""}->${edge.target}:${edge.targetHandle ?? ""}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      deduped.push(edge);
    }

    return deduped;
  }

  private reachableNodes(nodes: FlowNode[], edges: FlowEdge[]) {
    if (nodes.length === 0) {
      return new Set<string>();
    }

    const entry =
      nodes.find((node) => node.data.type === "LAUNCH_BROWSER") ?? nodes[0];
    const adjacency = new Map<string, string[]>();

    for (const edge of edges) {
      const children = adjacency.get(edge.source) ?? [];
      children.push(edge.target);
      adjacency.set(edge.source, children);
    }

    const visited = new Set<string>([entry.id]);
    const queue = [entry.id];
    let i = 0;

    while (i < queue.length) {
      const current = queue[i++];
      for (const child of adjacency.get(current) ?? []) {
        if (!visited.has(child)) {
          visited.add(child);
          queue.push(child);
        }
      }
    }

    return visited;
  }
}
