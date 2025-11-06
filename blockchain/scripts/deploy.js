/**
 * BLOCKCHAIN SMART CONTRACT DEPLOYMENT
 * Deploys LegalEvidence contract to Ethereum networks
 */

const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    console.log('\n🚀 DEPLOYING LEGAL AI SWARM SMART CONTRACTS\n');
    console.log('='.repeat(60));
    
    // Get deployer account
    const [deployer] = await hre.ethers.getSigners();
    console.log('📍 Deploying from address:', deployer.address);
    
    // Get balance
    const balance = await hre.ethers.provider.getBalance(deployer.address);
    console.log('💰 Account balance:', hre.ethers.formatEther(balance), 'ETH\n');
    
    // Deploy LegalEvidence Contract
    console.log('📄 Deploying LegalEvidence contract...');
    const LegalEvidence = await hre.ethers.getContractFactory("LegalEvidence");
    const legalEvidence = await LegalEvidence.deploy();
    
    await legalEvidence.waitForDeployment();
    const contractAddress = await legalEvidence.getAddress();
    
    console.log('✅ LegalEvidence deployed to:', contractAddress);
    console.log('⛓️  Network:', hre.network.name);
    console.log('🔗 Block number:', await hre.ethers.provider.getBlockNumber());
    
    // Save deployment info
    const deploymentInfo = {
        network: hre.network.name,
        contractAddress: contractAddress,
        deployerAddress: deployer.address,
        deploymentTime: new Date().toISOString(),
        blockNumber: await hre.ethers.provider.getBlockNumber(),
        contractName: 'LegalEvidence',
       version: '1.0.0'
    };
    
    // Save to file
    const deploymentsDir = path.join(__dirname, '../deployments');
    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir, { recursive: true });
    }
    
    const deploymentFile = path.join(deploymentsDir, `${hre.network.name}.json`);
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    
    console.log('\n📝 Deployment info saved to:', deploymentFile);
    
    // Update .env file
    const envPath = path.join(__dirname, '../.env');
    let envContent = '';
    if (fs.existsSync(envPath)) {
        envContent = fs.readFileSync(envPath, 'utf8');
    }
    
    // Update or add CONTRACT_ADDRESS
    if (envContent.includes('CONTRACT_ADDRESS=')) {
        envContent = envContent.replace(
            /CONTRACT_ADDRESS=.*/,
            `CONTRACT_ADDRESS=${contractAddress}`
        );
    } else {
        envContent += `\nCONTRACT_ADDRESS=${contractAddress}\n`;
    }
    
    fs.writeFileSync(envPath, envContent);
    console.log('✅ Updated .env with contract address');
    
    // Verification instructions
    console.log('\n' + '='.repeat(60));
    console.log('🎉 DEPLOYMENT SUCCESSFUL!\n');
    console.log('📋 NEXT STEPS:\n');
    console.log('1. Verify contract on Etherscan:');
    console.log(`   npx hardhat verify --network ${hre.network.name} ${contractAddress}\n`);
    console.log('2. Test the contract:');
    console.log('   node blockchain/web3-integration.js\n');
    console.log('3. Start using in your cases:');
    console.log('   npm start my-case.json\n');
    console.log('='.repeat(60));
    
    // Create example usage
    console.log('\n📝 EXAMPLE USAGE:\n');
    console.log('```javascript');
    console.log('const Web3Integration = require("./blockchain/web3-integration");');
    console.log('const web3 = new Web3Integration();');
    console.log('');
    console.log('// Create a case');
    console.log('await web3.createCase("CASE-001", "black-mold", "California");');
    console.log('');
    console.log('// Upload evidence');
    console.log('await web3.uploadEvidence({');
    console.log('  caseId: "CASE-001",');
    console.log('  data: evidenceData,');
    console.log('  evidenceType: "photo",');
    console.log('  description: "Black mold in bathroom"');
    console.log('});');
    console.log('```\n');
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('❌ Deployment failed:', error);
        process.exit(1);
    });
