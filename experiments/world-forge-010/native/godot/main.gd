extends Control
const Model = preload("res://model.gd")
var model
var state: Dictionary
var panel: VBoxContainer
var status: Label
var action_box: VBoxContainer
var summary: Label
var io: TextEdit
func _ready():
	var raw = JSON.parse_string(FileAccess.get_file_as_string("res://project-data.json"))
	model = Model.new(raw)
	state = model.fresh()
	var bg = ColorRect.new()
	bg.color = Color("#10282e")
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var scroll = ScrollContainer.new()
	scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(scroll)
	panel = VBoxContainer.new()
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	panel.add_theme_constant_override("separation",12)
	scroll.add_child(panel)
	add_label("WORLD FORGE · GODOT", 14)
	add_label(model.game.title, 28)
	add_label(model.game.premise, 15)
	summary = add_label("",17)
	action_box = VBoxContainer.new()
	panel.add_child(action_box)
	status = add_label("Local fictional state only.",14)
	var export_button = Button.new()
	export_button.text = "Export journey to editable JSON"
	export_button.pressed.connect(func(): io.text = JSON.stringify(state,"  ",true))
	panel.add_child(export_button)
	var import_button = Button.new()
	import_button.text = "Import matching journey from JSON"
	import_button.pressed.connect(import_journey)
	panel.add_child(import_button)
	io = TextEdit.new()
	io.custom_minimum_size = Vector2(0,150)
	panel.add_child(io)
	refresh()
func add_label(s: String, size: int) -> Label:
	var l = Label.new()
	l.text = s
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.add_theme_font_size_override("font_size",size)
	panel.add_child(l)
	return l
func choose(id: String):
	if model.done(state): return
	var next = model.advance(state,id)
	if next.is_empty(): status.text = "Action refused"; return
	state = next
	status.text = "Recorded: " + id
	refresh()
func import_journey():
	var r = model.restore(JSON.parse_string(io.text))
	if r.is_empty(): status.text = "Import refused"; return
	state = r
	status.text = "Matching journey replayed"
	refresh()
func refresh():
	var resources: Array[String] = []
	for r in model.game.resources: resources.append(r.label + " " + str(state.resources[r.id]))
	summary.text = str(state.actions.size()) + " actions · " + ("GOAL COMPLETE" if model.done(state) else "IN PLAY") + "\n" + " · ".join(resources)
	for child in action_box.get_children(): child.queue_free()
	if model.done(state): return
	for n in model.available(state):
		var b = Button.new()
		b.text = n.label
		b.custom_minimum_size = Vector2(0,48)
		b.pressed.connect(choose.bind(n.id))
		action_box.add_child(b)
