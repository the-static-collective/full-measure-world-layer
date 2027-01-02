extends RefCounted

var nodes: Dictionary = {}
var adj: Dictionary = {}
var sources: Dictionary = {}
var links: Array = []
var packet_id: String = ""
var start: String = ""
var current: String = ""
var visited: Dictionary = {}
var trail: Array[String] = []

func load_world(payload: Dictionary) -> bool:
	nodes.clear()
	adj.clear()
	sources.clear()
	links.clear()
	trail.clear()
	visited.clear()
	if payload.get("schema") != "free-graph.packet/v0" or not payload.get("nodes") is Array:
		return false
	if payload.nodes.is_empty() or payload.nodes.size() > 510:
		return false
	packet_id = str(payload.get("packet_id", ""))
	for s in payload.get("sources", []):
		sources[s.id] = s
	for n in payload.nodes:
		if nodes.has(n.id):
			return false
		nodes[n.id] = n
		adj[n.id] = []
	for l in payload.get("links", []):
		if not nodes.has(l.from) or not nodes.has(l.to) or l.verb != "connects" or l.authority != "none":
			return false
		adj[l.from].append(l.to)
		adj[l.to].append(l.from)
		links.append(l)
	for id in adj:
		adj[id].sort()
	start = payload.nodes[0].id
	current = start
	visited[current] = true
	return true

func walk(id: String) -> bool:
	if not adj.get(current, []).has(id):
		return false
	current = id
	visited[id] = true
	trail.append(id)
	return true

func survey(id: String) -> Dictionary:
	return nodes.get(id, {})

func path_to(id: String) -> Array:
	if not nodes.has(id):
		return []
	var prior = {current: ""}
	var todo = [current]
	var i = 0
	while i < todo.size():
		var at = todo[i]
		i += 1
		if at == id:
			break
		for next in adj[at]:
			if not prior.has(next):
				prior[next] = at
				todo.append(next)
	if not prior.has(id):
		return []
	var route = [id]
	while route.front() != current:
		route.push_front(prior[route.front()])
	return route

func restore(walks: Array) -> bool:
	current = start
	trail.clear()
	visited = {start: true}
	if walks.size() > 2000:
		return false
	for id in walks:
		if not id is String or not walk(id):
			current = start
			trail.clear()
			visited = {start: true}
			return false
	return true
