import unittest,tempfile,json,sys,subprocess
from pathlib import Path
P=Path(__file__).resolve().parents[1];sys.path.insert(0,str(P/'src'))
from party import plan,trial,validate
class Test(unittest.TestCase):
 def setUp(self):
  self.p=json.loads((P/'examples/policy.json').read_text())
  self.w=json.loads((P/'examples/witness/TRIAL.json').read_text())
 def test_parity(self):
  script="const E=require('./src/hunt.js'),p=require('./examples/policy.json'),w=require('./examples/witness/TRIAL.json');console.log(JSON.stringify(w.history.map(x=>E.plan(p,x.board))))"
  r=json.loads(subprocess.check_output(['node','-e',script],cwd=P))
  self.assertEqual(r,[plan(self.p,x['board']) for x in self.w['history']])
 def test_human_refusal(self):
  q={'id':'human','state':'AVAILABLE','kind':'human','skill':'scout','effort':1,'unlocks':9}
  self.assertTrue(all(x['quest'] is None for x in plan(self.p,[q])))
 def test_duplicate(self):
  self.p['party'][1]['skill']='scout'
  a=plan(self.p,self.w['history'][0]['board'])
  self.assertEqual(sum(x['quest']=='mark-source' for x in a),1)
 def test_priority(self):
  q=[dict(id='more',state='AVAILABLE',kind='compute',skill='scout',effort=3,unlocks=9),dict(id='less',state='AVAILABLE',kind='compute',skill='scout',effort=1,unlocks=0)]
  self.assertEqual(plan(self.p,q)[0]['quest'],'more');self.p['party'][0]['rules']=['cheap','unlock'];self.assertEqual(plan(self.p,q)[0]['quest'],'less')
 def test_budget(self):
  self.p['max_effort']=2;self.assertTrue(all(x['quest']!='mark-boss' for b in self.w['history'] for x in plan(self.p,b['board'])))
 def test_unknown(self):
  self.p['party'][0]['rules']=['remote shell']
  with self.assertRaises(ValueError):validate(self.p)
 def test_cold(self):
  with tempfile.TemporaryDirectory() as d:
   w=trial(self.p,Path(d)/'out');self.assertEqual(len(w['accepted']),5);self.assertEqual(w['human_gate'],'HUMAN')
 def test_partial(self):
  self.p['max_effort']=2
  with tempfile.TemporaryDirectory() as d:
   w=trial(self.p,Path(d)/'out');self.assertEqual(len(w['accepted']),3);self.assertEqual(w['human_gate'],'BLOCKED')
if __name__=='__main__':unittest.main()
