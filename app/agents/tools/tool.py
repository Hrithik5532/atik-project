from langchain_core.tools import tool
from typing import Literal, List, Dict, Any
import pandas as pd
import os


# Absolute path of THIS file
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))

# Go up to project root: LLM Tester 2
PROJECT_ROOT = os.path.abspath(os.path.join(CURRENT_DIR, "../../.."))

DOCUMENTS_DIR = os.path.join(
    PROJECT_ROOT,
    "app",
    "agents",
    "tools",
    "storage",
    "documents",
)

EXCEL_FILES = {
    2: "ab2d0c95-905c-4d37-b9a5-615e150c261c_NDVP_51071.xlsx",
    3: "cf10d8c8-d5ab-4428-821e-514d0784aaff_Interface_23456.xlsx",
    4: "daebe658-3223-43ad-8cc6-9c92f13aa7c6_NDVP_23456.xlsx",
    5: "e1d2bd36-1e8f-45ef-8323-d827c3438521_NDVP_51071.xlsx",
    6: "e97fb2e8-3e0e-451c-b065-14e34d9a6cee_NDVP_23456.xlsx",
}

@tool
async def get_info(excel_number: Literal[2, 3, 4, 5, 6]) -> List[Dict[str, Any]]:
    """
    Retrieve structured test-case data from a predefined Excel document.

    This tool loads one of the configured Excel files based on the provided
    excel_number and returns its contents as structured JSON.

    Each row in the Excel file is converted into a JSON object where:
    - Keys are column names
    - Values are cell values from that row

    Parameters:
        excel_number (int):
            Identifier for the Excel document to read.
            Allowed values:
            - 2 → NDVP_51071 test cases
            - 3 → Interface_23456 test cases
            - 4 → NDVP_23456 test cases
            - 5 → NDVP_51071 (alternate version)
            - 6 → NDVP_23456 (alternate version)

    Returns:
        List[Dict[str, Any]]:
            A list of JSON objects, one per row in the Excel file.

            Example:
            [
              {
                "Module": "Inward Clearing",
                "Functionality Description": "Cheque processing",
                "Sub Functionality Description": "Validation",
                "Scenario Description": "Valid cheque",
                "Test Description": "Submit valid cheque",
                "Description": "Cheque should be accepted",
                "Expected Result": "Success",
                "Screen": "Cheque Screen",
                "Components impacted": "Validation Engine",
                "Cardfile impacted": "Yes"
              }
            ]

    Errors:
        - Returns an error object if the excel_number is invalid
        - Returns an error object if the file cannot be found
    """

    file_name = EXCEL_FILES.get(excel_number)

    if not file_name:
        return [{"error": "Invalid excel number"}]

    file_path = os.path.join(DOCUMENTS_DIR, file_name)

    print("📂 Resolved file path:", file_path)

    if not os.path.exists(file_path):
        return [{"error": f"File not found: {file_path}"}]

    df = pd.read_excel(file_path)
    df = df.fillna("")

    return df.to_dict(orient="records")
