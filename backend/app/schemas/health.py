from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class DatabaseHealth(BaseModel):
    status: str = Field(..., description="Database connection state: 'connected' or 'disconnected'")
    latency_ms: Optional[float] = Field(None, description="Roundtrip query latency in milliseconds")
    message: Optional[str] = Field(None, description="Diagnostic status details")


class HealthResponse(BaseModel):
    status: str = Field(..., description="Overall service status: 'healthy' or 'degraded'")
    app_name: str = Field(..., description="Application name")
    version: str = Field(..., description="Application semantic version")
    environment: str = Field(..., description="Running environment (development, staging, production)")
    timestamp: datetime = Field(..., description="Current server UTC timestamp")
    database: DatabaseHealth = Field(..., description="PostgreSQL database health check result")
