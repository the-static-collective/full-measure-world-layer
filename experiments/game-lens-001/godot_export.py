#!/usr/bin/env python3
"""Compile a validated Free Graph packet into a self-contained native Godot project.
The packet and source receipts are preserved byte-for-byte; no upstream code is run."""
import argparse, hashlib, json, shutil, subprocess, tempfile
from pathlib import Path
from gamebench import checked
ROOT=Path(__file__).resolve().parent
def export(packet_file,output,recipe=None):
    packet_file=Path(packet_file).resolve(strict=True)
    out=Path(output).resolve()
    if out.exists():raise ValueError("Use a new output directory")
    p=checked(packet_file)
    if not p['nodes'] or len(p['nodes'])>510 or len(p['links'])>510 or set(p['modes'])-{'seed','re-enter'} or any(l['verb']!='connects' or l['authority']!='none' for l in p['links']) or any(s['authority']=='owner-local' for s in p['sources']):
        raise ValueError("Only bounded projection packets admitted")
    cmd=['node',str(ROOT/'campaign_cli.cjs'),str(packet_file)]
    if recipe:cmd.append(str(Path(recipe).resolve(strict=True)))
    bundle=json.loads(subprocess.check_output(cmd,text=True,timeout=60))
    with tempfile.TemporaryDirectory(dir=out.parent,prefix='.atlas-') as tmp:
        work=Path(tmp)/'project'
        shutil.copytree(ROOT/'targets'/'godot',work)
        shutil.copyfile(packet_file,work/'world.json')
        (work/'campaign.json').write_text(json.dumps(bundle['recipe'],ensure_ascii=False,indent=2)+'\n')
        (work/'campaign-witness.json').write_text(json.dumps({'witness':bundle['witness'],'expected':bundle['expected']},ensure_ascii=False,indent=2)+'\n')
        receipt={'format':'gamelens.godot-export/v1','packet_id':p['packet_id'],'source_sha256':hashlib.sha256((work/'world.json').read_bytes()).hexdigest(),'engine':'Godot 4.x','campaign_id':bundle['recipe']['id'],'scope':'Native atlas and campaign projection; no source authority'}
        (work/'EXPORT-RECEIPT.json').write_text(json.dumps(receipt,indent=2)+'\n')
        work.rename(out)
    return receipt
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument('packet');a.add_argument('--recipe');a.add_argument('--output',required=True);a.add_argument('--test',action='store_true');args=a.parse_args()
    print(json.dumps(export(args.packet,args.output,args.recipe),indent=2))
    if args.test:
        exe=shutil.which('godot') or shutil.which('godot4')
        if not exe:raise SystemExit('Export written; Godot executable unavailable')
        for argv in [['--headless','--path',args.output,'--script','res://test.gd'],['--headless','--path',args.output,'--','--smoke']]:
            subprocess.run([exe,*argv],check=True,timeout=45)
