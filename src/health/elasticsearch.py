"""
Health checks for Elasticsearch
"""

import time
import os
import aiohttp
from pydantic import BaseModel

class ServiceHealth(BaseModel):
    """Individual service health status"""
    service: str
    status: str
    response_time_ms: float
    details: dict = {}

async def check_elasticsearch_health() -> ServiceHealth:
    """
    Check Elasticsearch cluster health
    """
    start_time = time.time()
    
    try:
        es_url = os.getenv("ELASTICSEARCH_URL", "http://localhost:9200")
        
        async with aiohttp.ClientSession() as session:
            async with session.get(f"{es_url}/_cluster/health") as resp:
                if resp.status != 200:
                    response_time_ms = (time.time() - start_time) * 1000
                    return ServiceHealth(
                        service="Elasticsearch",
                        status="unhealthy",
                        response_time_ms=response_time_ms,
                        details={"error": f"HTTP {resp.status}"}
                    )
                
                data = await resp.json()
                response_time_ms = (time.time() - start_time) * 1000
                
                status = "healthy" if data.get("status") in ["green", "yellow"] else "unhealthy"
                
                return ServiceHealth(
                    service="Elasticsearch",
                    status=status,
                    response_time_ms=response_time_ms,
                    details={
                        "cluster_status": data.get("status"),
                        "active_shards": data.get("active_shards"),
                        "nodes": data.get("number_of_nodes")
                    }
                )
    
    except Exception as e:
        response_time_ms = (time.time() - start_time) * 1000
        return ServiceHealth(
            service="Elasticsearch",
            status="unhealthy",
            response_time_ms=response_time_ms,
            details={"error": str(e)}
        )
