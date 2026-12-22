import unittest
from lab.patterns import (react_loop,planner_executor,evaluator_optimizer,reflection,swarm,debate,blackboard,dynamic_dag,pubsub,saga,checkpoint_resume,idempotency)

class AdvancedPatternTests(unittest.TestCase):
    def test_react_observation_and_limit(self):
        t=react_loop()
        self.assertEqual(t["result"],{"stock":7,"actions":2,"status":"done"})
        self.assertEqual(react_loop(False,2)["result"],{"stock":None,"actions":2,"status":"limit"})
        self.assertEqual([e["target"] for e in t["events"] if e["kind"]=="tool.call"],["search","stock"])

    def test_executor_rejects_unlisted_action(self):
        self.assertTrue(planner_executor()["result"]["accepted"])
        t=planner_executor(False)
        self.assertFalse(t["result"]["accepted"])
        self.assertFalse(any(e["kind"]=="tool.call" for e in t["events"]))

    def test_evaluator_stops_on_acceptance_or_limit(self):
        self.assertEqual(evaluator_optimizer()["result"],{"accepted":True,"rounds":2})
        self.assertEqual(evaluator_optimizer(1)["result"],{"accepted":False,"rounds":1})

    def test_reflection(self):
        self.assertEqual(reflection()["result"],{"initial":40,"corrected":45,"revision":True})

    def test_swarm(self):
        t=swarm()
        self.assertEqual(t["events"][-1]["source"],"ship")
        self.assertEqual(t["result"]["values"],{"stock":42,"shipping":2})
        self.assertEqual(len([e for e in t["events"] if e["kind"]=="handoff"]),2)

    def test_debate(self):
        self.assertEqual(debate()["result"],{"winner":"b","cost":8,"days":3})

    def test_blackboard_conflict_and_recovery(self):
        t=blackboard()
        self.assertEqual(t["result"],{"state":{"stock":42,"price":15},"version":2})
        self.assertEqual(len([e for e in t["events"] if e["kind"]=="conflict"]),1)
        self.assertEqual([e["payload"]["expected_version"] for e in t["events"] if e["kind"]=="compare_and_set"],[0,0,1])

    def test_dynamic_graph_and_join(self):
        for shipping in (False,True):
            t=dynamic_dag(shipping)
            deps=t["result"]["dag"]["join"]
            self.assertEqual(deps,["stock","ship"] if shipping else ["stock"])
            self.assertEqual(t["events"][-1]["start_ms"],max(e["end_ms"] for e in t["events"] if e["kind"]=="result"))

    def test_pubsub(self):
        t=pubsub()
        self.assertEqual(len([e for e in t["events"] if e["kind"]=="ack"]),2)
        self.assertLess(t["result"]["accepted_at"],t["result"]["completed_at"])

    def test_saga(self):
        self.assertEqual(saga()["result"],{"stock_reserved":False,"shipping_reserved":False,"status":"compensated"})
        self.assertEqual(saga(False)["result"]["status"],"done")
        self.assertFalse(any(e["kind"]=="compensate" for e in saga(False)["events"]))

    def test_checkpoint(self):
        self.assertEqual(checkpoint_resume()["result"],{"completed":[1,2,3],"resumed":[3]})

    def test_idempotent_effect(self):
        t=idempotency()
        self.assertEqual(t["result"],{"order_id":"O1","effects":1,"attempts":2})
        self.assertEqual([e["payload"]["key"] for e in t["events"] if e["kind"]=="create"],["order-ABC","order-ABC"])
