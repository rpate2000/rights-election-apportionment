import unittest
from model import latest, allot, ledger
class TestElection(unittest.TestCase):
    def test_revoke_and_grace(self):
        events=((10,3,2),(30,4,9),(55,0,0))
        self.assertEqual(latest(*events,cutoff=50,allow_late=False),(30,1,4,9))
        self.assertEqual(latest(*events,cutoff=50,allow_late=True),(55,2,0,0))
        self.assertEqual(latest(*events,cutoff=1,allow_late=False),(-1,-1,0,0))
    def test_apportionment(self):
        rows=[(2,0,(12,0,1,4)),(1,0,(13,0,1,4)),(3,0,(4,0,3,2))]
        self.assertEqual(allot(rows,4,"proportional"),{2:1,1:2,3:1})
        self.assertEqual(allot(rows,4,"timestamp"),{3:2,2:2,1:0})
        self.assertEqual(sum(allot(rows,15,"proportional").values()),10)
        self.assertEqual(sum(allot(rows,0,"proportional").values()),0)
    def test_generator(self):
        self.assertEqual(ledger(0,0),ledger(0,0))
        self.assertNotEqual(ledger(0,0),ledger(1,0))
if __name__=="__main__":unittest.main()
