"""
Health checks for Neo4j graph database
"""

import time
import os
from neo4j import GraphDatabase
from pydantic import BaseModel

class ServiceHealth(BaseModel):
    """Individual service health status"""
    service: str
    status: str
    response_time_ms: float
    details: dict = {}

async def check_neo4j_health() -> ServiceHealth:
    """
    Check Neo4j connection and health
    """
    start_time = time.time()
    
    try:
        neo4j_url = os.getenv("NEO4J_URL", "neo4j://localhost:7687")
        neo4j_user = os.getenv("NEO4J_USER", "neo4j")
        neo4j_password = os.getenv("NEO4J_PASSWORD", "legal_password")
        
        driver = GraphDatabase.driver(neo4j_url, auth=(neo4j_user, neo4j_password))
        
        # Test connectivity
        with driver.session() as session:
            result = session.run("RETURN 1 as test")
            result.consume()
            
            # Get server info
            server_info = driver.get_server_info()
        
        driver.close()
        
        response_time_ms = (time.time() - start_time) * 1000
        
        return ServiceHealth(
            service="Neo4j",
            status="healthy",
            response_time_ms=response_time_ms,
            details={
                "version": str(server_info.version) if server_info else "unknown",
                "connection": "active"
            }
        )
    
    except Exception as e:
        response_time_ms = (time.time() - start_time) * 1000
        return ServiceHealth(
            service="Neo4j",
            status="unhealthy",
            response_time_ms=response_time_ms,
            details={"error": str(e)}
        )
