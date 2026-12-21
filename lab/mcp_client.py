"""Execute real MCP operations and render a normalized application-level trace.

All data is synthetic, SDK communication is real, animation times are virtual.
"""
import argparse
import asyncio
import json
import sys
from pathlib import Path
from importlib.metadata import version
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from .patterns import Trace, node
from .stock import lookup_stock

async def run(product_id: str = "ABC") -> dict:
    expected = lookup_stock(product_id)
    trace = Trace("mcp-local", "MCP locale · SDK", "Client e server MCP reali comunicano su stdio con dati dimostrativi.",
        "Discovery, lettura risorsa, prompt e tool invocation sono eseguiti realmente; i tempi del replay sono virtuali.",
        [node("host","AI Host","agent",95,170),node("client","MCP Client","agent",310,170),
        node("server","MCP Server","tool",590,170)])
    end = trace.send("host","client","request",{"product_id":product_id},0)
    root = Path(__file__).resolve().parents[1]
    params = StdioServerParameters(command=sys.executable,args=["-m","lab.mcp_server"],cwd=root)
    async with stdio_client(params) as (read,write):
        async with ClientSession(read,write) as session:
            end = trace.send("client","server","initialize",{},end)
            initialized=await session.initialize()
            end = trace.send("server","client","initialize.result",{"protocol_version":initialized.protocolVersion},end)
            end = trace.send("client","server","notifications/initialized",{},end)
            end = trace.send("client","server","tools/list",{},end)
            tools=await session.list_tools()
            names=[tool.name for tool in tools.tools]
            if "get_stock" not in names:
                raise RuntimeError("get_stock not discovered")
            end=trace.send("server","client","tools/list.result",{"tools":names},end)
            end=trace.send("client","server","resources/read",{"uri":"catalog://products"},end)
            resource=await session.read_resource("catalog://products")
            end=trace.send("server","client","resources/read.result",{"content_count":len(resource.contents)},end)
            end=trace.send("client","server","prompts/get",{"name":"inventory_prompt","arguments":{"product_id":product_id}},end)
            prompt=await session.get_prompt("inventory_prompt",{"product_id":product_id})
            end=trace.send("server","client","prompts/get.result",{"message_count":len(prompt.messages)},end)
            end=trace.send("client","server","tools/call",{"name":"get_stock","arguments":{"product_id":product_id}},end)
            result=await session.call_tool("get_stock",{"product_id":product_id})
            if result.isError:
                raise RuntimeError("MCP tool returned error")
            stock=result.structuredContent
            if stock is None:
                stock=json.loads(result.content[0].text)
            if stock != {"product_id":product_id,"stock":expected.stock}:
                raise RuntimeError("Unexpected MCP inventory result")
            end=trace.send("server","client","tools/call.result",stock,end)
    trace.result=stock
    trace.send("client","host","response",stock,end)
    exported=trace.export()
    exported.update(mode="local-mcp", provenance={"sdk":"mcp","version":version("mcp"),
        "transport":"stdio","timing":"virtual","capture":"application-level"})
    return exported

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--product",default="ABC")
    parser.add_argument("--output",type=Path,default=Path("build/mcp-local.json"))
    args=parser.parse_args()
    trace=asyncio.run(run(args.product))
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(trace,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(args.output)

if __name__=="__main__":
    main()
