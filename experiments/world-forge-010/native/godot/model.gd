extends RefCounted
var config: Dictionary
var game: Dictionary
var identity: String
func _init(data: Dictionary):
	config = data
	game = data.game
	identity = data.identity
func fresh() -> Dictionary:
	var resources := {}
	for r in game.resources:
		resources[r.id] = int(r.initial)
	return {"schema":"world-forge.journey/v1","world":identity,"actions":[],"completed":[],"resources":resources}
func done(s: Dictionary) -> bool:
	for id in game.goal:
		if not id in s.completed: return false
	return true
func available(s: Dictionary) -> Array:
	if done(s): return []
	var out := []
	for n in game.nodes:
		if n.id in s.completed: continue
		var allowed := true
		for dep in n.after:
			if not dep in s.completed: allowed = false
		for r in game.resources:
			var old = int(s.resources[r.id])
			if old < int(n.cost.get(r.id,0)) or old - int(n.cost.get(r.id,0)) + int(n.gain.get(r.id,0)) > 999: allowed = false
		if allowed: out.append(n)
	return out
func advance(s: Dictionary, id: String) -> Dictionary:
	for n in available(s):
		if n.id != id: continue
		var t = s.duplicate(true)
		t.actions.append(id)
		t.completed.append(id)
		for r in game.resources:
			t.resources[r.id] = int(t.resources[r.id]) - int(n.cost.get(r.id,0)) + int(n.gain.get(r.id,0))
		return t
	return {}
func restore(raw) -> Dictionary:
	if not raw is Dictionary or raw.keys().size() != 5 or raw.get("schema") != "world-forge.journey/v1" or raw.get("world") != identity: return {}
	if not raw.get("actions") is Array or raw.actions.size() > game.nodes.size(): return {}
	var s = fresh()
	for id in raw.actions:
		if not id is String: return {}
		s = advance(s,id)
		if s.is_empty(): return {}
	# JSON may decode integers as floats; exact numeric values still checked.
	if not raw.get("completed") is Array or raw.completed != s.completed: return {}
	if not raw.get("resources") is Dictionary or raw.resources.size() != s.resources.size(): return {}
	for k in s.resources:
		var v = raw.resources.get(k)
		if not (v is int or v is float) or v != s.resources[k]: return {}
	return s
