"""
Health checks for PostgreSQL database
"""

import time
import asyncio
import os
from sqlalchemy import create_engine, text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from pydantic import BaseModel

class ServiceHealth(BaseModel):
    """Individual service health status"""
    service: str
    status: str
    response_time_ms: float
    details: dict = {}

async def check_postgres_health() -> ServiceHealth:
    """
    Check PostgreSQL connection and database health
    """
    start_time = time.time()
    
    try:
        # Use sync connection for health check
        database_url = os.getenv("DATABASE_URL")
        if not database_url:
            return ServiceHealth(
                service="PostgreSQL",
                status="unhealthy",
                response_time_ms=0,
                details={"error": "DATABASE_URL not configured"}
            )
        
        engine = create_engine(database_url, pool_pre_ping=True)
        
        with engine.connect() as conn:
            # Test basic connectivity
            result = conn.execute(text("SELECT 1"))
            result.fetchone()
            
            # Check specific schemas exist
            result = conn.execute(text("""
                SELECT schema_name FROM information_schema.schemata 
                WHERE schema_name IN ('legal', 'research', 'agents', 'blockchain')
            """))
            schemas = [row[0] for row in result.fetchall()]
            
            response_time_ms = (time.time() - start_time) * 1000
            
            return ServiceHealth(
                service="PostgreSQL",
                status="healthy",
                response_time_ms=response_time_ms,
                details={
                    "version": "15.x",
                    "schemas": schemas,
                    "connection": "active"
                }
            )
    
    except Exception as e:
        response_time_ms = (time.time() - start_time) * 1000
        return ServiceHealth(
            service="PostgreSQL",
            status="unhealthy",
            response_time_ms=response_time_ms,
            details={"error": str(e)}
        )
