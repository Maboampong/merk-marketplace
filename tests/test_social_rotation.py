import sys, unittest, datetime as dt
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from merk_social import rotation_candidates
class Rotation(unittest.TestCase):
    def test_rotation(self):
        n=dt.datetime.now(dt.timezone.utc); old={'last_at':(n-dt.timedelta(days=8)).isoformat()}; recent={'last_at':n.isoformat()}
        self.assertEqual(rotation_candidates(['a','b'],{'a':old},set(),n),['b'])
        self.assertEqual(rotation_candidates(['a','b'],{'a':old,'b':recent},set(),n),['a'])
        self.assertEqual(rotation_candidates(['a','b'],{'a':old,'b':recent},{'a'},n),[])
        self.assertEqual(rotation_candidates(['a'],{'a':{}},set(),n),[])
        self.assertEqual(rotation_candidates(['b'],{'a':old,'b':recent},set(),n),[])
if __name__=='__main__': unittest.main()
