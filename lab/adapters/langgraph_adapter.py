"""LangGraph: a deterministic StateGraph with no model or network."""
from typing import TypedDict

class StockState(TypedDict, total=False):
    product_id: str
    stock: int

def run(product_id, lookup):
    from langgraph.graph import StateGraph, START, END

    def get_stock(state: StockState) -> StockState:
        return {"stock":lookup(state["product_id"])}

    builder=StateGraph(StockState)
    builder.add_node("stock",get_stock)
    builder.add_edge(START,"stock")
    builder.add_edge("stock",END)
    return builder.compile().invoke({"product_id":product_id})["stock"]
