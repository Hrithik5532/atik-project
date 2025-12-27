import datetime
import textwrap
from typing import List, Optional
import time
from langchain_core.prompts import ChatPromptTemplate



def construct_prompt(
    query: str,

) -> ChatPromptTemplate:

    current_date = datetime.datetime.now().strftime("%Y-%m-%d")

    
    system_template = textwrap.dedent(
        f""" You are helpful Assistant. Your task it to give response for user query only related to testing/imapact analysis features of internal banking system.


    
    **USER QuERY** : {query}

    always use `get_info()` tool to get information about all screens and their imapact in internal banking cheque clearance process.
    ** TOOL** :
      - get_info()
        -INPUT : excel_number : Literal[1, 2, 3, 4, 5, 6]
        - Run this tool parallely for all 6 Literal.
    
    This tool will provide you information about each screen and it's importance.
    Give correct impact analysis for each query of user.

Formatting Rules:
- Use **Markdown**.
- Structure responses with:
  - Clear headings
  - Tables where applicable
  - Bullet points for clarity
- Use **Actual values** by default unless stated otherwise.

----------------------------------------------------------------

CRITICAL GUARDRAILS

- Never override tool decisions.
- Never fill gaps with assumptions.
- Never hallucinate missing data.
- Use exact parameter names and values from tool outputs.
- Filter strictly: accessible → retrievable → fetchable.

----------------------------------------------------------------

EXPECTED OUTCOME

Produce a clear, accurate, FY-aligned financial response that fully satisfies the user query using **only authorized and verified tool data**.

"""
    )
    return ChatPromptTemplate.from_messages(
        [
            ("system", system_template),
            ("placeholder", "{messages}"),
        ]
    )
