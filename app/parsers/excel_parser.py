"""
Excel Parser
Extracts data from Excel spreadsheets
"""

import pandas as pd
from typing import List, Dict
import logging

logger = logging.getLogger(__name__)

def extract_from_excel(file_path: str) -> List[Dict]:
    """
    Extract data from Excel files (XLSX/XLS)
    
    Args:
        file_path: Path to Excel file
        
    Returns:
        List of dicts with {source, type, text} structure
        - type: 'excel_row'
        - text: "Column1: value || Column2: value || ..."
        
    Raises:
        ValueError: If file cannot be read or parsed
    """
    results = []
    
    try:
        # Read all sheets
        excel_file = pd.ExcelFile(file_path)
        
        for sheet_name in excel_file.sheet_names:
            df = pd.read_excel(file_path, sheet_name=sheet_name)
            
            # Skip empty sheets
            if df.empty:
                continue
            
            # Convert each row to text
            for idx, row in df.iterrows():
                # Filter out NaN values
                row_data = row.dropna()
                
                if len(row_data) == 0:
                    continue
                
                # Create key-value pairs
                row_text = " || ".join([
                    f"{col}: {val}" for col, val in row_data.items()
                ])
                
                # Add sheet-level semantic context (IMPORTANT)
                results.append({
                    "source": f"{file_path}::sheet_{sheet_name}",
                    "type": "excel_sheet_schema",
                    "text": (
                        f"This Excel sheet defines structured impact data. "
                        f"Column headers represent attributes. "
                        f"Headers are: {', '.join(df.columns)}"
                    )
                })

        
        logger.info(f"Extracted {len(results)} rows from Excel: {file_path}")
        
    except Exception as e:
        logger.error(f"Failed to parse Excel file {file_path}: {e}")
        raise ValueError(f"Excel parsing error: {str(e)}")
    
    return results



