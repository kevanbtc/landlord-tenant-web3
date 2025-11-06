#!/usr/bin/env python3
"""
BEST CASE SCENARIO EXECUTOR
Phase 1: Infrastructure Deployment & Verification
"""

import subprocess
import time
import asyncio
import json
from datetime import datetime
import sys

class BestCaseExecutor:
    def __init__(self):
        self.start_time = datetime.now()
        self.stages_completed = []
        self.errors = []
        
    def log(self, message: str, level: str = "INFO"):
        """Log with timestamp"""
        timestamp = datetime.now().strftime("%H:%M:%S")
        prefix = {
            "INFO": "ℹ️ ",
            "SUCCESS": "✅",
            "ERROR": "❌",
            "WARNING": "⚠️ ",
            "STEP": "🔄"
        }.get(level, "📝")
        print(f"[{timestamp}] {prefix} {message}")
    
    def run_command(self, command: str, description: str = "") -> bool:
        """Run shell command and return success status"""
        if description:
            self.log(description, "STEP")
        
        try:
            result = subprocess.run(
                command,
                shell=True,
                capture_output=True,
                text=True,
                timeout=120
            )
            
            if result.returncode == 0:
                self.log(f"Success: {description or command}", "SUCCESS")
                return True
            else:
                error_msg = f"Command failed: {command}\nError: {result.stderr}"
                self.log(error_msg, "ERROR")
                self.errors.append(error_msg)
                return False
        except subprocess.TimeoutExpired:
            error_msg = f"Command timeout: {command}"
            self.log(error_msg, "ERROR")
            self.errors.append(error_msg)
            return False
        except Exception as e:
            error_msg = f"Command error: {str(e)}"
            self.log(error_msg, "ERROR")
            self.errors.append(error_msg)
            return False
    
    def check_service_status(self, service_name: str) -> bool:
        """Check if Docker service is healthy"""
        command = f"docker ps --filter 'name={service_name}' --format '{{{{.Status}}}}'"
        result = subprocess.run(command, shell=True, capture_output=True, text=True)
        status = result.stdout.strip()
        
        if "Up" in status:
            self.log(f"{service_name}: {status}", "SUCCESS")
            return True
        else:
            self.log(f"{service_name}: Not running or unhealthy", "WARNING")
            return False
    
    async def verify_api_health(self) -> bool:
        """Verify API is responding"""
        import urllib.request
        import urllib.error
        
        max_retries = 10
        retry_delay = 3
        
        for attempt in range(max_retries):
            try:
                response = urllib.request.urlopen('http://localhost:8000/health', timeout=5)
                if response.status == 200:
                    self.log("API health check passed", "SUCCESS")
                    return True
            except urllib.error.URLError:
                self.log(f"API not responding (attempt {attempt+1}/{max_retries})", "WARNING")
                if attempt < max_retries - 1:
                    await asyncio.sleep(retry_delay)
                continue
            except Exception as e:
                self.log(f"Health check error: {str(e)}", "ERROR")
        
        self.log("API failed to respond after retries", "ERROR")
        return False
    
    def stage_1_deploy_infrastructure(self) -> bool:
        """Stage 1: Deploy infrastructure"""
        self.log("=" * 60, "STEP")
        self.log("STAGE 1: INFRASTRUCTURE DEPLOYMENT", "STEP")
        self.log("=" * 60, "STEP")
        
        stage_start = time.time()
        
        # Navigate to project
        self.log("Navigating to project directory", "INFO")
        project_dir = r"C:\Users\Kevan\Desktop\legal-ai-swarm"
        
        # Deploy
        self.run_command(
            f"cd {project_dir} && docker-compose up -d",
            "Deploying Docker Compose services..."
        )
        
        # Wait for startup
        self.log("Waiting 30 seconds for services to start...", "INFO")
        time.sleep(30)
        
        # Check all services
        services = [
            "legal-ai-api",
            "legal-ai-postgres",
            "legal-ai-elasticsearch",
            "legal-ai-redis",
            "legal-ai-neo4j",
            "legal-ai-pgadmin"
        ]
        
        all_healthy = True
        for service in services:
            if not self.check_service_status(service):
                all_healthy = False
        
        if all_healthy:
            self.log("All services deployed successfully!", "SUCCESS")
        else:
            self.log("Some services failed to start", "WARNING")
        
        stage_duration = time.time() - stage_start
        self.stages_completed.append(("Stage 1: Deploy", stage_duration, all_healthy))
        
        return all_healthy
    
    def stage_2_verify_services(self) -> bool:
        """Stage 2: Verify services"""
        self.log("=" * 60, "STEP")
        self.log("STAGE 2: SERVICE VERIFICATION", "STEP")
        self.log("=" * 60, "STEP")
        
        stage_start = time.time()
        
        # List containers
        self.log("Getting container status...", "INFO")
        self.run_command("docker-compose ps", "Container status")
        
        # Check logs
        self.log("Checking service logs...", "INFO")
        self.run_command("docker-compose logs --tail=20", "Recent logs")
        
        stage_duration = time.time() - stage_start
        self.stages_completed.append(("Stage 2: Verify", stage_duration, True))
        
        return True
    
    async def stage_3_health_checks(self) -> bool:
        """Stage 3: API health checks"""
        self.log("=" * 60, "STEP")
        self.log("STAGE 3: HEALTH CHECKS", "STEP")
        self.log("=" * 60, "STEP")
        
        stage_start = time.time()
        
        # Quick health check
        self.log("Quick health check...", "INFO")
        success = await self.verify_api_health()
        
        if success:
            # Deep health check
            self.log("Deep health check...", "INFO")
            self.run_command(
                "curl http://localhost:8000/health/deep",
                "Deep diagnostic"
            )
        
        stage_duration = time.time() - stage_start
        self.stages_completed.append(("Stage 3: Health Checks", stage_duration, success))
        
        return success
    
    def stage_4_api_documentation(self) -> bool:
        """Stage 4: API Documentation"""
        self.log("=" * 60, "STEP")
        self.log("STAGE 4: API DOCUMENTATION", "STEP")
        self.log("=" * 60, "STEP")
        
        self.log("API documentation available at:", "SUCCESS")
        self.log("  👉 http://localhost:8000/docs", "SUCCESS")
        self.log("  👉 http://localhost:8000/redoc", "SUCCESS")
        
        self.log("Database admin interface:", "INFO")
        self.log("  👉 http://localhost:5050 (pgAdmin)", "INFO")
        
        self.log("Infrastructure dashboards:", "INFO")
        self.log("  👉 http://localhost:9200 (Elasticsearch)", "INFO")
        self.log("  👉 http://localhost:7474 (Neo4j Browser)", "INFO")
        
        return True
    
    def print_summary(self):
        """Print execution summary"""
        self.log("\n" + "=" * 60, "STEP")
        self.log("EXECUTION SUMMARY", "STEP")
        self.log("=" * 60, "STEP")
        
        total_duration = (datetime.now() - self.start_time).total_seconds()
        
        print("\n📊 STAGES COMPLETED:")
        for stage_name, duration, success in self.stages_completed:
            status = "✅" if success else "❌"
            print(f"  {status} {stage_name}: {duration:.1f}s")
        
        print(f"\n⏱️  Total Time: {total_duration:.1f} seconds ({total_duration/60:.1f} minutes)")
        
        if self.errors:
            print(f"\n⚠️  ERRORS ({len(self.errors)}):")
            for error in self.errors:
                print(f"  ❌ {error}")
        
        print("\n" + "=" * 60)
        if not self.errors:
            self.log("✅ BEST CASE SCENARIO EXECUTED SUCCESSFULLY!", "SUCCESS")
        else:
            self.log("⚠️  Some issues encountered - review above", "WARNING")
        print("=" * 60)
    
    async def execute(self):
        """Execute complete best case scenario"""
        self.log("\n" + "🚀 " * 15)
        self.log("BEST CASE SCENARIO BUILD EXECUTOR", "STEP")
        self.log("Phase 1: Infrastructure Deployment", "STEP")
        self.log("🚀 " * 15 + "\n")
        
        # Stage 1: Deploy
        if not self.stage_1_deploy_infrastructure():
            self.log("Stage 1 failed - cannot continue", "ERROR")
            self.print_summary()
            return False
        
        # Stage 2: Verify
        if not self.stage_2_verify_services():
            self.log("Stage 2 failed", "WARNING")
        
        # Stage 3: Health checks
        if not await self.stage_3_health_checks():
            self.log("Stage 3 failed", "WARNING")
        
        # Stage 4: Documentation
        self.stage_4_api_documentation()
        
        self.print_summary()
        
        return True


async def main():
    """Main entry point"""
    executor = BestCaseExecutor()
    await executor.execute()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n\n❌ Execution interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n\n❌ Fatal error: {str(e)}")
        sys.exit(1)
