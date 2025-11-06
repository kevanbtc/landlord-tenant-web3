/**
 * SECRETS MANAGEMENT SYSTEM
 * Comprehensive configuration and environment variable management
 * Supports encrypted secrets, blockchain credentials, Web3 integration
 * 
 * Structure:
 * - SecretsManager: Core secrets handling
 * - EnvironmentValidator: Validates required env vars
 * - SecretEncryption: Encrypt/decrypt sensitive data
 * - BlockchainSecretsManager: Web3/blockchain specific
 * - SecretsAudit: Track secret access and changes
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Core Secrets Manager
 */
class SecretsManager {
  constructor(configPath = '.env.local') {
    this.configPath = configPath;
    this.secrets = {};
    this.encryptionKey = process.env.ENCRYPTION_KEY || this.generateEncryptionKey();
    this.audit = [];
    this.loadSecrets();
  }

  /**
   * Generate encryption key if not provided
   */
  generateEncryptionKey() {
    const key = crypto.randomBytes(32).toString('hex');
    console.warn('⚠️  Generated temporary encryption key. Set ENCRYPTION_KEY env var for persistence.');
    return key;
  }

  /**
   * Load secrets from file and environment
   */
  loadSecrets() {
    // Load from environment
    this.loadFromEnvironment();

    // Load from file if exists
    if (fs.existsSync(this.configPath)) {
      this.loadFromFile();
    }

    // Validate required secrets
    this.validateRequired();
  }

  /**
   * Load secrets from environment variables
   */
  loadFromEnvironment() {
    const envSecrets = {
      // Core Application
      NODE_ENV: process.env.NODE_ENV || 'development',
      APP_NAME: process.env.APP_NAME || 'Legal AI Swarm',
      APP_URL: process.env.APP_URL || 'http://localhost:3000',
      API_URL: process.env.API_URL || 'http://localhost:3001',

      // Database
      SUPABASE_URL: process.env.SUPABASE_URL,
      SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
      DATABASE_URL: process.env.DATABASE_URL,
      POSTGRES_PASSWORD: process.env.POSTGRES_PASSWORD,

      // LLM & AI
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
      ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
      LOVABLE_API_KEY: process.env.LOVABLE_API_KEY,
      GOOGLE_API_KEY: process.env.GOOGLE_API_KEY,

      // Authentication & Security
      JWT_SECRET: process.env.JWT_SECRET,
      SESSION_SECRET: process.env.SESSION_SECRET,
      ENCRYPTION_KEY: this.encryptionKey,

      // Blockchain & Web3
      ETHEREUM_RPC_URL: process.env.ETHEREUM_RPC_URL,
      ALCHEMY_API_KEY: process.env.ALCHEMY_API_KEY,
      INFURA_API_KEY: process.env.INFURA_API_KEY,
      PRIVATE_KEY: process.env.PRIVATE_KEY,
      CONTRACT_ADDRESS: process.env.CONTRACT_ADDRESS,
      ENS_REGISTRY_ADDRESS: process.env.ENS_REGISTRY_ADDRESS,

      // Blockchain Login (4331)
      BLOCKCHAIN_NETWORK: process.env.BLOCKCHAIN_NETWORK || 'sepolia',
      BLOCKCHAIN_RPC_URL: process.env.BLOCKCHAIN_RPC_URL,
      BLOCKCHAIN_CHAIN_ID: process.env.BLOCKCHAIN_CHAIN_ID || '11155111', // Sepolia

      // Domain Registry (.tenant)
      DOMAIN_REGISTRY_ADDRESS: process.env.DOMAIN_REGISTRY_ADDRESS,
      DOMAIN_REGISTRY_ABI: process.env.DOMAIN_REGISTRY_ABI,
      DOMAIN_TLD: process.env.DOMAIN_TLD || '.tenant',

      // Email & Communications
      SENDGRID_API_KEY: process.env.SENDGRID_API_KEY,
      SMTP_HOST: process.env.SMTP_HOST,
      SMTP_PORT: process.env.SMTP_PORT,
      SMTP_USER: process.env.SMTP_USER,
      SMTP_PASSWORD: process.env.SMTP_PASSWORD,

      // Storage & File Management
      AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
      AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
      AWS_BUCKET_NAME: process.env.AWS_BUCKET_NAME,
      AWS_REGION: process.env.AWS_REGION,

      // Third-party APIs
      STRIPE_PUBLIC_KEY: process.env.STRIPE_PUBLIC_KEY,
      STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
      STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,

      // Search & Analytics
      ELASTICSEARCH_URL: process.env.ELASTICSEARCH_URL,
      ELASTICSEARCH_API_KEY: process.env.ELASTICSEARCH_API_KEY,
      NEO4J_URL: process.env.NEO4J_URL,
      NEO4J_USERNAME: process.env.NEO4J_USERNAME,
      NEO4J_PASSWORD: process.env.NEO4J_PASSWORD,

      // Monitoring & Logging
      SENTRY_DSN: process.env.SENTRY_DSN,
      LOG_LEVEL: process.env.LOG_LEVEL || 'info'
    };

    Object.assign(this.secrets, envSecrets);
  }

  /**
   * Load secrets from file
   */
  loadFromFile() {
    try {
      const content = fs.readFileSync(this.configPath, 'utf8');
      const lines = content.split('\n');

      lines.forEach(line => {
        if (line.trim() && !line.startsWith('#')) {
          const [key, ...valueParts] = line.split('=');
          const value = valueParts.join('=').trim();
          if (key && value) {
            this.secrets[key.trim()] = value;
          }
        }
      });
    } catch (error) {
      console.warn(`Could not load secrets from ${this.configPath}:`, error.message);
    }
  }

  /**
   * Validate required secrets
   */
  validateRequired() {
    const required = [
      'SUPABASE_URL',
      'SUPABASE_ANON_KEY',
      'JWT_SECRET',
      'BLOCKCHAIN_RPC_URL'
    ];

    const missing = required.filter(key => !this.secrets[key]);

    if (missing.length > 0) {
      console.warn(`⚠️  Missing required secrets: ${missing.join(', ')}`);
    }

    return missing.length === 0;
  }

  /**
   * Get secret value
   */
  getSecret(key, defaultValue = null) {
    this.auditAccess(key);
    return this.secrets[key] || defaultValue;
  }

  /**
   * Set secret value
   */
  setSecret(key, value, encrypt = true) {
    if (encrypt && this.isEncryptionRequired(key)) {
      this.secrets[key] = this.encryptValue(value);
      this.auditChange(key, 'SET', 'ENCRYPTED');
    } else {
      this.secrets[key] = value;
      this.auditChange(key, 'SET', 'PLAIN');
    }
  }

  /**
   * Check if encryption required for key
   */
  isEncryptionRequired(key) {
    const sensitiveKeys = [
      'API_KEY',
      'SECRET',
      'PASSWORD',
      'TOKEN',
      'PRIVATE_KEY',
      'KEY'
    ];
    return sensitiveKeys.some(sensitive => key.includes(sensitive));
  }

  /**
   * Encrypt value
   */
  encryptValue(value) {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(
      'aes-256-cbc',
      Buffer.from(this.encryptionKey, 'hex'),
      iv
    );

    let encrypted = cipher.update(value, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    return `encrypted:${iv.toString('hex')}:${encrypted}`;
  }

  /**
   * Decrypt value
   */
  decryptValue(encryptedValue) {
    if (!encryptedValue.startsWith('encrypted:')) {
      return encryptedValue;
    }

    const [, ivHex, encrypted] = encryptedValue.split(':');
    const iv = Buffer.from(ivHex, 'hex');

    const decipher = crypto.createDecipheriv(
      'aes-256-cbc',
      Buffer.from(this.encryptionKey, 'hex'),
      iv
    );

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }

  /**
   * Audit access
   */
  auditAccess(key) {
    this.audit.push({
      timestamp: new Date().toISOString(),
      action: 'ACCESS',
      key,
      stack: new Error().stack
    });
  }

  /**
   * Audit change
   */
  auditChange(key, action, type) {
    this.audit.push({
      timestamp: new Date().toISOString(),
      action,
      type,
      key
    });
  }

  /**
   * Export for use in app
   */
  export() {
    const exported = {};
    Object.keys(this.secrets).forEach(key => {
      const value = this.secrets[key];
      if (value && value.startsWith('encrypted:')) {
        exported[key] = this.decryptValue(value);
      } else {
        exported[key] = value;
      }
    });
    return exported;
  }

  /**
   * Get audit log
   */
  getAuditLog(filter = {}) {
    return this.audit.filter(entry => {
      if (filter.action && entry.action !== filter.action) return false;
      if (filter.key && entry.key !== filter.key) return false;
      return true;
    });
  }
}

/**
 * Blockchain Secrets Manager
 * Manages Web3 and blockchain-specific credentials
 */
class BlockchainSecretsManager {
  constructor(secretsManager) {
    this.secretsManager = secretsManager;
    this.web3Config = this.initializeWeb3Config();
  }

  /**
   * Initialize Web3 configuration
   */
  initializeWeb3Config() {
    return {
      network: this.secretsManager.getSecret('BLOCKCHAIN_NETWORK', 'sepolia'),
      rpcUrl: this.secretsManager.getSecret('BLOCKCHAIN_RPC_URL'),
      chainId: this.secretsManager.getSecret('BLOCKCHAIN_CHAIN_ID'),
      privateKey: this.secretsManager.getSecret('PRIVATE_KEY'),
      contractAddress: this.secretsManager.getSecret('CONTRACT_ADDRESS'),
      domainRegistryAddress: this.secretsManager.getSecret('DOMAIN_REGISTRY_ADDRESS'),
      domainTLD: this.secretsManager.getSecret('DOMAIN_TLD', '.tenant'),
      networks: {
        sepolia: {
          chainId: '11155111',
          name: 'Sepolia Testnet',
          rpcUrl: 'https://sepolia.infura.io/v3/',
          explorerUrl: 'https://sepolia.etherscan.io'
        },
        polygon: {
          chainId: '137',
          name: 'Polygon Mainnet',
          rpcUrl: 'https://polygon-rpc.com',
          explorerUrl: 'https://polygonscan.com'
        },
        mumbai: {
          chainId: '80001',
          name: 'Mumbai Testnet',
          rpcUrl: 'https://rpc-mumbai.maticvigil.com',
          explorerUrl: 'https://mumbai.polygonscan.com'
        }
      }
    };
  }

  /**
   * Get network configuration
   */
  getNetworkConfig(network = null) {
    const networkName = network || this.web3Config.network;
    return this.web3Config.networks[networkName];
  }

  /**
   * Get Web3 provider URL
   */
  getProviderUrl(network = null) {
    const networkName = network || this.web3Config.network;
    const config = this.getNetworkConfig(networkName);

    if (!config) {
      throw new Error(`Unknown network: ${networkName}`);
    }

    const apiKey = networkName === 'sepolia' 
      ? this.secretsManager.getSecret('INFURA_API_KEY')
      : null;

    if (apiKey) {
      return `${config.rpcUrl}${apiKey}`;
    }

    return config.rpcUrl;
  }

  /**
   * Get wallet credentials (for signing transactions)
   */
  getWalletCredentials() {
    return {
      privateKey: this.secretsManager.getSecret('PRIVATE_KEY'),
      address: this.deriveAddress(this.secretsManager.getSecret('PRIVATE_KEY'))
    };
  }

  /**
   * Derive address from private key
   */
  deriveAddress(privateKey) {
    if (!privateKey) return null;
    
    const key = privateKey.startsWith('0x') ? privateKey : `0x${privateKey}`;
    // In real app, use ethers.js or web3.js to derive
    // This is a placeholder
    return `0x${crypto.createHash('sha256').update(key).digest('hex').slice(0, 40)}`;
  }

  /**
   * Get domain minting configuration
   */
  getDomainMintingConfig() {
    return {
      registryAddress: this.web3Config.domainRegistryAddress,
      tld: this.web3Config.domainTLD,
      network: this.web3Config.network,
      chainId: this.web3Config.chainId
    };
  }

  /**
   * Set blockchain credentials
   */
  setBlockchainCredentials(config) {
    if (config.rpcUrl) {
      this.secretsManager.setSecret('BLOCKCHAIN_RPC_URL', config.rpcUrl);
    }
    if (config.privateKey) {
      this.secretsManager.setSecret('PRIVATE_KEY', config.privateKey);
    }
    if (config.contractAddress) {
      this.secretsManager.setSecret('CONTRACT_ADDRESS', config.contractAddress);
    }
    if (config.domainRegistryAddress) {
      this.secretsManager.setSecret('DOMAIN_REGISTRY_ADDRESS', config.domainRegistryAddress);
    }
    if (config.network) {
      this.secretsManager.setSecret('BLOCKCHAIN_NETWORK', config.network);
    }

    this.web3Config = this.initializeWeb3Config();
  }
}

/**
 * Environment Validator
 * Validates and reports on environment configuration
 */
class EnvironmentValidator {
  constructor(secretsManager) {
    this.secretsManager = secretsManager;
  }

  /**
   * Validate all environment
   */
  validate() {
    const report = {
      timestamp: new Date().toISOString(),
      sections: {}
    };

    report.sections.application = this.validateApplication();
    report.sections.database = this.validateDatabase();
    report.sections.ai = this.validateAI();
    report.sections.blockchain = this.validateBlockchain();
    report.sections.security = this.validateSecurity();
    report.sections.services = this.validateServices();

    report.isValid = Object.values(report.sections)
      .every(section => section.isValid);

    return report;
  }

  /**
   * Validate application config
   */
  validateApplication() {
    const checks = {
      APP_NAME: this.secretsManager.getSecret('APP_NAME'),
      APP_URL: this.secretsManager.getSecret('APP_URL'),
      API_URL: this.secretsManager.getSecret('API_URL'),
      NODE_ENV: this.secretsManager.getSecret('NODE_ENV')
    };

    return {
      isValid: Object.values(checks).every(v => !!v),
      checks: Object.entries(checks).map(([key, value]) => ({
        key,
        present: !!value,
        value: value ? '***' : 'MISSING'
      }))
    };
  }

  /**
   * Validate database config
   */
  validateDatabase() {
    const checks = {
      SUPABASE_URL: this.secretsManager.getSecret('SUPABASE_URL'),
      SUPABASE_ANON_KEY: this.secretsManager.getSecret('SUPABASE_ANON_KEY'),
      SUPABASE_SERVICE_ROLE_KEY: this.secretsManager.getSecret('SUPABASE_SERVICE_ROLE_KEY')
    };

    return {
      isValid: Object.values(checks).every(v => !!v),
      checks: Object.entries(checks).map(([key, value]) => ({
        key,
        present: !!value,
        value: value ? '***' : 'MISSING'
      }))
    };
  }

  /**
   * Validate AI config
   */
  validateAI() {
    const checks = {
      OPENAI_API_KEY: this.secretsManager.getSecret('OPENAI_API_KEY'),
      ANTHROPIC_API_KEY: this.secretsManager.getSecret('ANTHROPIC_API_KEY'),
      LOVABLE_API_KEY: this.secretsManager.getSecret('LOVABLE_API_KEY')
    };

    const presentCount = Object.values(checks).filter(v => !!v).length;

    return {
      isValid: presentCount >= 1,
      checks: Object.entries(checks).map(([key, value]) => ({
        key,
        present: !!value,
        value: value ? '✓' : 'MISSING'
      })),
      message: `${presentCount}/3 AI providers configured`
    };
  }

  /**
   * Validate blockchain config
   */
  validateBlockchain() {
    const checks = {
      BLOCKCHAIN_RPC_URL: this.secretsManager.getSecret('BLOCKCHAIN_RPC_URL'),
      BLOCKCHAIN_NETWORK: this.secretsManager.getSecret('BLOCKCHAIN_NETWORK'),
      BLOCKCHAIN_CHAIN_ID: this.secretsManager.getSecret('BLOCKCHAIN_CHAIN_ID'),
      DOMAIN_REGISTRY_ADDRESS: this.secretsManager.getSecret('DOMAIN_REGISTRY_ADDRESS')
    };

    return {
      isValid: Object.values(checks).every(v => !!v),
      checks: Object.entries(checks).map(([key, value]) => ({
        key,
        present: !!value,
        value: value ? '***' : 'MISSING'
      }))
    };
  }

  /**
   * Validate security config
   */
  validateSecurity() {
    const checks = {
      JWT_SECRET: this.secretsManager.getSecret('JWT_SECRET'),
      SESSION_SECRET: this.secretsManager.getSecret('SESSION_SECRET'),
      ENCRYPTION_KEY: this.secretsManager.getSecret('ENCRYPTION_KEY')
    };

    return {
      isValid: Object.values(checks).every(v => !!v && v.length > 16),
      checks: Object.entries(checks).map(([key, value]) => ({
        key,
        present: !!value,
        strength: value ? (value.length > 32 ? 'strong' : 'weak') : 'MISSING'
      }))
    };
  }

  /**
   * Validate external services
   */
  validateServices() {
    const checks = {
      SENDGRID_API_KEY: this.secretsManager.getSecret('SENDGRID_API_KEY'),
      AWS_ACCESS_KEY_ID: this.secretsManager.getSecret('AWS_ACCESS_KEY_ID'),
      STRIPE_SECRET_KEY: this.secretsManager.getSecret('STRIPE_SECRET_KEY'),
      ELASTICSEARCH_URL: this.secretsManager.getSecret('ELASTICSEARCH_URL')
    };

    const presentCount = Object.values(checks).filter(v => !!v).length;

    return {
      isValid: presentCount >= 1,
      checks: Object.entries(checks).map(([key, value]) => ({
        key,
        present: !!value,
        status: value ? '✓' : 'OPTIONAL'
      })),
      message: `${presentCount}/4 optional services configured`
    };
  }

  /**
   * Generate validation report
   */
  generateReport() {
    const report = this.validate();
    
    return `
╔════════════════════════════════════════╗
║  ENVIRONMENT VALIDATION REPORT         ║
╚════════════════════════════════════════╝

Generated: ${report.timestamp}

━━ APPLICATION ━━━━━━━━━━━━━━━━━━━━━━━━
${this.formatSection(report.sections.application)}

━━ DATABASE ━━━━━━━━━━━━━━━━━━━━━━━━━━
${this.formatSection(report.sections.database)}

━━ AI SERVICES ━━━━━━━━━━━━━━━━━━━━━━
${this.formatSection(report.sections.ai)}

━━ BLOCKCHAIN ━━━━━━━━━━━━━━━━━━━━━━━━
${this.formatSection(report.sections.blockchain)}

━━ SECURITY ━━━━━━━━━━━━━━━━━━━━━━━━━━
${this.formatSection(report.sections.security)}

━━ SERVICES ━━━━━━━━━━━━━━━━━━━━━━━━━
${this.formatSection(report.sections.services)}

Overall Status: ${report.isValid ? '✓ VALID' : '✗ NEEDS ATTENTION'}
    `;
  }

  /**
   * Format section for display
   */
  formatSection(section) {
    let output = '';
    section.checks.forEach(check => {
      const status = check.present ? '✓' : '✗';
      output += `  ${status} ${check.key}: ${check.value || check.strength || check.status}\n`;
    });
    if (section.message) {
      output += `  Note: ${section.message}\n`;
    }
    return output;
  }
}

/**
 * Secrets Configuration Generator
 * Creates template files for required secrets
 */
class SecretsConfigGenerator {
  static generateEnvTemplate() {
    return `# LEGAL AI SWARM - ENVIRONMENT SECRETS TEMPLATE
# Copy to .env.local and fill in your values

# ═══════════════════════════════════════════════════════════════
# APPLICATION
# ═══════════════════════════════════════════════════════════════
NODE_ENV=development
APP_NAME=Legal AI Swarm
APP_URL=http://localhost:3000
API_URL=http://localhost:3001

# ═══════════════════════════════════════════════════════════════
# DATABASE (Supabase)
# ═══════════════════════════════════════════════════════════════
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
DATABASE_URL=postgresql://user:password@host:5432/dbname
POSTGRES_PASSWORD=your-postgres-password

# ═══════════════════════════════════════════════════════════════
# LLM & AI SERVICES
# ═══════════════════════════════════════════════════════════════
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
LOVABLE_API_KEY=your-lovable-api-key
GOOGLE_API_KEY=your-google-api-key

# ═══════════════════════════════════════════════════════════════
# AUTHENTICATION & SECURITY
# ═══════════════════════════════════════════════════════════════
JWT_SECRET=your-long-random-jwt-secret-minimum-32-characters
SESSION_SECRET=your-long-random-session-secret-minimum-32-characters
ENCRYPTION_KEY=your-64-character-hex-encryption-key

# ═══════════════════════════════════════════════════════════════
# BLOCKCHAIN & WEB3 (4331 Network)
# ═══════════════════════════════════════════════════════════════
# Primary Configuration
BLOCKCHAIN_NETWORK=sepolia
BLOCKCHAIN_RPC_URL=https://sepolia.infura.io/v3/your-infura-key
BLOCKCHAIN_CHAIN_ID=11155111

# Wallet Credentials
PRIVATE_KEY=your-wallet-private-key-without-0x-prefix

# Contract Addresses
CONTRACT_ADDRESS=0x...
DOMAIN_REGISTRY_ADDRESS=0x...
ENS_REGISTRY_ADDRESS=0x...
DOMAIN_TLD=.tenant

# Web3 Provider Keys
ALCHEMY_API_KEY=your-alchemy-api-key
INFURA_API_KEY=your-infura-api-key

# ═══════════════════════════════════════════════════════════════
# EMAIL & COMMUNICATIONS
# ═══════════════════════════════════════════════════════════════
SENDGRID_API_KEY=SG.your-sendgrid-key
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-specific-password

# ═══════════════════════════════════════════════════════════════
# FILE STORAGE (AWS S3)
# ═══════════════════════════════════════════════════════════════
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=your-aws-secret-access-key
AWS_BUCKET_NAME=legal-ai-swarm-bucket
AWS_REGION=us-east-1

# ═══════════════════════════════════════════════════════════════
# PAYMENTS (Stripe)
# ═══════════════════════════════════════════════════════════════
STRIPE_PUBLIC_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# ═══════════════════════════════════════════════════════════════
# SEARCH & ANALYTICS
# ═══════════════════════════════════════════════════════════════
ELASTICSEARCH_URL=http://localhost:9200
ELASTICSEARCH_API_KEY=your-elasticsearch-api-key
NEO4J_URL=bolt://localhost:7687
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=your-neo4j-password

# ═══════════════════════════════════════════════════════════════
# MONITORING & LOGGING
# ═══════════════════════════════════════════════════════════════
SENTRY_DSN=https://your-sentry-dsn
LOG_LEVEL=info
`;
  }

  static generateDocumentation() {
    return `# Secrets Management Guide

## Overview
This guide explains all required and optional secrets for the Legal AI Swarm platform.

## Required Secrets

### Database (Supabase)
- \`SUPABASE_URL\`: Your Supabase project URL
- \`SUPABASE_ANON_KEY\`: Public anon key for client-side access
- \`SUPABASE_SERVICE_ROLE_KEY\`: Service role key for server-side operations

### Blockchain (4331 Network)
- \`BLOCKCHAIN_RPC_URL\`: RPC endpoint for blockchain network
- \`BLOCKCHAIN_NETWORK\`: Network name (sepolia, polygon, mumbai)
- \`BLOCKCHAIN_CHAIN_ID\`: Chain ID for network
- \`PRIVATE_KEY\`: Wallet private key for signing transactions
- \`DOMAIN_REGISTRY_ADDRESS\`: .tenant domain registry contract address

### Security
- \`JWT_SECRET\`: Minimum 32 characters, random string
- \`SESSION_SECRET\`: Minimum 32 characters, random string
- \`ENCRYPTION_KEY\`: 64-character hex string for data encryption

### LLM (at least one)
- \`OPENAI_API_KEY\`: OpenAI API key
- \`ANTHROPIC_API_KEY\`: Claude API key
- \`LOVABLE_API_KEY\`: Lovable API key

## Optional Secrets

### Email
- \`SENDGRID_API_KEY\`: For transactional emails
- \`SMTP_*\`: For custom SMTP configuration

### File Storage
- \`AWS_*\`: AWS S3 credentials for document storage

### Payments
- \`STRIPE_*\`: Stripe keys for payment processing

### Analytics
- \`ELASTICSEARCH_*\`: For full-text search
- \`NEO4J_*\`: For graph analysis
- \`SENTRY_DSN\`: For error tracking

## Setup Instructions

### 1. Create .env.local
\`\`\`bash
cp .env.example .env.local
\`\`\`

### 2. Fill in required values
Edit .env.local and add:
- Supabase credentials
- Blockchain RPC URL and private key
- Security secrets (generate with: \`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"\`)

### 3. Validate configuration
\`\`\`bash
npm run validate:env
\`\`\`

### 4. Deploy to production
Set environment variables in your deployment platform:
- GitHub Actions secrets
- Docker environment variables
- Cloud provider environment services

## Blockchain Setup (4331)

### Getting Blockchain RPC URL
1. Go to Infura.io or Alchemy.com
2. Create a new project
3. Select Sepolia network
4. Copy RPC URL and API key

### Getting Private Key
1. Create a new wallet in MetaMask
2. Export private key
3. Add to PRIVATE_KEY env var

### Domain Registry Setup
1. Deploy .tenant domain registry contract
2. Copy deployed address to DOMAIN_REGISTRY_ADDRESS
3. Configure domain minting parameters

## Security Best Practices

1. Never commit .env.local to git
2. Use different secrets for development and production
3. Rotate secrets regularly
4. Use strong encryption keys (32+ characters)
5. Restrict API key scopes to minimum required
6. Enable 2FA on provider accounts
7. Monitor secret access logs
8. Use managed secrets services in production

## Troubleshooting

### Missing secrets error
Run: \`npm run validate:env\` to see which secrets are missing

### Blockchain connection failed
- Verify RPC URL is correct
- Check PRIVATE_KEY format
- Ensure wallet has funds for gas

### AI API errors
- Verify API keys are correct
- Check rate limits
- Confirm payment method is active

### Database connection failed
- Verify SUPABASE_URL format
- Check connection string syntax
- Ensure database is accessible from your network
`;
  }
}

// Export classes
module.exports = {
  SecretsManager,
  BlockchainSecretsManager,
  EnvironmentValidator,
  SecretsConfigGenerator
};
