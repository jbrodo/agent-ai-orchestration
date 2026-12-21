"""Strands: model provider yields a scripted tool-use turn and final turn."""
import json

def run(product_id, lookup):
    from strands import Agent, tool
    from strands.models import Model

    @tool
    def get_stock(product_id: str) -> int:
        """Return synthetic inventory."""
        return lookup(product_id)

    class ScriptedStockModel(Model):
        def __init__(self):
            self.config={"model_id":"local-scripted-stock"}
            self.turn=0

        def update_config(self, **kwargs):
            self.config.update(kwargs)

        def get_config(self):
            return self.config.copy()

        async def structured_output(self, *args, **kwargs):
            raise NotImplementedError("This lesson demonstrates tool use, not structured output.")
            yield  # keep asynchronous generator contract

        async def stream(self, messages, tool_specs=None, system_prompt=None, **kwargs):
            self.turn+=1
            yield {"messageStart":{"role":"assistant"}}
            if self.turn==1:
                yield {"contentBlockStart":{"start":{"toolUse":{"toolUseId":"stock-1","name":"get_stock"}}}}
                yield {"contentBlockDelta":{"delta":{"toolUse":{"input":json.dumps({"product_id":product_id})}}}}
                reason="tool_use"
            elif self.turn==2:
                results=[block["toolResult"] for message in messages
                         for block in message["content"] if "toolResult" in block
                         and block["toolResult"]["toolUseId"]=="stock-1"]
                if len(results)!=1 or results[0]["status"]!="success":
                    raise RuntimeError("Missing or failed tool result")
                content=results[0]["content"][0]
                value=content["text"] if "text" in content else content["json"]
                yield {"contentBlockDelta":{"delta":{"text":str(int(value))}}}
                reason="end_turn"
            else:
                raise RuntimeError("Unexpected tool-loop turn")
            yield {"contentBlockStop":{}}
            yield {"messageStop":{"stopReason":reason}}
            yield {"metadata":{"usage":{"inputTokens":0,"outputTokens":0,"totalTokens":0},"metrics":{"latencyMs":0}}}

    agent=Agent(model=ScriptedStockModel(),tools=[get_stock],callback_handler=None)
    return int(str(agent(f"Stock for {product_id}")).strip())
