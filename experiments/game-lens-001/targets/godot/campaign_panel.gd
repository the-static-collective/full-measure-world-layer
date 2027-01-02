extends VBoxContainer
const Campaign = preload("res://campaign_model.gd")
var game = Campaign.new()
var stages: ItemList
var targets_list: ItemList
var head: Label
var source: Label
var action: Button
var feedback: Label
var active: String
func setup(world, recipe: Dictionary) -> void:
	if not game.reset(world, recipe):
		return
	head = Label.new()
	head.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	head.text = recipe.name
	head.add_theme_font_size_override("font_size", 21)
	add_child(head)
	stages = ItemList.new()
	stages.custom_minimum_size = Vector2(300, 140)
	add_child(stages)
	stages.item_selected.connect(func(i): _choose_stage(str(stages.get_item_metadata(i))))
	var lbl = Label.new()
	lbl.text = "Select an eligible source"
	add_child(lbl)
	targets_list = ItemList.new()
	targets_list.custom_minimum_size = Vector2(300, 205)
	add_child(targets_list)
	targets_list.item_selected.connect(_inspect)
	action = Button.new()
	action.text = "Record exploration"
	action.pressed.connect(_act)
	add_child(action)
	feedback = Label.new()
	feedback.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	add_child(feedback)
	source = Label.new()
	source.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	source.size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_child(source)
	active = recipe.stages[0].key
	_refresh()
func _refresh() -> void:
	stages.clear()
	var i = 0
	for s in game.recipe.stages:
		stages.add_item(str(s.name) + " • " + str(game.marks[s.key].size()) + "/" + str(s.goal) + " • " + game.status(s))
		stages.set_item_metadata(i, s.key)
		if s.key == active:
			stages.select(i)
		i += 1
	_choose_stage(active)
func _choose_stage(key: String) -> void:
	active = key
	var s = game.get_stage(active)
	targets_list.clear()
	action.disabled = not game.ready(s)
	feedback.text = game.status(s) + " • " + str(s.mode) + " • " + str(game.trail.size()) + " local observations"
	source.text = "Only local exploration is recorded. No real task completed."
	if game.ready(s):
		for id in game.targets(s):
			targets_list.add_item(str(game.world.nodes[id].label))
			targets_list.set_item_metadata(targets_list.item_count - 1, id)
func _inspect(i: int) -> void:
	var id = str(targets_list.get_item_metadata(i))
	var n = game.world.nodes[id]
	source.text = str(n.label) + "\n" + str(n.status)
	for s in n.source_ids:
		if game.world.sources.has(s):
			source.text += "\n" + str(game.world.sources[s].locator.coordinate)
func _act() -> void:
	var inds = targets_list.get_selected_items()
	if inds.is_empty():
		return
	var id = str(targets_list.get_item_metadata(inds[0]))
	if game.step(active, id):
		_refresh()
	else:
		feedback.text = "Refused: no eligible witnessed target"
