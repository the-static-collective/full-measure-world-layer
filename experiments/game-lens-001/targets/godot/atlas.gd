extends Node2D
const Model = preload("res://world_model.gd")
const CampaignPanel = preload("res://campaign_panel.gd")
var model = Model.new()
var positions: Dictionary = {}
var chosen: String = ""
var info: Label
var roads: ItemList
var title: Label
var status: Label
var search: LineEdit
var results: ItemList
var map_scale: float = 1.0

func _ready() -> void:
	var raw = FileAccess.get_file_as_string("res://world.json")
	var payload = JSON.parse_string(raw)
	if not payload is Dictionary or not model.load_world(payload):
		push_error("Source packet refused")
		return
	var depth = {model.start: 0}
	var q = [model.start]
	var i = 0
	while i < q.size():
		var id = q[i]
		i += 1
		for n in model.adj[id]:
			if not depth.has(n):
				depth[n] = depth[id] + 1
				q.append(n)
	var layers: Dictionary = {}
	for id in model.nodes:
		var ring = depth.get(id, 6)
		if not layers.has(ring):
			layers[ring] = []
		layers[ring].append(id)
	var center = Vector2(320, 334)
	var max_ring = 1
	for ring in layers:
		max_ring = maxi(max_ring, ring)
	for ring in layers:
		var layer = layers[ring]
		layer.sort()
		for k in layer.size():
			var a = TAU * k / layer.size() - PI / 2.0 + ring * 0.21
			positions[layer[k]] = center + Vector2(cos(a), sin(a)) * float(ring) * (290.0 / max_ring)
	var ui = CanvasLayer.new()
	add_child(ui)
	var panel = PanelContainer.new()
	panel.position = Vector2(650, 16)
	panel.size = Vector2(336, 690)
	ui.add_child(panel)
	var tabs = TabContainer.new()
	panel.add_child(tabs)
	var v = VBoxContainer.new()
	v.name = "Atlas"
	tabs.add_child(v)
	title = Label.new()
	title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	title.add_theme_font_size_override("font_size", 24)
	v.add_child(title)
	status = Label.new()
	status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	v.add_child(status)
	var lbl = Label.new()
	lbl.text = "Witnessed roads (double-click to walk)"
	v.add_child(lbl)
	roads = ItemList.new()
	roads.custom_minimum_size = Vector2(300, 165)
	v.add_child(roads)
	roads.item_activated.connect(func(i): _travel(str(roads.get_item_metadata(i))))
	search = LineEdit.new()
	search.placeholder_text = "Find a source by name"
	v.add_child(search)
	search.text_changed.connect(_find)
	results = ItemList.new()
	results.custom_minimum_size = Vector2(300, 120)
	v.add_child(results)
	results.item_selected.connect(func(i): _inspect(str(results.get_item_metadata(i))))
	var go = Button.new()
	go.text = "Walk route to selected source"
	v.add_child(go)
	go.pressed.connect(_route)
	info = Label.new()
	info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	info.size_flags_vertical = Control.SIZE_EXPAND_FILL
	v.add_child(info)
	var campaign = CampaignPanel.new()
	campaign.name = "Campaign"
	tabs.add_child(campaign)
	var recipe = JSON.parse_string(FileAccess.get_file_as_string("res://campaign.json"))
	campaign.setup(model, recipe)
	chosen = model.current
	_find("")
	_refresh()
	if "--smoke" in OS.get_cmdline_user_args():
		assert(model.nodes.size() > 0)
		assert(roads.item_count == model.adj[model.current].size())
		assert(campaign.stages.item_count == recipe.stages.size())
		if roads.item_count > 0:
			_travel(str(roads.get_item_metadata(0)))
			assert(model.current != model.start)
		print("ATLAS_UI_SMOKE_PASS ", model.nodes.size(), " source objects")
		get_tree().quit()

func _find(query: String) -> void:
	results.clear()
	for id in model.nodes:
		var n = model.nodes[id]
		if query.is_empty() or str(n.label).to_lower().contains(query.to_lower()):
			results.add_item(str(n.label))
			results.set_item_metadata(results.item_count - 1, id)

func _travel(id: String) -> void:
	if model.walk(id):
		chosen = id
		_refresh()

func _route() -> void:
	var route = model.path_to(chosen)
	if route.is_empty():
		status.text = "No witnessed route. Source remains inspectable."
		return
	for i in range(1, route.size()):
		if not model.walk(route[i]):
			break
	_refresh()

func _inspect(id: String) -> void:
	chosen = id
	var n = model.survey(id)
	var text = str(n.label) + "\nObserved status: " + str(n.status)
	for s in n.source_ids:
		if model.sources.has(s):
			text += "\n" + str(model.sources[s].locator.coordinate)
	info.text = text
	queue_redraw()

func _refresh() -> void:
	title.text = str(model.nodes[model.current].label)
	status.text = str(model.visited.size()) + " / " + str(model.nodes.size()) + " visited • no real task completed"
	roads.clear()
	for id in model.adj[model.current]:
		roads.add_item(str(model.nodes[id].label))
		roads.set_item_metadata(roads.item_count - 1, id)
	_inspect(chosen)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT and event.position.x < 640:
		var nearest = ""
		var distance = 18.0
		for id in positions:
			var gap = event.position.distance_to(positions[id])
			if gap < distance:
				nearest = id
				distance = gap
		if not nearest.is_empty():
			_inspect(nearest)

func _draw() -> void:
	draw_rect(Rect2(0, 0, 640, 720), Color("#111e2c"))
	var font = ThemeDB.fallback_font
	draw_string(font, Vector2(22, 35), "STATIC ATLAS", HORIZONTAL_ALIGNMENT_LEFT, -1, 26, Color("#f8db9d"))
	draw_string(font, Vector2(22, 61), "One captured source graph • click a star to inspect", HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color("#adbac9"))
	for l in model.links:
		draw_line(positions.get(l.from, Vector2.ZERO), positions.get(l.to, Vector2.ZERO), Color("#344c5b"), 1.0, true)
	for id in positions:
		var pos = positions[id]
		var col = Color("#89b7bd")
		if model.visited.has(id):
			col = Color("#f8c475")
		var radius = 5.0
		if id == model.current or id == chosen:
			radius = 10.0
			draw_arc(pos, 15.0, 0, TAU, 32, Color("#eee0b8"), 2.0, true)
		draw_circle(pos, radius, col)
		if id == model.current or id == chosen:
			draw_string(font, pos + Vector2(10, -14), str(model.nodes[id].label).left(34), HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color("#f5e8d2"))
