"""A real MCP server, stdio-only, serving synthetic local data."""
from dataclasses import asdict
from mcp.server.fastmcp import FastMCP
from .stock import lookup_stock

mcp = FastMCP("agentic-patterns-lab")

@mcp.tool()
def get_stock(product_id: str) -> dict:
    """Get stock for the synthetic product ABC or XYZ."""
    return asdict(lookup_stock(product_id))

@mcp.resource("catalog://products")
def catalog() -> str:
    """Read the demo product IDs."""
    return "ABC, XYZ"

@mcp.prompt()
def inventory_prompt(product_id: str) -> str:
    """Build a synthetic inventory query."""
    return f"Look up inventory for {product_id} with get_stock."

if __name__ == "__main__":
    mcp.run(transport="stdio")
