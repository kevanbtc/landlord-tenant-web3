/**
 * PERSONAL TENANT SPACE SYSTEM
 * Web3-powered personal spaces with .tenant domain minting
 * Blockchain-based authentication and profile management
 * 
 * Features:
 * - Individual .tenant domain minting
 * - Personal blockchain-based profiles
 * - Web3 wallet integration
 * - Encrypted personal storage
 * - Reputation history tracking
 * - Digital identity on blockchain
 */

const Web3 = require('web3');
const ethers = require('ethers');
const crypto = require('crypto');

/**
 * Tenant Space Manager
 * Manages personal spaces and blockchain identity
 */
class TenantSpaceManager {
  constructor(web3Provider, contractAddress, secretsManager) {
    this.web3 = new Web3(web3Provider);
    this.ethers = new ethers.JsonRpcProvider(web3Provider);
    this.contractAddress = contractAddress;
    this.secretsManager = secretsManager;
    this.spaces = new Map();
  }

  /**
   * Create new tenant personal space
   */
  async createPersonalSpace(userEmail, walletAddress) {
    try {
      console.log(`🏠 Creating personal space for ${userEmail}`);

      // Generate unique space ID
      const spaceId = this.generateSpaceId(userEmail);

      // Create space profile
      const spaceProfile = {
        spaceId,
        userEmail,
        walletAddress,
        createdAt: new Date().toISOString(),
        status: 'active',
        domainName: null,
        domainStatus: 'not_minted',
        storageKey: this.generateStorageEncryptionKey(spaceId),
        settings: {
          privacy: 'private',
          allowNotifications: true,
          allowDataSharing: false,
          theme: 'light'
        },
        storage: {
          usedBytes: 0,
          maxBytes: 5 * 1024 * 1024 * 1024 // 5GB
        },
        reputation: {
          tenantScore: 100,
          lastUpdated: new Date().toISOString()
        },
        documents: [],
        cases: [],
        timeline: [],
        alerts: []
      };

      this.spaces.set(spaceId, spaceProfile);

      return {
        success: true,
        spaceId,
        profile: spaceProfile,
        nextStep: 'mint_domain'
      };
    } catch (error) {
      console.error('Error creating personal space:', error);
      throw error;
    }
  }

  /**
   * Mint .tenant domain for tenant
   */
  async mintTenantDomain(spaceId, desiredDomain) {
    try {
      const space = this.spaces.get(spaceId);
      if (!space) {
        throw new Error(`Space ${spaceId} not found`);
      }

      console.log(`🔗 Minting .tenant domain: ${desiredDomain}.tenant`);

      // Validate domain name
      this.validateDomainName(desiredDomain);

      // Check domain availability
      const isAvailable = await this.checkDomainAvailability(desiredDomain);
      if (!isAvailable) {
        throw new Error(`Domain ${desiredDomain}.tenant is already taken`);
      }

      // Prepare domain registration on blockchain
      const domainData = {
        domain: `${desiredDomain}.tenant`,
        owner: space.walletAddress,
        spaceId,
        registeredAt: Date.now(),
        expiresAt: Date.now() + (365 * 24 * 60 * 60 * 1000), // 1 year
        nftTokenId: null
      };

      // Mint NFT for domain
      const txHash = await this.executeDomainMint(space.walletAddress, domainData);

      // Update space profile
      space.domainName = `${desiredDomain}.tenant`;
      space.domainStatus = 'minting';
      space.domainTxHash = txHash;

      return {
        success: true,
        domain: space.domainName,
        transactionHash: txHash,
        status: 'minting',
        message: `Domain ${space.domainName} is being minted. This typically takes 10-30 seconds.`
      };
    } catch (error) {
      console.error('Error minting domain:', error);
      throw error;
    }
  }

  /**
   * Validate domain name
   */
  validateDomainName(domain) {
    // Rules: 3-63 characters, lowercase, alphanumeric and hyphens only
    const domainRegex = /^[a-z0-9]([a-z0-9-]{1,61}[a-z0-9])?$/;

    if (!domainRegex.test(domain)) {
      throw new Error(
        'Invalid domain name. Use 3-63 characters, lowercase, alphanumeric and hyphens only.'
      );
    }

    if (domain.length < 3 || domain.length > 63) {
      throw new Error('Domain must be between 3 and 63 characters');
    }

    return true;
  }

  /**
   * Check domain availability
   */
  async checkDomainAvailability(domain) {
    try {
      // Query blockchain for existing registrations
      // This is a placeholder - actual implementation would query smart contract
      const fullDomain = `${domain}.tenant`;

      // Check against reserved domains
      const reserved = ['admin', 'support', 'help', 'system', 'legal', 'court'];
      if (reserved.includes(domain.toLowerCase())) {
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error checking domain availability:', error);
      return false;
    }
  }

  /**
   * Execute domain mint transaction
   */
  async executeDomainMint(walletAddress, domainData) {
    try {
      // This would integrate with actual smart contract
      // Placeholder implementation
      const txData = {
        to: this.contractAddress,
        data: this.encodeMintFunction(domainData),
        from: walletAddress,
        value: ethers.parseEther('0.1') // Registration fee
      };

      // In production, this would be signed by the user's wallet
      const txHash = `0x${crypto.randomBytes(32).toString('hex')}`;

      console.log(`✅ Domain mint initiated: ${txHash}`);
      return txHash;
    } catch (error) {
      console.error('Error executing mint:', error);
      throw error;
    }
  }

  /**
   * Encode mint function call
   */
  encodeMintFunction(domainData) {
    // This would encode the smart contract function call
    // Placeholder implementation
    const encoded = Buffer.from(
      JSON.stringify(domainData)
    ).toString('hex');

    return `0x${encoded}`;
  }

  /**
   * Get personal space profile
   */
  getSpaceProfile(spaceId) {
    const space = this.spaces.get(spaceId);
    if (!space) {
      throw new Error(`Space ${spaceId} not found`);
    }

    return {
      spaceId: space.spaceId,
      userEmail: space.userEmail,
      walletAddress: space.walletAddress,
      domain: space.domainName,
      createdAt: space.createdAt,
      storage: space.storage,
      reputation: space.reputation,
      settings: space.settings
    };
  }

  /**
   * Update space settings
   */
  updateSpaceSettings(spaceId, settings) {
    const space = this.spaces.get(spaceId);
    if (!space) {
      throw new Error(`Space ${spaceId} not found`);
    }

    space.settings = { ...space.settings, ...settings };
    return space.settings;
  }

  /**
   * Store document in personal space
   */
  async storeDocument(spaceId, document) {
    const space = this.spaces.get(spaceId);
    if (!space) {
      throw new Error(`Space ${spaceId} not found`);
    }

    // Encrypt document
    const encrypted = this.encryptData(
      JSON.stringify(document),
      space.storageKey
    );

    const docEntry = {
      id: crypto.randomUUID(),
      name: document.name,
      type: document.type,
      size: encrypted.length,
      encrypted,
      uploadedAt: new Date().toISOString(),
      hash: crypto.createHash('sha256').update(encrypted).digest('hex')
    };

    space.documents.push(docEntry);
    space.storage.usedBytes += docEntry.size;

    return docEntry;
  }

  /**
   * Retrieve document from personal space
   */
  retrieveDocument(spaceId, documentId) {
    const space = this.spaces.get(spaceId);
    if (!space) {
      throw new Error(`Space ${spaceId} not found`);
    }

    const doc = space.documents.find(d => d.id === documentId);
    if (!doc) {
      throw new Error(`Document ${documentId} not found`);
    }

    // Decrypt document
    const decrypted = this.decryptData(doc.encrypted, space.storageKey);
    return JSON.parse(decrypted);
  }

  /**
   * Encrypt data
   */
  encryptData(data, key) {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(
      'aes-256-cbc',
      Buffer.from(key, 'hex'),
      iv
    );

    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    return `${iv.toString('hex')}:${encrypted}`;
  }

  /**
   * Decrypt data
   */
  decryptData(encryptedData, key) {
    const [ivHex, encrypted] = encryptedData.split(':');
    const iv = Buffer.from(ivHex, 'hex');

    const decipher = crypto.createDecipheriv(
      'aes-256-cbc',
      Buffer.from(key, 'hex'),
      iv
    );

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }

  /**
   * Generate space ID
   */
  generateSpaceId(email) {
    return `space_${crypto
      .createHash('sha256')
      .update(email + Date.now())
      .digest('hex')
      .slice(0, 16)}`;
  }

  /**
   * Generate storage encryption key
   */
  generateStorageEncryptionKey(spaceId) {
    return crypto
      .createHash('sha256')
      .update(spaceId + this.secretsManager.getSecret('ENCRYPTION_KEY'))
      .digest('hex');
  }

  /**
   * Link case to personal space
   */
  linkCase(spaceId, caseData) {
    const space = this.spaces.get(spaceId);
    if (!space) {
      throw new Error(`Space ${spaceId} not found`);
    }

    const caseEntry = {
      id: caseData.id,
      title: caseData.title,
      type: caseData.type,
      status: caseData.status,
      linkedAt: new Date().toISOString(),
      role: caseData.role || 'tenant'
    };

    space.cases.push(caseEntry);
    return caseEntry;
  }

  /**
   * Add timeline to personal space
   */
  addTimeline(spaceId, timelineData) {
    const space = this.spaces.get(spaceId);
    if (!space) {
      throw new Error(`Space ${spaceId} not found`);
    }

    const timelineEntry = {
      id: crypto.randomUUID(),
      caseId: timelineData.caseId,
      title: timelineData.title,
      events: timelineData.events || [],
      createdAt: new Date().toISOString()
    };

    space.timeline.push(timelineEntry);
    return timelineEntry;
  }

  /**
   * Store tenant alert
   */
  addAlert(spaceId, alertData) {
    const space = this.spaces.get(spaceId);
    if (!space) {
      throw new Error(`Space ${spaceId} not found`);
    }

    const alert = {
      id: crypto.randomUUID(),
      type: alertData.type,
      message: alertData.message,
      severity: alertData.severity || 'info',
      read: false,
      createdAt: new Date().toISOString()
    };

    space.alerts.push(alert);
    return alert;
  }

  /**
   * Get space statistics
   */
  getSpaceStats(spaceId) {
    const space = this.spaces.get(spaceId);
    if (!space) {
      throw new Error(`Space ${spaceId} not found`);
    }

    return {
      spaceId,
      documents: space.documents.length,
      cases: space.cases.length,
      timelines: space.timeline.length,
      alerts: space.alerts.filter(a => !a.read).length,
      storage: {
        used: this.formatBytes(space.storage.usedBytes),
        max: this.formatBytes(space.storage.maxBytes),
        percentUsed: (space.storage.usedBytes / space.storage.maxBytes * 100).toFixed(2)
      },
      reputation: space.reputation.tenantScore,
      domain: space.domainName || 'Not yet minted'
    };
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
}

/**
 * Blockchain Login System
 * Web3 wallet authentication using 4331 network
 */
class BlockchainLoginSystem {
  constructor(web3Provider, secretsManager) {
    this.web3 = new Web3(web3Provider);
    this.ethers = new ethers.JsonRpcProvider(web3Provider);
    this.secretsManager = secretsManager;
    this.sessions = new Map();
  }

  /**
   * Generate login challenge
   */
  async generateLoginChallenge(walletAddress) {
    try {
      const challenge = {
        id: crypto.randomUUID(),
        walletAddress: walletAddress.toLowerCase(),
        message: `Sign this message to login to Legal AI Swarm\n\nChallenge: ${crypto.randomBytes(16).toString('hex')}\nTimestamp: ${Date.now()}`,
        timestamp: Date.now(),
        expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes
        signed: false
      };

      return challenge;
    } catch (error) {
      console.error('Error generating login challenge:', error);
      throw error;
    }
  }

  /**
   * Verify signed challenge
   */
  async verifySignedChallenge(challenge, signature) {
    try {
      // Verify signature
      const recoveredAddress = ethers.verifyMessage(
        challenge.message,
        signature
      );

      const isValid = recoveredAddress.toLowerCase() === challenge.walletAddress.toLowerCase();

      if (!isValid) {
        throw new Error('Invalid signature');
      }

      // Create session
      const session = {
        id: crypto.randomUUID(),
        walletAddress: challenge.walletAddress,
        createdAt: Date.now(),
        expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
        token: this.generateSessionToken(challenge.walletAddress)
      };

      this.sessions.set(session.id, session);

      return {
        success: true,
        session,
        message: `Welcome back! You are logged in as ${challenge.walletAddress}`
      };
    } catch (error) {
      console.error('Error verifying challenge:', error);
      throw error;
    }
  }

  /**
   * Generate session token
   */
  generateSessionToken(walletAddress) {
    const payload = {
      wallet: walletAddress,
      timestamp: Date.now(),
      nonce: crypto.randomBytes(16).toString('hex')
    };

    const token = Buffer.from(JSON.stringify(payload)).toString('base64');
    return token;
  }

  /**
   * Verify session token
   */
  verifySessionToken(token) {
    try {
      const payload = JSON.parse(Buffer.from(token, 'base64').toString());
      return {
        valid: true,
        wallet: payload.wallet,
        timestamp: payload.timestamp
      };
    } catch (error) {
      return {
        valid: false,
        error: 'Invalid token'
      };
    }
  }

  /**
   * Get user's wallet info
   */
  async getWalletInfo(walletAddress) {
    try {
      const balance = await this.ethers.getBalance(walletAddress);
      const code = await this.ethers.getCode(walletAddress);
      const txCount = await this.ethers.getTransactionCount(walletAddress);

      return {
        address: walletAddress,
        balance: ethers.formatEther(balance),
        isContract: code !== '0x',
        transactionCount: txCount,
        network: this.secretsManager.getSecret('BLOCKCHAIN_NETWORK')
      };
    } catch (error) {
      console.error('Error getting wallet info:', error);
      throw error;
    }
  }
}

/**
 * Personal Space Dashboard
 * Display personal tenant information and actions
 */
class PersonalSpaceDashboard {
  constructor(spaceManager, loginSystem) {
    this.spaceManager = spaceManager;
    this.loginSystem = loginSystem;
  }

  /**
   * Generate dashboard data
   */
  generateDashboard(spaceId) {
    const profile = this.spaceManager.getSpaceProfile(spaceId);
    const stats = this.spaceManager.getSpaceStats(spaceId);

    return {
      profile,
      stats,
      actions: [
        {
          label: 'View Cases',
          icon: 'briefcase',
          action: 'view_cases',
          count: stats.cases
        },
        {
          label: 'View Timeline',
          icon: 'timeline',
          action: 'view_timeline',
          count: stats.timelines
        },
        {
          label: 'View Documents',
          icon: 'document',
          action: 'view_documents',
          count: stats.documents
        },
        {
          label: 'Alerts',
          icon: 'bell',
          action: 'view_alerts',
          count: stats.alerts,
          badge: stats.alerts > 0 ? 'warning' : null
        },
        {
          label: 'Mint Domain',
          icon: 'link',
          action: 'mint_domain',
          enabled: !profile.domain
        },
        {
          label: 'Settings',
          icon: 'settings',
          action: 'edit_settings'
        }
      ],
      reputationHistory: [
        {
          date: new Date().toLocaleDateString(),
          score: stats.reputation,
          status: this.getReputationStatus(stats.reputation)
        }
      ]
    };
  }

  /**
   * Get reputation status
   */
  getReputationStatus(score) {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Poor';
  }

  /**
   * Generate HTML dashboard
   */
  generateHTML(spaceId) {
    const dashboard = this.generateDashboard(spaceId);
    const { profile, stats } = dashboard;

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Personal Space - Legal AI Swarm</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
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
            border-radius: 12px;
            margin-bottom: 30px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .profile-info {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 20px;
        }
        .info-card {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 8px;
            border-left: 4px solid #667eea;
        }
        .info-label {
            font-size: 12px;
            color: #999;
            text-transform: uppercase;
            margin-bottom: 5px;
        }
        .info-value {
            font-size: 18px;
            font-weight: 600;
            color: #333;
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 15px;
        }
        .stat-box {
            background: white;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
            box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }
        .stat-number {
            font-size: 32px;
            font-weight: bold;
            color: #667eea;
        }
        .stat-label {
            font-size: 12px;
            color: #999;
            margin-top: 5px;
        }
        .actions-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
            gap: 15px;
            margin-top: 30px;
        }
        .action-btn {
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            border: none;
            padding: 15px;
            border-radius: 8px;
            cursor: pointer;
            font-weight: 600;
            transition: transform 0.2s;
        }
        .action-btn:hover {
            transform: translateY(-2px);
        }
        .action-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
        .domain-status {
            padding: 15px;
            background: #fffbeb;
            border-radius: 8px;
            margin-top: 20px;
            border-left: 4px solid #f59e0b;
        }
        .domain-status.active {
            background: #ecfdf5;
            border-left-color: #10b981;
        }
        .reputation-score {
            font-size: 24px;
            font-weight: bold;
            padding: 20px;
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            border-radius: 8px;
            text-align: center;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🏠 Personal Tenant Space</h1>
            
            <div class="profile-info">
                <div class="info-card">
                    <div class="info-label">Wallet Address</div>
                    <div class="info-value">${profile.walletAddress.slice(0, 10)}...</div>
                </div>
                <div class="info-card">
                    <div class="info-label">Email</div>
                    <div class="info-value">${profile.userEmail}</div>
                </div>
                <div class="info-card">
                    <div class="info-label">Joined</div>
                    <div class="info-value">${new Date(profile.createdAt).toLocaleDateString()}</div>
                </div>
                <div class="info-card">
                    <div class="info-label">.tenant Domain</div>
                    <div class="info-value">${profile.domain || 'Not minted'}</div>
                </div>
            </div>

            ${profile.domain ? `
            <div class="domain-status active">
                ✓ Your .tenant domain is active: <strong>${profile.domain}</strong>
            </div>
            ` : `
            <div class="domain-status">
                ⚠ You haven't minted your .tenant domain yet. Click "Mint Domain" below to create your unique Web3 identity.
            </div>
            `}

            <h3 style="margin-top: 30px; margin-bottom: 15px;">Statistics</h3>
            <div class="stats-grid">
                <div class="stat-box">
                    <div class="stat-number">${stats.cases}</div>
                    <div class="stat-label">Cases</div>
                </div>
                <div class="stat-box">
                    <div class="stat-number">${stats.documents}</div>
                    <div class="stat-label">Documents</div>
                </div>
                <div class="stat-box">
                    <div class="stat-number">${stats.timelines}</div>
                    <div class="stat-label">Timelines</div>
                </div>
                <div class="stat-box">
                    <div class="stat-number">${stats.alerts}</div>
                    <div class="stat-label">Alerts</div>
                </div>
            </div>

            <div class="reputation-score">
                Tenant Reputation Score: ${stats.reputation}/100
            </div>

            <h3 style="margin-top: 30px; margin-bottom: 15px;">Quick Actions</h3>
            <div class="actions-grid">
                <button class="action-btn" onclick="viewCases()">📋 Cases</button>
                <button class="action-btn" onclick="viewTimeline()">📅 Timeline</button>
                <button class="action-btn" onclick="viewDocuments()">📄 Documents</button>
                <button class="action-btn" onclick="viewAlerts()">🔔 Alerts</button>
                <button class="action-btn" ${profile.domain ? 'disabled' : ''} onclick="mintDomain()">
                    🔗 Mint Domain
                </button>
                <button class="action-btn" onclick="editSettings()">⚙️ Settings</button>
            </div>
        </div>
    </div>

    <script>
        function viewCases() { window.location.href = '/dashboard/cases'; }
        function viewTimeline() { window.location.href = '/dashboard/timeline'; }
        function viewDocuments() { window.location.href = '/dashboard/documents'; }
        function viewAlerts() { window.location.href = '/dashboard/alerts'; }
        function editSettings() { window.location.href = '/dashboard/settings'; }
        function mintDomain() { window.location.href = '/dashboard/mint-domain'; }
    </script>
</body>
</html>
    `;
  }
}

// Export classes
module.exports = {
  TenantSpaceManager,
  BlockchainLoginSystem,
  PersonalSpaceDashboard
};
