"""
Health checks for Redis cache
"""

import time
import os
import redis
from pydantic import BaseModel

class ServiceHealth(BaseModel):
    """Individual service health status"""
    service: str
    status: str
    response_time_ms: float
    details: dict = {}

async def check_redis_health() -> ServiceHealth:
    """
    Check Redis connection and health
    """
    start_time = time.time()
    
    try:
        redis_url = os.getenv("REDIS_URL", "redis://localhost:6379")
        
        # Parse Redis URL
        client = redis.from_url(redis_url, decode_responses=True, socket_connect_timeout=5)
        
        # Test connectivity with PING
        pong = client.ping()
        
        # Get info
        info = client.info()
        
        response_time_ms = (time.time() - start_time) * 1000
        
        client.close()
        
        return ServiceHealth(
            service="Redis",
            status="healthy" if pong else "unhealthy",
            response_time_ms=response_time_ms,
            details={
                "version": info.get("redis_version"),
                "memory_mb": info.get("used_memory_mb"),
                "connected_clients": info.get("connected_clients")
            }
        )
    
    except Exception as e:
        response_time_ms = (time.time() - start_time) * 1000
        return ServiceHealth(
            service="Redis",
            status="unhealthy",
            response_time_ms=response_time_ms,
            details={"error": str(e)}
        )
