import importlib.util
import unittest
import os
from lab.compare import ADAPTERS, run_adapter
from lab.stock import lookup_stock

class FrameworkTests(unittest.TestCase):
    def test_contract_verifier(self):
        result=run_adapter("pydantic-ai","ABC",executor=lambda product,tool:tool(product))
        self.assertEqual(result["mode"],"synthetic")
        self.assertEqual(result["result"],{"product_id":"ABC","stock":42})
        with self.assertRaises(RuntimeError):
            run_adapter("pydantic-ai","ABC",executor=lambda product,tool:42)
        with self.assertRaises(RuntimeError):
            run_adapter("pydantic-ai","ABC",executor=lambda product,tool:tool(product)+1)

    def test_adapter_restores_environment(self):
        before=os.environ.get("OTEL_SDK_DISABLED")
        run_adapter("langgraph","ABC",executor=lambda product,tool:tool(product))
        self.assertEqual(os.environ.get("OTEL_SDK_DISABLED"),before)

    def test_stock(self):
        self.assertEqual(lookup_stock("XYZ").stock,7)
        with self.assertRaises(ValueError):
            lookup_stock("not-existing")

def sdk_test(name):
    @unittest.skipUnless(importlib.util.find_spec(ADAPTERS[name][0]),"optional SDK not installed")
    def test(self):
        for product,stock in (("ABC",42),("XYZ",7)):
            with self.subTest(product=product):
                result=run_adapter(name,product)
                self.assertEqual(result["result"],{"product_id":product,"stock":stock})
                self.assertEqual(result["mode"],"framework-mock")
    return test

for name in ADAPTERS:
    setattr(FrameworkTests,"test_"+name.replace("-","_"),sdk_test(name))
