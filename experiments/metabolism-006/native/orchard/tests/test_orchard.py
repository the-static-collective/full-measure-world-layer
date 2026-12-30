import unittest,sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parents[1]/'tools'))
from orchard import crosswalk,compare,bound_report
SHA='a'*64;ID='10000000-0000-4000-a000-000000000001';PID='20000000-0000-4000-a000-000000000001';TAG={'comment':'made with suno; id='+ID};S=[{'id':ID,'duration_seconds':60,'created_at':'2026-01-01T00:00:00Z'}];P={'id':PID,'enabled':True,'kind':'song','duration_seconds':60,'sha256':SHA,'storage_path':PID+'/'+SHA+'.mp3','storage_provider':'r2','r2_object_key':'recordings/'+SHA+'.mp3','title':'Synthetic'}
class Test(unittest.TestCase):
 def test_exact(self):
  a=crosswalk(TAG,SHA,60,S,[P]);self.assertEqual(a['suno_status'],'EMBEDDED_ID_AND_DURATION_MATCH');self.assertEqual(a['public_ref']['id'],'crate-'+PID)
 def test_no_title_fallback(self):self.assertIsNone(crosswalk({'title':'Synthetic'},'b'*64,60,S,[P])['public_ref'])
 def test_ambiguity_and_disabled(self):
  self.assertEqual(crosswalk(TAG,SHA,60,S,[P,{**P,'id':ID}])['public_status'],'AMBIGUOUS');self.assertIsNone(crosswalk(TAG,SHA,60,S,[{**P,'enabled':False}])['public_ref']);self.assertIsNone(crosswalk(TAG,SHA,60,S,[{**P,'duration_seconds':61}])['public_ref'])
 def test_stale_receipt(self):
  r={'schema':'humkin.deep-listener/v1','source':{'sha256':SHA},'coverage':{'gaps_in_decoded_stream':0,'decoded_seconds':60,'continuous_to':60}};self.assertTrue(bound_report(r,SHA));self.assertFalse(bound_report(r,'b'*64));r['coverage']['gaps_in_decoded_stream']=1;self.assertFalse(bound_report(r,SHA))
 def test_insufficient_and_constant_control(self):
  w=[dict(start=5*i,end=5*i+5,rms_db=-20,centroid_hz=100, bands=[.1]*8,flux=.2,pitch_class_power=[.1]*12) for i in range(12)];a={'source':{'sha256':SHA},'windows':w};self.assertIsNone(compare(a,a));self.assertIsNone(compare({'source':{'sha256':SHA},'windows':w[:2]},a))
if __name__=='__main__':unittest.main()
