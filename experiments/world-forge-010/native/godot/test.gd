extends SceneTree
const Model = preload("res://model.gd")
func _initialize():
	var config = JSON.parse_string(FileAccess.get_file_as_string("res://project-data.json"))
	var expected = JSON.parse_string(FileAccess.get_file_as_string("res://expected.json"))
	var model = Model.new(config)
	var s = model.fresh()
	if not model.advance(s,"__not_a_node__").is_empty():
		printerr("Unknown action accepted"); quit(1); return
	var opening = model.available(s)
	for n in model.game.nodes:
		if not n in opening and not model.advance(s,n.id).is_empty():
			printerr("Locked action accepted"); quit(1); return
	for id in expected.actions:
		s = model.advance(s,id)
		if s.is_empty(): printerr("Unexpected action refusal"); quit(1); return
	if not model.done(s) or model.restore(expected).is_empty():
		printerr("Native replay divergence"); quit(1); return
	var bad = expected.duplicate(true)
	bad.resources["__forged__"] = 999
	if not model.restore(bad).is_empty(): printerr("Forged journey accepted"); quit(1); return
	print("PASS native Godot: independent reducer, exact cross-engine journey, locked action and forgery refused")
	quit(0)
