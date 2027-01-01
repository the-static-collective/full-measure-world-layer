import tempfile,unittest, pathlib,json,hashlib
from gamebench import local_folder, validate_packet, from_capture,ROOT
class GamebenchTest(unittest.TestCase):
    def test_read_only_import_scopes_and_dependencies(self):
        with tempfile.TemporaryDirectory() as temp:
            root=pathlib.Path(temp);(root/'normal.txt').write_text('unchanged');(root/'secret-token.txt').write_text('should not read');(root/'.hidden').write_text('hidden')
            (root/'package.json').write_text('{"dependencies":{"example":"1.2.3"}}')
            (root/'link.txt').symlink_to(root/'normal.txt');(root/'node_modules').mkdir();(root/'node_modules'/'not-read').write_text('ignore')
            before={x.name:hashlib.sha256(x.read_bytes()).hexdigest() for x in root.iterdir() if x.is_file() and not x.is_symlink()}
            p=local_folder(root,manifest=True)
            self.assertFalse(validate_packet(p))
            labels=[n['label'] for n in p['nodes']]
            self.assertIn('normal.txt',labels);self.assertIn('example',labels)
            self.assertNotIn('secret-token.txt',labels);self.assertNotIn('link.txt',labels);self.assertNotIn('.hidden',labels);self.assertNotIn('not-read',labels)
            self.assertEqual(before,{x.name:hashlib.sha256(x.read_bytes()).hexdigest() for x in root.iterdir() if x.is_file() and not x.is_symlink()})
    def test_capture_real_pointer_graph_and_no_promotion(self):
        data=json.loads((ROOT/'data/observed.json').read_text())
        p=from_capture(data)
        self.assertEqual([],validate_packet(p));self.assertEqual(94,len(p['nodes']))
        self.assertTrue(all(l['authority']=='none' for l in p['links']))
        self.assertEqual(31,len([n for n in p['nodes'] if n.get('extensions',{}).get('game_type')=='tool']))
        self.assertEqual(p['packet_id'],from_capture(data)['packet_id'])
if __name__=='__main__':unittest.main()
