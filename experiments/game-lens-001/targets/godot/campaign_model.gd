extends RefCounted
var world
var recipe: Dictionary = {}
var at: String
var marks: Dictionary = {}
var trail: Array = []
func reset(w, r: Dictionary) -> bool:
	world = w
	recipe = r
	at = world.start
	marks.clear()
	trail.clear()
	if r.get("schema") != "game-lens.campaign/v1" or not r.get("stages") is Array or r.stages.is_empty():
		return false
	for s in r.stages:
		marks[s.key] = []
	return true
func get_stage(key: String) -> Dictionary:
	for s in recipe.stages:
		if s.key == key:
			return s
	return {}
func complete(s: Dictionary) -> bool:
	return marks[s.key].size() >= int(s.goal)
func ready(s: Dictionary) -> bool:
	if complete(s):
		return false
	for key in s.after:
		if not complete(get_stage(key)):
			return false
	return true
func eligible(s: Dictionary, id: String) -> bool:
	if not world.nodes.has(id) or marks[s.key].has(id):
		return false
	var n = world.nodes[id]
	var ext = n.get("extensions", {})
	var kind = ext.get("game_type", n.kind)
	if s.kind != "any" and kind != s.kind:
		return false
	if s.status != "any" and n.status != s.status:
		return false
	if s.mode == "tend":
		return (kind == "issue" and n.status == "unresolved" and ext.get("issue_state") == "open") or (kind == "pull-request" and n.status == "proposed" and ext.get("pr_state") == "open")
	if s.mode == "chart":
		if id == at:
			return false
		# Only witness connectivity through the shared graph. Restore atlas viewpoint.
		var prior = world.current
		world.current = at
		var path = world.path_to(id)
		world.current = prior
		return path.size() > 1
	return s.mode == "collect"
func targets(s: Dictionary) -> Array:
	var found = []
	for id in world.nodes:
		if eligible(s, id):
			found.append(id)
	return found
func step(key: String, id: String) -> bool:
	var s = get_stage(key)
	if s.is_empty() or not ready(s) or not eligible(s, id) or trail.size() >= 96:
		return false
	marks[key].append(id)
	if s.mode == "chart":
		at = id
	trail.append({"stage": key, "id": id})
	return true
func status(s: Dictionary) -> String:
	if complete(s):
		return "COMPLETE"
	if not ready(s):
		return "LOCKED"
	if marks[s.key].size() + targets(s).size() < int(s.goal):
		return "INSUFFICIENT"
	return "READY"
