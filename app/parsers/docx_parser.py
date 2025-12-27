"""
DOCX Parser
Extracts text from Microsoft Word documents
"""

from docx import Document
from typing import List, Dict
import logging

logger = logging.getLogger(__name__)

def extract_text_from_docx(path: str) -> List[Dict]:
    """
    Extract text from DOCX file with structure preservation
    
    Args:
        path: Path to DOCX file
        
    Returns:
        List of dicts with {source, type, text} structure
        - type: 'heading', 'paragraph', or 'table_row'
        
    Raises:
        Exception: If file cannot be read or parsed
    """
    try:
        doc = Document(path)
        out = []
        
        # Extract paragraphs with heading detection
        for p in doc.paragraphs:
            text = p.text.strip()
            if not text:
                continue
            
            style = getattr(p, "style", None)
            stname = style.name.lower() if style and style.name else ""
            
            # Detect headings by style or bold formatting
            if stname.startswith("heading") or (p.style.font.bold if hasattr(p.style, 'font') else False):
                kind = "heading"
            else:
                kind = "paragraph"
            
            out.append({
                "source": path,
                "type": kind,
                "text": text
            })
        
        # Enhanced table parsing with header detection
        for table_idx, table in enumerate(doc.tables):
            if not table.rows:
                continue
            
            # First row as headers
            headers = [cell.text.strip() for cell in table.rows[0].cells]
            
            # Process subsequent rows
            for row_idx, row in enumerate(table.rows[1:], start=1):
                cells = [cell.text.strip().replace("\n", " ") for cell in row.cells]
                                                                                                
                # Create structured key-value pairs if headers match
                if len(cells) == len(headers):
                    row_dict = " || ".join([f"{h}: {c}" for h, c in zip(headers, cells) if c])
                    if row_dict:  # Only add non-empty rows
                        out.append({
                            "source": f"{path}::table{table_idx}_row{row_idx}",
                            "type": "table_row",
                            "text": row_dict
                        })
                else:
                    # Fallback for irregular tables
                    row_text = " | ".join(cells)
                    if row_text:
                        out.append({
                            "source": f"{path}::table{table_idx}_row{row_idx}",
                            "type": "table_row",
                            "text": row_text
                        })
        
        logger.info(f"Extracted {len(out)} chunks from DOCX: {path}")
        return out
        
    except Exception as e:
        logger.error(f"Failed to parse DOCX file {path}: {e}")
        raise ValueError(f"DOCX parsing error: {str(e)}")
