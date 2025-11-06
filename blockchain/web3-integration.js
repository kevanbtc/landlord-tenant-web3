/**
 * WEB3 BLOCKCHAIN INTEGRATION
 * Handles all blockchain interactions for Legal AI Swarm
 * @version 1.0.0
 */

const { ethers } = require('ethers');
const crypto = require('crypto');
require('dotenv').config();

class Web3Integration {
    constructor() {
        this.provider = null;
        this.signer = null;
        this.contract = null;
        this.contractAddress = process.env.CONTRACT_ADDRESS;
        this.initialize();
    }

    /**
     * Initialize Web3 connection
     */
    async initialize() {
        try {
            // Connect to Ethereum network
            this.provider = new ethers.JsonRpcProvider(
                process.env.RPC_URL || 'https://sepolia.infura.io/v3/YOUR_PROJECT_ID'
            );

            // Create wallet from private key
            if (process.env.PRIVATE_KEY) {
                this.signer = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);
            }

            // Load contract if address exists
            if (this.contractAddress) {
                const abi = require('./contracts/LegalEvidence.json').abi;
                this.contract = new ethers.Contract(
                    this.contractAddress,
                    abi,
                    this.signer
                );
            }

            console.log('✅ Web3 initialized successfully');
        } catch (error) {
            console.error('❌ Web3 initialization failed:', error.message);
        }
    }

    /**
     * Create a new case on blockchain
     */
    async createCase(caseId, caseType, jurisdiction) {
        try {
            console.log(`⛓️ Creating case ${caseId} on blockchain...`);
            
            const tx = await this.contract.createCase(
                caseId,
                caseType,
                jurisdiction
            );
            
            await tx.wait();
            
            console.log(`✅ Case created: ${tx.hash}`);
            return tx;
        } catch (error) {
            console.error('❌ Case creation failed:', error.message);
            throw error;
        }
    }

    /**
     * Upload evidence to blockchain
     */
    async uploadEvidence(params) {
        try {
            const {
                caseId,
                data,
                evidenceType = 'document',
                description = '',
                metadata = {}
            } = params;

            // Generate hash of evidence
            const evidenceHash = this.hashData(JSON.stringify(data));
            
            console.log(`⛓️ Uploading evidence to blockchain...`);
            console.log(`   Case ID: ${caseId}`);
            console.log(`   Hash: ${evidenceHash}`);
            
            const tx = await this.contract.submitEvidence(
                caseId,
                evidenceHash,
                evidenceType,
                description,
                JSON.stringify(metadata)
            );
            
            const receipt = await tx.wait();
            
            console.log(`✅ Evidence uploaded: ${tx.hash}`);
            
            return {
                success: true,
                transactionHash: tx.hash,
                evidenceHash: evidenceHash,
                blockNumber: receipt.blockNumber,
                timestamp: Date.now()
            };
        } catch (error) {
            console.error('❌ Evidence upload failed:', error.message);
            throw error;
        }
    }

    /**
     * Batch upload multiple evidence items
     */
    async batchUploadEvidence(caseId, evidenceArray) {
        try {
            console.log(`⛓️ Batch uploading ${evidenceArray.length} evidence items...`);
            
            const hashes = evidenceArray.map(e => this.hashData(JSON.stringify(e.data)));
            const types = evidenceArray.map(e => e.type || 'document');
            const descriptions = evidenceArray.map(e => e.description || '');
            const metadatas = evidenceArray.map(e => JSON.stringify(e.metadata || {}));
            
            const tx = await this.contract.batchSubmitEvidence(
                caseId,
                hashes,
                types,
                descriptions,
                metadatas
            );
            
            await tx.wait();
            
            console.log(`✅ Batch upload complete: ${tx.hash}`);
            return tx;
        } catch (error) {
            console.error('❌ Batch upload failed:', error.message);
            throw error;
        }
    }

    /**
     * Verify evidence exists on blockchain
     */
    async verifyEvidence(evidenceHash) {
        try {
            const exists = await this.contract.verifyEvidenceHash(evidenceHash);
            return exists;
        } catch (error) {
            console.error('❌ Verification failed:', error.message);
            return false;
        }
    }

    /**
     * Get all evidence for a case
     */
    async getCaseEvidence(caseId) {
        try {
            const evidence = await this.contract.getCaseEvidence(caseId);
            return evidence;
        } catch (error) {
            console.error('❌ Failed to get case evidence:', error.message);
            return [];
        }
    }

    /**
     * Get case information
     */
    async getCase(caseId) {
        try {
            const caseInfo = await this.contract.getCase(caseId);
            return {
                caseId: caseInfo.caseId,
                caseType: caseInfo.caseType,
                plaintiff: caseInfo.plaintiff,
                jurisdiction: caseInfo.jurisdiction,
                createdAt: Number(caseInfo.createdAt),
                active: caseInfo.active,
                evidenceCount: Number(caseInfo.evidenceCount)
            };
        } catch (error) {
            console.error('❌ Failed to get case:', error.message);
            return null;
        }
    }

    /**
     * Close a case
     */
    async closeCase(caseId) {
        try {
            console.log(`⛓️ Closing case ${caseId}...`);
            
            const tx = await this.contract.closeCase(caseId);
            await tx.wait();
            
            console.log(`✅ Case closed: ${tx.hash}`);
            return tx;
        } catch (error) {
            console.error('❌ Failed to close case:', error.message);
            throw error;
        }
    }

    /**
     * Generate cryptographic hash of data
     */
    hashData(data) {
        if (typeof data !== 'string') {
            data = JSON.stringify(data);
        }
        return '0x' + crypto.createHash('sha256').update(data).digest('hex');
    }

    /**
     * Hash a file
     */
    hashFile(fileBuffer) {
        return '0x' + crypto.createHash('sha256').update(fileBuffer).digest('hex');
    }

    /**
     * Get current gas price
     */
    async getGasPrice() {
        try {
            const feeData = await this.provider.getFeeData();
            return ethers.formatUnits(feeData.gasPrice, 'gwei');
        } catch (error) {
            console.error('❌ Failed to get gas price:', error.message);
            return null;
        }
    }

    /**
     * Get wallet balance
     */
    async getBalance(address) {
        try {
            const balance = await this.provider.getBalance(address || this.signer.address);
            return ethers.formatEther(balance);
        } catch (error) {
            console.error('❌ Failed to get balance:', error.message);
            return null;
        }
    }

    /**
     * Generate verification report for court
     */
    async generateVerificationReport(caseId) {
        try {
            const caseInfo = await this.getCase(caseId);
            const evidence = await this.getCaseEvidence(caseId);
            
            const report = {
                title: 'BLOCKCHAIN EVIDENCE VERIFICATION REPORT',
                caseId: caseId,
                generatedAt: new Date().toISOString(),
                blockchain: 'Ethereum Sepolia Testnet',
                contractAddress: this.contractAddress,
                caseInformation: caseInfo,
                evidenceItems: evidence.map((item, index) => ({
                    index: index,
                    hash: item.evidenceHash,
                    type: item.evidenceType,
                    description: item.description,
                    submittedBy: item.submittedBy,
                    timestamp: new Date(Number(item.timestamp) * 1000).toISOString(),
                    verified: item.verified,
                    blockchainVerification: `Evidence hash ${item.evidenceHash} is permanently recorded on blockchain`
                })),
                certification: {
                    statement: 'This evidence has been cryptographically secured on the Ethereum blockchain',
                    tampering: 'Any alteration to the evidence would change the hash, making tampering immediately detectable',
                    courtAdmissibility: 'Blockchain timestamps are increasingly accepted in courts as proof of document existence at a specific time'
                }
            };
            
            return report;
        } catch (error) {
            console.error('❌ Failed to generate verification report:', error.message);
            throw error;
        }
    }
}

module.exports = Web3Integration;

// CLI Interface
if (require.main === module) {
    const web3 = new Web3Integration();
    
    // Example usage
    const exampleCase = async () => {
        try {
            // Create case
            await web3.createCase('CASE-EXAMPLE-001', 'black-mold', 'California');
            
            // Upload evidence
            const result = await web3.uploadEvidence({
                caseId: 'CASE-EXAMPLE-001',
                data: { type: 'photo', file: 'mold_photo.jpg' },
                evidenceType: 'photo',
                description: 'Black mold in bathroom',
                metadata: { date: '2024-06-10', location: 'bathroom' }
            });
            
            console.log('Upload result:', result);
            
            // Get case info
            const caseInfo = await web3.getCase('CASE-EXAMPLE-001');
            console.log('Case info:', caseInfo);
            
            // Generate verification report
            const report = await web3.generateVerificationReport('CASE-EXAMPLE-001');
            console.log('Verification report:', JSON.stringify(report, null, 2));
            
        } catch (error) {
            console.error('Example failed:', error);
        }
    };
    
    exampleCase();
}
