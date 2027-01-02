import unittest,tempfile,subprocess
from pathlib import Path
from toolbench import acquire,verify,selectable,catalog,slug
class SourceTests(unittest.TestCase):
    def test_registry_distinguishes_reference_seats(self):
        self.assertEqual(len(catalog()),31)
        self.assertEqual(sum(selectable(t) for t in catalog()),28)
    def test_exact_pin_and_dirty_refusal(self):
        with tempfile.TemporaryDirectory() as tmp:
            home=Path(tmp);source=home/'fixture';source.mkdir()
            def git(*a):return subprocess.check_output(['git',*a],cwd=source,text=True).strip()
            git('init','-q');git('config','user.name','Fixture');git('config','user.email','fixture@example.test')
            (source/'README').write_text('Original source');git('add','README');git('commit','-qm','fixture')
            head=git('rev-parse','HEAD')
            t={'name':'Fixture','repo':'fixture/test','revision':head,'license':'test'}
            base=home/'cache';r=acquire(t,base,fixture_url=source.as_uri());self.assertEqual(r['status'],'SOURCE_VERIFIED_NOT_INSTALLED')
            self.assertEqual(acquire(t,base,fixture_url=source.as_uri()),r)
            (base/slug(t)/'source'/'README').write_text('Changed')
            self.assertEqual(verify(t,base)['status'],'UNVERIFIED')
    def test_reference_does_not_fetch(self):
        with tempfile.TemporaryDirectory() as tmp:
            r=acquire({'name':'Reference','repo':None,'revision':None},Path(tmp))
            self.assertEqual(r['status'],'REFERENCE_ONLY')
if __name__=='__main__':unittest.main()
