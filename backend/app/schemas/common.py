from typing import Generic, Optional, TypeVar, Any, Dict
from pydantic import BaseModel, Field

DataT = TypeVar("DataT")


class APIResponse(BaseModel, Generic[DataT]):
    """Standardized API response wrapper."""
    success: bool = True
    message: Optional[str] = None
    data: Optional[DataT] = None


class ErrorDetail(BaseModel):
    code: str
    message: str
    details: Optional[Dict[str, Any]] = None


class APIErrorResponse(BaseModel):
    """Standardized error response wrapper."""
    success: bool = False
    error: ErrorDetail
