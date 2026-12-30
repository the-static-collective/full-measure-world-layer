"""Explicit online recovery, never executed as part of ordinary instrument use."""
from assemble import PINS,REPOS
from pathlib import Path
import subprocess,sys
root=Path(sys.argv[1]);root.mkdir()
for name,commit in PINS.items():
 p=root/name;p.mkdir()
 def git(*args):return subprocess.check_call(['git','-C',str(p),*args],timeout=180)
 git('init','-q');git('remote','add','origin','https://github.com/the-static-collective/'+REPOS[name]+'.git')
 git('fetch','--depth','1','origin',commit);git('checkout','-q','--detach','FETCH_HEAD')
