"""Restore publicly sourced exact shallow Git objects from separate portable donor pack.
No remote config, credentials, hooks, or source code is fetched. New directory only."""
from assemble import PINS
from pathlib import Path as P
import subprocess,shutil,sys
pack=P(sys.argv[1]).resolve();root=P(sys.argv[2]).resolve();root.mkdir()
for name,commit in PINS.items():
 source=pack/name;p=root/name;p.mkdir()
 def git(*args):return subprocess.check_output(['git','-C',str(p),'-c','core.hooksPath=/dev/null',*args],timeout=90)
 git('init','-q')
 shutil.copytree(source/'objects',p/'.git/objects',dirs_exist_ok=True)
 if (source/'shallow').exists():shutil.copyfile(source/'shallow',p/'.git/shallow')
 git('checkout','--detach','-q',commit)
 assert git('rev-parse','HEAD').decode().strip()==commit
 assert git('status','--porcelain')==b''
 print(name,commit)
