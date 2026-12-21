"""LangChain: a local scripted chat model drives create_agent and its tool loop."""
def run(product_id, lookup):
    from langchain.agents import create_agent
    from langchain_core.language_models.chat_models import BaseChatModel
    from langchain_core.messages import AIMessage, ToolMessage
    from langchain_core.outputs import ChatGeneration, ChatResult

    class StockModel(BaseChatModel):
        @property
        def _llm_type(self):
            return "local-scripted-stock"

        def bind_tools(self, tools, **kwargs):
            return self

        def _generate(self, messages, stop=None, run_manager=None, **kwargs):
            for message in reversed(messages):
                if isinstance(message, ToolMessage) and message.tool_call_id == "stock-1":
                    reply = AIMessage(content=str(int(message.content)))
                    break
            else:
                reply = AIMessage(content="", tool_calls=[
                    {"id":"stock-1","name":"get_stock","args":{"product_id":product_id}}
                ])
            return ChatResult(generations=[ChatGeneration(message=reply)])

    def get_stock(product_id: str) -> int:
        """Return synthetic inventory."""
        return lookup(product_id)

    agent = create_agent(model=StockModel(), tools=[get_stock])
    result = agent.invoke({"messages":[{"role":"user","content":f"Stock for {product_id}"}]})
    return int(result["messages"][-1].content)
