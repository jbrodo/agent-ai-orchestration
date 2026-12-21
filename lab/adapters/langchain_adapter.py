"""LangChain: a scripted fake chat model drives create_agent and its tool loop."""
def run(product_id, lookup):
    from langchain.agents import create_agent
    from langchain_core.language_models.fake_chat_models import FakeMessagesListChatModel
    from langchain_core.messages import AIMessage
    from ..stock import lookup_stock

    class ToolCallingFake(FakeMessagesListChatModel):
        def bind_tools(self, tools, **kwargs):
            # Scripted test model: the tool-call schema is known in advance.
            return self

    def get_stock(product_id: str) -> int:
        """Return synthetic inventory."""
        return lookup(product_id)

    model=ToolCallingFake(responses=[
        AIMessage(content="",tool_calls=[{"id":"stock-1","name":"get_stock","args":{"product_id":product_id}}]),
        AIMessage(content=str(lookup_stock(product_id).stock)),
    ])
    agent=create_agent(model=model,tools=[get_stock])
    result=agent.invoke({"messages":[{"role":"user","content":f"Stock for {product_id}"}]})
    return int(result["messages"][-1].content)
