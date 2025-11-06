/**
 * LEGAL AI SWARM - SYSTEM DIAGNOSTICS ENGINE
 * Comprehensive system health check, metrics, and performance analysis
 * 
 * Features:
 * - File system analysis (structure, size, code metrics)
 * - Dependencies validation
 * - Configuration verification
 * - Performance metrics
 * - Docker status
 * - Database schema validation
 * - API endpoint inventory
 * - Security audit (basic)
 * - Generated reports (JSON, HTML, Markdown)
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class SystemDiagnostics {
  constructor(projectRoot = '.') {
    this.projectRoot = projectRoot;
    this.diagnostics = {
      timestamp: new Date().toISOString(),
      projectRoot: projectRoot,
      results: {},
      summary: {},
      errors: [],
      warnings: []
    };
  }

  /**
   * Run complete system diagnosis
   */
  async runFullDiagnostics() {
    console.log('🔍 Starting comprehensive system diagnostics...\n');

    try {
      this.analyzeFileStructure();
      this.analyzeCodeMetrics();
      this.validateDependencies();
      this.checkConfigurations();
      this.analyzeDockerSetup();
      this.checkDatabaseSchema();
      this.inventoryAPIEndpoints();
      this.performSecurityAudit();
      this.generatePerformanceReport();
      this.generateSummary();

      console.log('\n✅ System diagnostics completed successfully!\n');
      return this.diagnostics;
    } catch (error) {
      this.diagnostics.errors.push(`Fatal error: ${error.message}`);
      console.error('\n❌ Error during diagnostics:', error.message);
      return this.diagnostics;
    }
  }

  /**
   * Analyze project file structure
   */
  analyzeFileStructure() {
    console.log('📁 Analyzing file structure...');
    
    const structure = {
      directories: [],
      files: {
        total: 0,
        byType: {},
        bySize: {}
      },
      largestFiles: []
    };

    try {
      const walkDir = (dir) => {
        const items = fs.readdirSync(dir);
        items.forEach(item => {
          const fullPath = path.join(dir, item);
          const stat = fs.statSync(fullPath);
          const relativePath = path.relative(this.projectRoot, fullPath);

          if (stat.isDirectory() && !item.startsWith('.')) {
            structure.directories.push(relativePath);
            walkDir(fullPath);
          } else if (stat.isFile()) {
            structure.files.total++;
            const ext = path.extname(item) || 'none';
            structure.files.byType[ext] = (structure.files.byType[ext] || 0) + 1;
            structure.files.bySize[relativePath] = stat.size;
            structure.largestFiles.push({ path: relativePath, size: stat.size });
          }
        });
      };

      walkDir(this.projectRoot);

      // Top 10 largest files
      structure.largestFiles.sort((a, b) => b.size - a.size);
      structure.largestFiles = structure.largestFiles.slice(0, 10);

      this.diagnostics.results.fileStructure = structure;
      console.log(`  ✓ Directories: ${structure.directories.length}`);
      console.log(`  ✓ Files: ${structure.files.total}`);
      console.log(`  ✓ File types: ${Object.keys(structure.files.byType).join(', ')}`);
    } catch (error) {
      this.diagnostics.errors.push(`File structure analysis failed: ${error.message}`);
    }
  }

  /**
   * Analyze code metrics
   */
  analyzeCodeMetrics() {
    console.log('📊 Analyzing code metrics...');

    const metrics = {
      totalLines: 0,
      files: {},
      byLanguage: {},
      complexity: {
        highlyComplexFiles: [],
        averageFileSize: 0
      }
    };

    try {
      const codeExtensions = ['.js', '.py', '.ts', '.java', '.go', '.rs'];
      
      const walkDir = (dir) => {
        const items = fs.readdirSync(dir);
        items.forEach(item => {
          const fullPath = path.join(dir, item);
          const stat = fs.statSync(fullPath);
          const relativePath = path.relative(this.projectRoot, fullPath);

          if (stat.isDirectory() && !item.startsWith('.')) {
            walkDir(fullPath);
          } else if (codeExtensions.includes(path.extname(item))) {
            const content = fs.readFileSync(fullPath, 'utf8');
            const lines = content.split('\n').length;
            const functions = (content.match(/function|class|def|fn/g) || []).length;
            const complexity = (content.match(/if|for|while|switch|catch/g) || []).length;

            const ext = path.extname(item);
            metrics.byLanguage[ext] = (metrics.byLanguage[ext] || 0) + 1;
            metrics.totalLines += lines;
            metrics.files[relativePath] = {
              lines,
              functions,
              complexity,
              language: ext
            };

            if (complexity > 50) {
              metrics.complexity.highlyComplexFiles.push({
                path: relativePath,
                complexity,
                lines
              });
            }
          }
        });
      };

      walkDir(this.projectRoot);

      const fileCount = Object.keys(metrics.files).length;
      metrics.complexity.averageFileSize = fileCount > 0 
        ? Math.round(metrics.totalLines / fileCount)
        : 0;

      metrics.complexity.highlyComplexFiles.sort((a, b) => b.complexity - a.complexity);

      this.diagnostics.results.codeMetrics = metrics;
      console.log(`  ✓ Total lines of code: ${metrics.totalLines}`);
      console.log(`  ✓ Code files: ${fileCount}`);
      console.log(`  ✓ Languages: ${Object.entries(metrics.byLanguage).map(([k, v]) => `${k}: ${v}`).join(', ')}`);
      console.log(`  ✓ Average file size: ${metrics.complexity.averageFileSize} lines`);
    } catch (error) {
      this.diagnostics.errors.push(`Code metrics analysis failed: ${error.message}`);
    }
  }

  /**
   * Validate project dependencies
   */
  validateDependencies() {
    console.log('📦 Validating dependencies...');

    const deps = {
      npmPackages: {},
      pythonPackages: {},
      systemDependencies: {},
      issues: []
    };

    try {
      // Check package.json
      const packageJsonPath = path.join(this.projectRoot, 'package.json');
      if (fs.existsSync(packageJsonPath)) {
        const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
        deps.npmPackages = {
          dependencies: packageJson.dependencies || {},
          devDependencies: packageJson.devDependencies || {},
          count: Object.keys(packageJson.dependencies || {}).length
        };
      }

      // Check requirements.txt
      const requirementsPath = path.join(this.projectRoot, 'requirements.txt');
      if (fs.existsSync(requirementsPath)) {
        const content = fs.readFileSync(requirementsPath, 'utf8');
        deps.pythonPackages.list = content.split('\n').filter(l => l.trim() && !l.startsWith('#'));
        deps.pythonPackages.count = deps.pythonPackages.list.length;
      }

      // Check common system dependencies
      const systemDeps = ['node', 'npm', 'python', 'git', 'docker', 'docker-compose'];
      systemDeps.forEach(dep => {
        try {
          const cmd = process.platform === 'win32' 
            ? `where ${dep}` 
            : `which ${dep}`;
          execSync(cmd, { stdio: 'pipe' });
          deps.systemDependencies[dep] = { installed: true };
        } catch {
          deps.systemDependencies[dep] = { installed: false };
          deps.issues.push(`System dependency missing: ${dep}`);
        }
      });

      this.diagnostics.results.dependencies = deps;
      console.log(`  ✓ NPM packages: ${deps.npmPackages.count || 0}`);
      console.log(`  ✓ Python packages: ${deps.pythonPackages.count || 0}`);
      console.log(`  ✓ System dependencies: ${Object.values(deps.systemDependencies).filter(d => d.installed).length}/6`);
      
      if (deps.issues.length > 0) {
        deps.issues.forEach(issue => this.diagnostics.warnings.push(issue));
      }
    } catch (error) {
      this.diagnostics.errors.push(`Dependencies validation failed: ${error.message}`);
    }
  }

  /**
   * Check configuration files
   */
  checkConfigurations() {
    console.log('⚙️  Checking configurations...');

    const configs = {
      files: {},
      status: {},
      issues: []
    };

    try {
      const configFiles = [
        { name: '.env', required: false },
        { name: '.env.example', required: false },
        { name: 'docker-compose.yml', required: true },
        { name: 'Dockerfile', required: false },
        { name: 'tsconfig.json', required: false },
        { name: '.eslintrc.json', required: false },
        { name: 'jest.config.js', required: false }
      ];

      configFiles.forEach(file => {
        const filePath = path.join(this.projectRoot, file.name);
        const exists = fs.existsSync(filePath);
        configs.status[file.name] = { 
          exists, 
          required: file.required,
          path: exists ? filePath : null 
        };

        if (file.required && !exists) {
          configs.issues.push(`Required config missing: ${file.name}`);
        }

        if (exists) {
          const content = fs.readFileSync(filePath, 'utf8');
          configs.files[file.name] = {
            size: content.length,
            lines: content.split('\n').length,
            valid: this.validateConfigFile(file.name, content)
          };
        }
      });

      this.diagnostics.results.configurations = configs;
      console.log(`  ✓ Config files found: ${Object.values(configs.status).filter(s => s.exists).length}`);
      console.log(`  ✓ Required files: ${Object.values(configs.status).filter(s => s.required && s.exists).length}/${Object.values(configs.status).filter(s => s.required).length}`);

      if (configs.issues.length > 0) {
        configs.issues.forEach(issue => this.diagnostics.warnings.push(issue));
      }
    } catch (error) {
      this.diagnostics.errors.push(`Configuration check failed: ${error.message}`);
    }
  }

  /**
   * Validate individual config file
   */
  validateConfigFile(filename, content) {
    try {
      if (filename.endsWith('.json')) {
        JSON.parse(content);
        return true;
      } else if (filename.endsWith('.yml') || filename.endsWith('.yaml')) {
        // Basic YAML validation (checks for basic structure)
        return content.includes(':') || content.length === 0;
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Analyze Docker setup
   */
  analyzeDockerSetup() {
    console.log('🐳 Analyzing Docker setup...');

    const docker = {
      status: { available: false, running: false },
      containers: [],
      images: [],
      composeFile: null,
      issues: []
    };

    try {
      // Check Docker availability
      try {
        execSync('docker --version', { stdio: 'pipe' });
        docker.status.available = true;
      } catch {
        docker.issues.push('Docker not available');
      }

      // Check docker-compose
      const composePath = path.join(this.projectRoot, 'docker-compose.yml');
      if (fs.existsSync(composePath)) {
        const content = fs.readFileSync(composePath, 'utf8');
        docker.composeFile = {
          path: composePath,
          services: (content.match(/^\s{2}[a-z0-9_]+:/gm) || []).length,
          size: content.length,
          valid: this.validateConfigFile('docker-compose.yml', content)
        };
      } else {
        docker.issues.push('docker-compose.yml not found');
      }

      this.diagnostics.results.docker = docker;
      console.log(`  ✓ Docker available: ${docker.status.available ? 'Yes' : 'No'}`);
      if (docker.composeFile) {
        console.log(`  ✓ Docker services configured: ${docker.composeFile.services}`);
      }
    } catch (error) {
      this.diagnostics.errors.push(`Docker analysis failed: ${error.message}`);
    }
  }

  /**
   * Check database schema
   */
  checkDatabaseSchema() {
    console.log('🗄️  Checking database schema...');

    const database = {
      migrationFiles: [],
      schemaDefinitions: [],
      tables: 0,
      status: 'Not initialized'
    };

    try {
      // Look for migration files
      const migrationsPath = path.join(this.projectRoot, 'migrations');
      if (fs.existsSync(migrationsPath)) {
        database.migrationFiles = fs.readdirSync(migrationsPath)
          .filter(f => f.endsWith('.sql'))
          .map(f => ({ name: f, path: path.join(migrationsPath, f) }));
      }

      // Look for schema definitions
      const schemaPath = path.join(this.projectRoot, 'schema');
      if (fs.existsSync(schemaPath)) {
        database.schemaDefinitions = fs.readdirSync(schemaPath)
          .filter(f => f.endsWith('.sql'))
          .map(f => ({ name: f, path: path.join(schemaPath, f) }));
      }

      // Count table definitions
      const allSchemaFiles = [
        ...database.migrationFiles,
        ...database.schemaDefinitions
      ];

      allSchemaFiles.forEach(file => {
        try {
          const content = fs.readFileSync(file.path, 'utf8');
          database.tables += (content.match(/CREATE TABLE/gi) || []).length;
        } catch (e) {
          // Skip unreadable files
        }
      });

      database.status = database.tables > 0 ? 'Schema defined' : 'Not initialized';

      this.diagnostics.results.database = database;
      console.log(`  ✓ Migration files: ${database.migrationFiles.length}`);
      console.log(`  ✓ Schema definitions: ${database.schemaDefinitions.length}`);
      console.log(`  ✓ Tables defined: ${database.tables}`);
    } catch (error) {
      this.diagnostics.errors.push(`Database schema check failed: ${error.message}`);
    }
  }

  /**
   * Inventory API endpoints
   */
  inventoryAPIEndpoints() {
    console.log('🔌 Inventorying API endpoints...');

    const api = {
      files: [],
      endpoints: [],
      routes: {}
    };

    try {
      // Look for API/route files
      const routePatterns = ['router', 'route', 'api', 'endpoint'];
      
      const walkDir = (dir) => {
        const items = fs.readdirSync(dir);
        items.forEach(item => {
          const fullPath = path.join(dir, item);
          const stat = fs.statSync(fullPath);
          const relativePath = path.relative(this.projectRoot, fullPath);

          if (stat.isDirectory() && !item.startsWith('.')) {
            walkDir(fullPath);
          } else if ((item.endsWith('.js') || item.endsWith('.py')) && 
                     routePatterns.some(p => item.includes(p))) {
            api.files.push(relativePath);

            // Extract endpoints from file
            const content = fs.readFileSync(fullPath, 'utf8');
            const routes = this.extractRoutes(content);
            api.routes[relativePath] = routes;
            api.endpoints.push(...routes);
          }
        });
      };

      walkDir(this.projectRoot);

      this.diagnostics.results.api = api;
      console.log(`  ✓ Route files: ${api.files.length}`);
      console.log(`  ✓ Endpoints found: ${api.endpoints.length}`);
    } catch (error) {
      this.diagnostics.errors.push(`API inventory failed: ${error.message}`);
    }
  }

  /**
   * Extract routes from file
   */
  extractRoutes(content) {
    const routes = [];
    
    // JavaScript Express patterns
    const jsPatterns = [
      /(?:app|router)\.(get|post|put|delete|patch)\s*\(\s*['"`]([^'"`]+)[`'"]?\s*,/gi,
      /\@(?:Get|Post|Put|Delete|Patch)\s*\(\s*['"`]([^'"`]+)[`'"]?\s*\)/gi
    ];

    // Python Flask/FastAPI patterns
    const pyPatterns = [
      /\@(?:app|router)\.(?:get|post|put|delete|patch)\s*\(\s*['"`]([^'"`]+)[`'"]?\s*\)/gi,
      /\@(?:app|router)\.route\s*\(\s*['"`]([^'"`]+)[`'"]?\s*,\s*methods=\[['"`]([A-Z]+)[`'"]\]\s*\)/gi
    ];

    const patterns = [...jsPatterns, ...pyPatterns];
    patterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(content)) !== null) {
        const method = match[1] ? match[1].toUpperCase() : 'GET';
        const path = match[2] || match[1];
        if (path && !path.startsWith('undefined')) {
          routes.push({ method, path });
        }
      }
    });

    return routes;
  }

  /**
   * Perform security audit
   */
  performSecurityAudit() {
    console.log('🔐 Performing security audit...');

    const security = {
      issues: [],
      warnings: [],
      score: 100
    };

    try {
      const securityChecks = [
        {
          name: '.env in git',
          check: () => !fs.existsSync(path.join(this.projectRoot, '.env')),
          severity: 'critical'
        },
        {
          name: 'Secrets in code',
          check: () => this.checkForSecrets(),
          severity: 'critical'
        },
        {
          name: '.gitignore exists',
          check: () => fs.existsSync(path.join(this.projectRoot, '.gitignore')),
          severity: 'high'
        },
        {
          name: 'Dependencies updated',
          check: () => this.checkDependencyAge(),
          severity: 'medium'
        }
      ];

      securityChecks.forEach(check => {
        try {
          const passed = check.check();
          if (!passed) {
            security[check.severity === 'critical' ? 'issues' : 'warnings'].push(check.name);
            security.score -= (check.severity === 'critical' ? 20 : 10);
          }
        } catch (e) {
          // Skip checks that error
        }
      });

      security.score = Math.max(0, security.score);

      this.diagnostics.results.security = security;
      console.log(`  ✓ Security issues: ${security.issues.length}`);
      console.log(`  ✓ Security warnings: ${security.warnings.length}`);
      console.log(`  ✓ Security score: ${security.score}/100`);
    } catch (error) {
      this.diagnostics.errors.push(`Security audit failed: ${error.message}`);
    }
  }

  /**
   * Check for secrets in code
   */
  checkForSecrets() {
    const secretPatterns = [
      /api[_-]?key|apikey/i,
      /password|passwd/i,
      /token|secret/i,
      /aws[_-]?secret/i,
      /private[_-]?key/i
    ];

    try {
      const walkDir = (dir) => {
        const items = fs.readdirSync(dir);
        items.forEach(item => {
          const fullPath = path.join(dir, item);
          const stat = fs.statSync(fullPath);

          if (stat.isDirectory() && !item.startsWith('.')) {
            walkDir(fullPath);
          } else if ((item.endsWith('.js') || item.endsWith('.py')) && !item.includes('node_modules')) {
            const content = fs.readFileSync(fullPath, 'utf8');
            secretPatterns.forEach(pattern => {
              if (pattern.test(content)) {
                this.diagnostics.warnings.push(`Possible secret exposure in ${item}`);
              }
            });
          }
        });
      };

      walkDir(this.projectRoot);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check dependency age
   */
  checkDependencyAge() {
    try {
      const packageJsonPath = path.join(this.projectRoot, 'package.json');
      if (fs.existsSync(packageJsonPath)) {
        const stat = fs.statSync(packageJsonPath);
        const age = Date.now() - stat.mtimeMs;
        const daysSinceUpdate = Math.floor(age / (1000 * 60 * 60 * 24));
        return daysSinceUpdate < 90; // Less than 90 days old
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Generate performance report
   */
  generatePerformanceReport() {
    console.log('⚡ Generating performance report...');

    const performance = {
      buildSize: this.estimateBuildSize(),
      memorySuggestion: this.getSuggestedMemory(),
      scalability: this.assessScalability(),
      recommendations: []
    };

    // Add recommendations based on analysis
    const metrics = this.diagnostics.results.codeMetrics || {};
    if (metrics.totalLines > 50000) {
      performance.recommendations.push('Code base is large - consider modularization');
    }

    const complexity = metrics.complexity || {};
    if (complexity.highlyComplexFiles && complexity.highlyComplexFiles.length > 10) {
      performance.recommendations.push('Multiple highly complex files - refactoring recommended');
    }

    this.diagnostics.results.performance = performance;
    console.log(`  ✓ Estimated build size: ${performance.buildSize}`);
    console.log(`  ✓ Recommended memory: ${performance.memorySuggestion}`);
    console.log(`  ✓ Scalability: ${performance.scalability}`);
  }

  /**
   * Estimate build size
   */
  estimateBuildSize() {
    try {
      const distPath = path.join(this.projectRoot, 'dist');
      if (fs.existsSync(distPath)) {
        let totalSize = 0;
        const walkDir = (dir) => {
          fs.readdirSync(dir).forEach(item => {
            const fullPath = path.join(dir, item);
            const stat = fs.statSync(fullPath);
            if (stat.isDirectory()) {
              walkDir(fullPath);
            } else {
              totalSize += stat.size;
            }
          });
        };
        walkDir(distPath);
        return this.formatBytes(totalSize);
      }
      return 'Not built';
    } catch {
      return 'Unknown';
    }
  }

  /**
   * Get suggested memory
   */
  getSuggestedMemory() {
    const metrics = this.diagnostics.results.codeMetrics || {};
    const lines = metrics.totalLines || 0;
    
    if (lines < 10000) return '512MB';
    if (lines < 50000) return '1GB';
    if (lines < 100000) return '2GB';
    return '4GB+';
  }

  /**
   * Assess scalability
   */
  assessScalability() {
    const metrics = this.diagnostics.results.codeMetrics || {};
    const fileCount = Object.keys(metrics.files || {}).length;
    const lines = metrics.totalLines || 0;

    if (fileCount < 20 || lines < 5000) return 'Proof of Concept';
    if (fileCount < 100 || lines < 50000) return 'Small Project';
    if (fileCount < 500 || lines < 150000) return 'Medium Project';
    return 'Large/Enterprise Scale';
  }

  /**
   * Format bytes to human readable
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  /**
   * Generate summary
   */
  generateSummary() {
    console.log('📝 Generating summary...');

    const summary = {
      projectHealth: 'Healthy',
      criticality: 'None',
      status: 'Operational',
      nextSteps: []
    };

    // Determine project health
    if (this.diagnostics.errors.length > 5) {
      summary.projectHealth = 'Critical';
      summary.criticality = `${this.diagnostics.errors.length} errors found`;
    } else if (this.diagnostics.errors.length > 0) {
      summary.projectHealth = 'Needs Attention';
    } else if (this.diagnostics.warnings.length > 3) {
      summary.projectHealth = 'Good';
    }

    // Add next steps
    if (this.diagnostics.warnings.length > 0) {
      summary.nextSteps.push('Address warnings');
    }
    if (!this.diagnostics.results.docker?.composeFile) {
      summary.nextSteps.push('Set up Docker Compose');
    }
    if (this.diagnostics.results.dependencies?.issues.length > 0) {
      summary.nextSteps.push('Install missing dependencies');
    }

    this.diagnostics.summary = summary;
    console.log(`  ✓ Project health: ${summary.projectHealth}`);
  }

  /**
   * Export diagnostics to JSON
   */
  exportJSON(filename = 'diagnostics.json') {
    const filepath = path.join(this.projectRoot, filename);
    fs.writeFileSync(filepath, JSON.stringify(this.diagnostics, null, 2));
    return filepath;
  }

  /**
   * Generate HTML report
   */
  generateHTMLReport(filename = 'diagnostics-report.html') {
    const filepath = path.join(this.projectRoot, filename);
    const html = this.buildHTMLReport();
    fs.writeFileSync(filepath, html);
    return filepath;
  }

  /**
   * Build HTML report
   */
  buildHTMLReport() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>System Diagnostics Report</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
        }
        .header {
            background: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            margin-bottom: 20px;
        }
        h1 {
            color: #333;
            margin-bottom: 10px;
        }
        .timestamp {
            color: #666;
            font-size: 12px;
        }
        .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-top: 20px;
        }
        .card {
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            margin-bottom: 20px;
        }
        .card h2 {
            color: #333;
            font-size: 18px;
            margin-bottom: 15px;
            border-bottom: 2px solid #667eea;
            padding-bottom: 10px;
        }
        .metric {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 8px 0;
            border-bottom: 1px solid #eee;
        }
        .metric:last-child {
            border-bottom: none;
        }
        .metric-label {
            color: #666;
        }
        .metric-value {
            color: #333;
            font-weight: 600;
        }
        .status-healthy { color: #10b981; }
        .status-warning { color: #f59e0b; }
        .status-critical { color: #ef4444; }
        .bar {
            width: 100%;
            height: 20px;
            background: #eee;
            border-radius: 4px;
            overflow: hidden;
            margin-top: 5px;
        }
        .bar-fill {
            height: 100%;
            background: linear-gradient(90deg, #667eea, #764ba2);
            border-radius: 4px;
        }
        .list {
            list-style: none;
        }
        .list-item {
            padding: 8px 0;
            padding-left: 20px;
            position: relative;
        }
        .list-item:before {
            content: "✓";
            position: absolute;
            left: 0;
            color: #10b981;
        }
        .error-item {
            color: #ef4444;
        }
        .error-item:before {
            content: "✗";
            color: #ef4444;
        }
        .warning-item {
            color: #f59e0b;
        }
        .warning-item:before {
            content: "⚠";
            color: #f59e0b;
        }
        footer {
            text-align: center;
            color: white;
            margin-top: 40px;
            padding: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🔍 Legal AI Swarm - System Diagnostics Report</h1>
            <p class="timestamp">Generated: ${new Date().toLocaleString()}</p>
            <p class="timestamp">Project: ${this.diagnostics.projectRoot}</p>
        </div>

        <div class="summary-grid">
            <div class="card">
                <h2>📊 Summary</h2>
                <div class="metric">
                    <span class="metric-label">Project Health</span>
                    <span class="metric-value status-${this.diagnostics.summary.projectHealth === 'Healthy' ? 'healthy' : (this.diagnostics.summary.projectHealth === 'Good' ? 'warning' : 'critical')}">
                        ${this.diagnostics.summary.projectHealth}
                    </span>
                </div>
                <div class="metric">
                    <span class="metric-label">Errors</span>
                    <span class="metric-value">${this.diagnostics.errors.length}</span>
                </div>
                <div class="metric">
                    <span class="metric-label">Warnings</span>
                    <span class="metric-value">${this.diagnostics.warnings.length}</span>
                </div>
                <div class="metric">
                    <span class="metric-label">Status</span>
                    <span class="metric-value status-healthy">${this.diagnostics.summary.status}</span>
                </div>
            </div>

            <div class="card">
                <h2>📁 Code Metrics</h2>
                <div class="metric">
                    <span class="metric-label">Total Lines</span>
                    <span class="metric-value">${this.diagnostics.results.codeMetrics?.totalLines || 0}</span>
                </div>
                <div class="metric">
                    <span class="metric-label">Code Files</span>
                    <span class="metric-value">${Object.keys(this.diagnostics.results.codeMetrics?.files || {}).length}</span>
                </div>
                <div class="metric">
                    <span class="metric-label">Avg File Size</span>
                    <span class="metric-value">${this.diagnostics.results.codeMetrics?.complexity?.averageFileSize || 0} lines</span>
                </div>
                <div class="metric">
                    <span class="metric-label">Complex Files</span>
                    <span class="metric-value">${this.diagnostics.results.codeMetrics?.complexity?.highlyComplexFiles?.length || 0}</span>
                </div>
            </div>

            <div class="card">
                <h2>🔐 Security</h2>
                <div class="metric">
                    <span class="metric-label">Security Score</span>
                    <span class="metric-value">${this.diagnostics.results.security?.score || 'N/A'}/100</span>
                </div>
                <div class="bar">
                    <div class="bar-fill" style="width: ${this.diagnostics.results.security?.score || 0}%"></div>
                </div>
                <div class="metric" style="margin-top: 10px;">
                    <span class="metric-label">Issues</span>
                    <span class="metric-value">${this.diagnostics.results.security?.issues?.length || 0}</span>
                </div>
                <div class="metric">
                    <span class="metric-label">Warnings</span>
                    <span class="metric-value">${this.diagnostics.results.security?.warnings?.length || 0}</span>
                </div>
            </div>
        </div>

        <div class="card">
            <h2>🔌 API Endpoints</h2>
            <div class="metric">
                <span class="metric-label">Total Endpoints</span>
                <span class="metric-value">${this.diagnostics.results.api?.endpoints?.length || 0}</span>
            </div>
            <div class="metric">
                <span class="metric-label">Route Files</span>
                <span class="metric-value">${this.diagnostics.results.api?.files?.length || 0}</span>
            </div>
        </div>

        <div class="card">
            <h2>⚡ Performance</h2>
            <div class="metric">
                <span class="metric-label">Scalability</span>
                <span class="metric-value">${this.diagnostics.results.performance?.scalability || 'Unknown'}</span>
            </div>
            <div class="metric">
                <span class="metric-label">Memory Recommendation</span>
                <span class="metric-value">${this.diagnostics.results.performance?.memorySuggestion || 'Unknown'}</span>
            </div>
            <div class="metric">
                <span class="metric-label">Build Size</span>
                <span class="metric-value">${this.diagnostics.results.performance?.buildSize || 'Unknown'}</span>
            </div>
        </div>

        ${this.diagnostics.errors.length > 0 ? `
        <div class="card">
            <h2>❌ Errors</h2>
            <ul class="list">
                ${this.diagnostics.errors.map(e => `<li class="list-item error-item">${e}</li>`).join('')}
            </ul>
        </div>
        ` : ''}

        ${this.diagnostics.warnings.length > 0 ? `
        <div class="card">
            <h2>⚠️  Warnings</h2>
            <ul class="list">
                ${this.diagnostics.warnings.map(w => `<li class="list-item warning-item">${w}</li>`).join('')}
            </ul>
        </div>
        ` : ''}

        ${this.diagnostics.summary.nextSteps?.length > 0 ? `
        <div class="card">
            <h2>📋 Next Steps</h2>
            <ul class="list">
                ${this.diagnostics.summary.nextSteps.map(s => `<li class="list-item">${s}</li>`).join('')}
            </ul>
        </div>
        ` : ''}

        <footer>
            <p>Legal AI Swarm System Diagnostics</p>
            <p>Version 1.0 | ${new Date().getFullYear()}</p>
        </footer>
    </div>
</body>
</html>`;
  }

  /**
   * Generate Markdown report
   */
  generateMarkdownReport(filename = 'diagnostics-report.md') {
    const filepath = path.join(this.projectRoot, filename);
    const md = this.buildMarkdownReport();
    fs.writeFileSync(filepath, md);
    return filepath;
  }

  /**
   * Build Markdown report
   */
  buildMarkdownReport() {
    return `# 🔍 System Diagnostics Report

**Generated:** ${new Date().toLocaleString()}  
**Project:** ${this.diagnostics.projectRoot}

---

## Summary

- **Project Health:** ${this.diagnostics.summary.projectHealth}
- **Status:** ${this.diagnostics.summary.status}
- **Errors:** ${this.diagnostics.errors.length}
- **Warnings:** ${this.diagnostics.warnings.length}

---

## Code Metrics

| Metric | Value |
|--------|-------|
| **Total Lines of Code** | ${this.diagnostics.results.codeMetrics?.totalLines || 0} |
| **Code Files** | ${Object.keys(this.diagnostics.results.codeMetrics?.files || {}).length} |
| **Average File Size** | ${this.diagnostics.results.codeMetrics?.complexity?.averageFileSize || 0} lines |
| **Highly Complex Files** | ${this.diagnostics.results.codeMetrics?.complexity?.highlyComplexFiles?.length || 0} |

### Languages

\`\`\`
${Object.entries(this.diagnostics.results.codeMetrics?.byLanguage || {})
  .map(([lang, count]) => \`\${lang}: \${count}\`)
  .join('\\n')}
\`\`\`

---

## Dependencies

### NPM Packages
- **Total:** ${this.diagnostics.results.dependencies?.npmPackages?.count || 0}

### Python Packages
- **Total:** ${this.diagnostics.results.dependencies?.pythonPackages?.count || 0}

### System Dependencies
\`\`\`
${Object.entries(this.diagnostics.results.dependencies?.systemDependencies || {})
  .map(([dep, info]) => \`\${dep}: \${info.installed ? '✓ Installed' : '✗ Missing'}\`)
  .join('\\n')}
\`\`\`

---

## Configuration Files

| File | Status | Valid |
|------|--------|-------|
${Object.entries(this.diagnostics.results.configurations?.status || {})
  .map(([file, status]) => \`| \${file} | \${status.exists ? '✓' : '✗'} | \${this.diagnostics.results.configurations?.files[file]?.valid ? '✓' : '✗'} |\`)
  .join('\\n')}

---

## Security

- **Security Score:** ${this.diagnostics.results.security?.score || 'N/A'}/100
- **Critical Issues:** ${this.diagnostics.results.security?.issues?.length || 0}
- **Warnings:** ${this.diagnostics.results.security?.warnings?.length || 0}

${this.diagnostics.results.security?.issues?.length > 0 ? `
### Security Issues
${this.diagnostics.results.security?.issues?.map(i => \`- ⚠️  \${i}\`).join('\\n')}
` : ''}

---

## API Endpoints

- **Total Endpoints:** ${this.diagnostics.results.api?.endpoints?.length || 0}
- **Route Files:** ${this.diagnostics.results.api?.files?.length || 0}

${this.diagnostics.results.api?.endpoints?.length > 0 ? `
### Endpoints by Method
\`\`\`
${this.groupEndpointsByMethod().map(([method, count]) => \`\${method}: \${count}\`).join('\\n')}
\`\`\`
` : ''}

---

## Database

- **Migration Files:** ${this.diagnostics.results.database?.migrationFiles?.length || 0}
- **Schema Definitions:** ${this.diagnostics.results.database?.schemaDefinitions?.length || 0}
- **Tables Defined:** ${this.diagnostics.results.database?.tables || 0}
- **Status:** ${this.diagnostics.results.database?.status || 'Unknown'}

---

## Performance

- **Scalability:** ${this.diagnostics.results.performance?.scalability || 'Unknown'}
- **Recommended Memory:** ${this.diagnostics.results.performance?.memorySuggestion || 'Unknown'}
- **Build Size:** ${this.diagnostics.results.performance?.buildSize || 'Unknown'}

${this.diagnostics.results.performance?.recommendations?.length > 0 ? `
### Recommendations
${this.diagnostics.results.performance?.recommendations?.map(r => \`- 💡 \${r}\`).join('\\n')}
` : ''}

---

## Issues & Warnings

${this.diagnostics.errors.length > 0 ? `
### Errors
${this.diagnostics.errors.map(e => \`- ❌ \${e}\`).join('\\n')}
` : ''}

${this.diagnostics.warnings.length > 0 ? `
### Warnings
${this.diagnostics.warnings.map(w => \`- ⚠️  \${w}\`).join('\\n')}
` : ''}

---

## Next Steps

${this.diagnostics.summary.nextSteps?.length > 0 ? `
${this.diagnostics.summary.nextSteps.map((step, i) => \`\${i + 1}. \${step}\`).join('\\n')}
` : '- ✅ No immediate action required'}

---

**Legal AI Swarm System Diagnostics**  
*Report generated automatically*
`;
  }

  /**
   * Group endpoints by HTTP method
   */
  groupEndpointsByMethod() {
    const methods = {};
    this.diagnostics.results.api?.endpoints?.forEach(endpoint => {
      methods[endpoint.method] = (methods[endpoint.method] || 0) + 1;
    });
    return Object.entries(methods).sort((a, b) => b[1] - a[1]);
  }
}

// Export
module.exports = SystemDiagnostics;
