import asyncio
import datetime
import json
import logging
import textwrap
import uuid
from typing import List

import openai

from langchain_openai import AzureChatOpenAI
from app.agents.tools.tool import get_info
from langgraph.prebuilt import create_react_agent
from app.agents.construct_prompt import construct_prompt

from dotenv import load_dotenv

load_dotenv()

MODEL_NAME = "gpt-4.1"

model = AzureChatOpenAI(
    model=MODEL_NAME,
    max_retries=5,
    temperature=0,
)
from langchain_core.messages import AIMessage

async def chat_agent(query: str):
    try:
        tools = [get_info]

        agent = create_react_agent(
            model=model,
            tools=tools,
            prompt=construct_prompt(query=query),
        )

        result = await agent.ainvoke(
            {
                "messages": [("user", query)]
            }
        )

        # Extract last AI message
        messages = result.get("messages", [])
        final_message = next(
            (m.content for m in reversed(messages) if isinstance(m, AIMessage)),
            ""
        )

        return final_message

    except Exception as e:
        logging.exception("❌ Agent failed")
        return {"error": str(e)}
