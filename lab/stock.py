"""Shared synthetic inventory contract; no I/O, no model provider."""
from dataclasses import dataclass

_STOCK = {"ABC": 42, "XYZ": 7}

@dataclass(frozen=True)
class StockResult:
    product_id: str
    stock: int

def lookup_stock(product_id: str) -> StockResult:
    if product_id not in _STOCK:
        raise ValueError(f"Unknown synthetic product: {product_id}")
    return StockResult(product_id, _STOCK[product_id])
