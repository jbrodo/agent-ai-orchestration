"""Pydantic AI: FunctionModel drives a real agent/tool loop without an LLM."""
def run(product_id, lookup):
    from pydantic_ai import Agent
    from pydantic_ai.models.function import FunctionModel
    from pydantic_ai.messages import ModelResponse, ToolCallPart, ToolReturnPart, TextPart

    def model(messages, _info):
        for message in reversed(messages):
            for part in message.parts:
                if isinstance(part, ToolReturnPart) and part.tool_name == "get_stock":
                    return ModelResponse(parts=[TextPart(str(part.content))])
        return ModelResponse(parts=[ToolCallPart("get_stock", {"product_id": product_id}, tool_call_id="stock-1")])

    agent = Agent(FunctionModel(model), instructions="Look up synthetic stock.")
    @agent.tool_plain
    def get_stock(product_id: str) -> int:
        """Return synthetic inventory."""
        return lookup(product_id)

    return int(agent.run_sync(f"Stock for {product_id}").output)
