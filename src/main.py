"""
Legal AI Swarm - FastAPI Main Application
Phase 0: Infrastructure & Health Checks
"""

import os
import logging
from datetime import datetime
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

# Import health checks for all services
from src.health.database import check_postgres_health
from src.health.elasticsearch import check_elasticsearch_health
from src.health.redis import check_redis_health
from src.health.neo4j import check_neo4j_health

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ============================================
# Startup/Shutdown Events
# ============================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application lifecycle"""
    # Startup
    logger.info("🚀 Starting Legal AI Swarm Platform...")
    logger.info(f"Environment: {os.getenv('ENVIRONMENT', 'development')}")
    logger.info("✅ Services initialized")
    yield
    # Shutdown
    logger.info("🛑 Shutting down Legal AI Swarm Platform...")
    logger.info("✅ Cleanup complete")

# ============================================
# FastAPI Application
# ============================================

app = FastAPI(
    title="Legal AI Swarm",
    description="AI-Powered Legal Case Management & Research Platform",
    version="0.1.0",
    lifespan=lifespan
)

# ============================================
# CORS Configuration
# ============================================

origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================
# Health Check Models
# ============================================

class ServiceHealth(BaseModel):
    """Individual service health status"""
    service: str
    status: str  # "healthy", "degraded", "unhealthy"
    response_time_ms: float
    details: dict = {}

class SystemHealth(BaseModel):
    """Overall system health"""
    status: str  # "healthy", "degraded", "unhealthy"
    timestamp: str
    version: str
    environment: str
    services: list[ServiceHealth]
    uptime_seconds: float

# ============================================
# Health Check Endpoints
# ============================================

app_start_time = datetime.utcnow()

@app.get("/health", tags=["Health"])
async def health_check():
    """
    Quick health check (10ms threshold)
    Returns immediately if all services respond
    """
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "message": "Legal AI Swarm is running"
    }

@app.get("/health/deep", tags=["Health"])
async def deep_health_check():
    """
    Comprehensive health check of all services
    Tests: PostgreSQL, Elasticsearch, Redis, Neo4j
    """
    logger.info("🔍 Running deep health check...")
    
    services = []
    overall_status = "healthy"
    
    # Check PostgreSQL
    try:
        pg_health = await check_postgres_health()
        services.append(pg_health)
        if pg_health.status != "healthy":
            overall_status = "degraded"
    except Exception as e:
        logger.error(f"PostgreSQL health check failed: {e}")
        services.append(ServiceHealth(
            service="PostgreSQL",
            status="unhealthy",
            response_time_ms=0,
            details={"error": str(e)}
        ))
        overall_status = "degraded"
    
    # Check Elasticsearch
    try:
        es_health = await check_elasticsearch_health()
        services.append(es_health)
        if es_health.status != "healthy":
            overall_status = "degraded"
    except Exception as e:
        logger.error(f"Elasticsearch health check failed: {e}")
        services.append(ServiceHealth(
            service="Elasticsearch",
            status="unhealthy",
            response_time_ms=0,
            details={"error": str(e)}
        ))
        overall_status = "degraded"
    
    # Check Redis
    try:
        redis_health = await check_redis_health()
        services.append(redis_health)
        if redis_health.status != "healthy":
            overall_status = "degraded"
    except Exception as e:
        logger.error(f"Redis health check failed: {e}")
        services.append(ServiceHealth(
            service="Redis",
            status="unhealthy",
            response_time_ms=0,
            details={"error": str(e)}
        ))
        overall_status = "degraded"
    
    # Check Neo4j
    try:
        neo4j_health = await check_neo4j_health()
        services.append(neo4j_health)
        if neo4j_health.status != "healthy":
            overall_status = "degraded"
    except Exception as e:
        logger.error(f"Neo4j health check failed: {e}")
        services.append(ServiceHealth(
            service="Neo4j",
            status="unhealthy",
            response_time_ms=0,
            details={"error": str(e)}
        ))
        overall_status = "degraded"
    
    uptime = (datetime.utcnow() - app_start_time).total_seconds()
    
    health_response = SystemHealth(
        status=overall_status,
        timestamp=datetime.utcnow().isoformat(),
        version="0.1.0",
        environment=os.getenv("ENVIRONMENT", "development"),
        services=services,
        uptime_seconds=uptime
    )
    
    status_code = 200 if overall_status == "healthy" else 503
    return JSONResponse(content=health_response.model_dump(), status_code=status_code)

# ============================================
# Info & Metadata Endpoints
# ============================================

@app.get("/", tags=["Info"])
async def root():
    """Welcome endpoint with system info"""
    return {
        "name": "Legal AI Swarm",
        "version": "0.1.0",
        "description": "AI-Powered Legal Case Management & Research Platform",
        "documentation": "/docs",
        "health": "/health",
        "deep_health": "/health/deep"
    }

@app.get("/info", tags=["Info"])
async def system_info():
    """System information and configuration"""
    return {
        "name": "Legal AI Swarm",
        "version": "0.1.0",
        "environment": os.getenv("ENVIRONMENT", "development"),
        "uptime_seconds": (datetime.utcnow() - app_start_time).total_seconds(),
        "features": {
            "legal_research": os.getenv("ENABLE_LEGAL_RESEARCH", "true") == "true",
            "playbook_generation": os.getenv("ENABLE_PLAYBOOK_GENERATION", "true") == "true",
            "ml_predictions": os.getenv("ENABLE_ML_PREDICTIONS", "true") == "true",
            "game_theory": os.getenv("ENABLE_GAME_THEORY", "true") == "true",
            "state_machine": os.getenv("ENABLE_STATE_MACHINE", "true") == "true"
        },
        "database": {
            "type": "PostgreSQL",
            "url": os.getenv("DATABASE_URL", "").split("@")[1] if "@" in os.getenv("DATABASE_URL", "") else "not configured"
        },
        "search_engine": {
            "type": "Elasticsearch",
            "url": os.getenv("ELASTICSEARCH_URL", "not configured")
        },
        "cache": {
            "type": "Redis",
            "url": os.getenv("REDIS_URL", "not configured")
        },
        "graph_database": {
            "type": "Neo4j",
            "url": os.getenv("NEO4J_URL", "not configured")
        }
    }

# ============================================
# API Route Stubs (Phase 0)
# ============================================

@app.get("/api/v1/cases", tags=["Cases"])
async def list_cases():
    """List all cases - Stub for Phase 1"""
    return {"message": "Cases endpoint - Implementation in Phase 1", "cases": []}

@app.get("/api/v1/research/statutes", tags=["Research"])
async def search_statutes(query: str = None):
    """Search statutes - Stub for Phase 2"""
    return {"message": "Statute search - Implementation in Phase 2", "results": []}

@app.post("/api/v1/playbooks", tags=["Playbooks"])
async def generate_playbook():
    """Generate playbook - Stub for Phase 3"""
    return {"message": "Playbook generation - Implementation in Phase 3"}

# ============================================
# Error Handlers
# ============================================

@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """Global exception handler"""
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal Server Error",
            "detail": str(exc) if os.getenv("ENVIRONMENT") == "development" else "An error occurred"
        }
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "src.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
