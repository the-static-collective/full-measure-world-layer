extends SceneTree
const Model = preload("res://world_model.gd")
const Campaign = preload("res://campaign_model.gd")
func _initialize() -> void:
	var world = JSON.parse_string(FileAccess.get_file_as_string("res://world.json"))
	var m = Model.new()
	assert(m.load_world(world))
	assert(m.nodes.size() == world.nodes.size())
	assert(m.links.size() == world.links.size())
	assert(not m.walk("fictional-node"))
	var root = m.current
	if not m.adj[root].is_empty():
		var neighbor = m.adj[root][0]
		assert(m.walk(neighbor))
		assert(m.visited.size() == 2)
		assert(m.path_to(root).size() == 2)
		assert(m.restore([neighbor]))
		assert(m.current == neighbor)
		assert(not m.restore(["fictional-node"]))
		assert(m.current == root)
	var r = JSON.parse_string(FileAccess.get_file_as_string("res://campaign.json"))
	var bundle = JSON.parse_string(FileAccess.get_file_as_string("res://campaign-witness.json"))
	var c = Campaign.new()
	assert(c.reset(m, r))
	assert(not c.step("unknown",m.start))
	for ev in bundle.witness.events:
		assert(c.step(ev.stage,ev.id))
	assert(c.at == bundle.expected.at)
	assert(c.marks == bundle.expected.marks)
	assert(c.trail == bundle.expected.trail)
	print("CAMPAIGN_CROSS_RUNTIME_PASS ", c.trail.size(), " JavaScript witness events, exact native replay")
	print("ATLAS_MODEL_PASS ", m.nodes.size(), " objects ", m.links.size(), " roads")
	quit()
