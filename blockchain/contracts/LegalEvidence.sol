// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title LegalEvidence
 * @dev Immutable evidence storage for legal cases
 * @notice This contract stores cryptographic hashes of evidence with timestamps
 */
contract LegalEvidence {
    
    struct Evidence {
        bytes32 evidenceHash;      // Hash of the evidence file
        string evidenceType;        // Type: photo, document, video, audio, text
        string description;         // Brief description
        address submittedBy;        // Who submitted it
        uint256 timestamp;          // When it was submitted
        string caseId;              // Associated case ID
        bool verified;              // Whether it's been verified
        string metadata;            // Additional JSON metadata
    }
    
    struct Case {
        string caseId;
        string caseType;            // black-mold, security-deposit, etc.
        address plaintiff;
        string jurisdiction;
        uint256 createdAt;
        bool active;
        uint256 evidenceCount;
    }
    
    // Mappings
    mapping(string => Case) public cases;
    mapping(string => Evidence[]) public caseEvidence;
    mapping(bytes32 => bool) public evidenceExists;
    mapping(address => string[]) public userCases;
    
    // Events
    event CaseCreated(string indexed caseId, address indexed plaintiff, string caseType);
    event EvidenceSubmitted(string indexed caseId, bytes32 indexed evidenceHash, string evidenceType);
    event EvidenceVerified(string indexed caseId, bytes32 indexed evidenceHash);
    event CaseClosed(string indexed caseId);
    
    /**
     * @dev Create a new legal case
     */
    function createCase(
        string memory _caseId,
        string memory _caseType,
        string memory _jurisdiction
    ) public {
        require(bytes(cases[_caseId].caseId).length == 0, "Case already exists");
        
        cases[_caseId] = Case({
            caseId: _caseId,
            caseType: _caseType,
            plaintiff: msg.sender,
            jurisdiction: _jurisdiction,
            createdAt: block.timestamp,
            active: true,
            evidenceCount: 0
        });
        
        userCases[msg.sender].push(_caseId);
        
        emit CaseCreated(_caseId, msg.sender, _caseType);
    }
    
    /**
     * @dev Submit evidence to a case
     */
    function submitEvidence(
        string memory _caseId,
        bytes32 _evidenceHash,
        string memory _evidenceType,
        string memory _description,
        string memory _metadata
    ) public {
        require(bytes(cases[_caseId].caseId).length > 0, "Case does not exist");
        require(cases[_caseId].active, "Case is closed");
        require(!evidenceExists[_evidenceHash], "Evidence already submitted");
        
        Evidence memory newEvidence = Evidence({
            evidenceHash: _evidenceHash,
            evidenceType: _evidenceType,
            description: _description,
            submittedBy: msg.sender,
            timestamp: block.timestamp,
            caseId: _caseId,
            verified: false,
            metadata: _metadata
        });
        
        caseEvidence[_caseId].push(newEvidence);
        evidenceExists[_evidenceHash] = true;
        cases[_caseId].evidenceCount++;
        
        emit EvidenceSubmitted(_caseId, _evidenceHash, _evidenceType);
    }
    
    /**
     * @dev Verify evidence (can be done by plaintiff or authorized verifier)
     */
    function verifyEvidence(string memory _caseId, uint256 _evidenceIndex) public {
        require(bytes(cases[_caseId].caseId).length > 0, "Case does not exist");
        require(_evidenceIndex < caseEvidence[_caseId].length, "Evidence does not exist");
        require(
            msg.sender == cases[_caseId].plaintiff || 
            msg.sender == caseEvidence[_caseId][_evidenceIndex].submittedBy,
            "Not authorized"
        );
        
        caseEvidence[_caseId][_evidenceIndex].verified = true;
        
        emit EvidenceVerified(_caseId, caseEvidence[_caseId][_evidenceIndex].evidenceHash);
    }
    
    /**
     * @dev Get all evidence for a case
     */
    function getCaseEvidence(string memory _caseId) public view returns (Evidence[] memory) {
        return caseEvidence[_caseId];
    }
    
    /**
     * @dev Get specific evidence by index
     */
    function getEvidence(string memory _caseId, uint256 _index) public view returns (Evidence memory) {
        require(_index < caseEvidence[_caseId].length, "Evidence does not exist");
        return caseEvidence[_caseId][_index];
    }
    
    /**
     * @dev Get case information
     */
    function getCase(string memory _caseId) public view returns (Case memory) {
        require(bytes(cases[_caseId].caseId).length > 0, "Case does not exist");
        return cases[_caseId];
    }
    
    /**
     * @dev Get all cases for a user
     */
    function getUserCases(address _user) public view returns (string[] memory) {
        return userCases[_user];
    }
    
    /**
     * @dev Close a case
     */
    function closeCase(string memory _caseId) public {
        require(bytes(cases[_caseId].caseId).length > 0, "Case does not exist");
        require(msg.sender == cases[_caseId].plaintiff, "Only plaintiff can close case");
        require(cases[_caseId].active, "Case already closed");
        
        cases[_caseId].active = false;
        
        emit CaseClosed(_caseId);
    }
    
    /**
     * @dev Verify evidence hash exists on blockchain
     */
    function verifyEvidenceHash(bytes32 _evidenceHash) public view returns (bool) {
        return evidenceExists[_evidenceHash];
    }
    
    /**
     * @dev Get total number of evidence items for a case
     */
    function getEvidenceCount(string memory _caseId) public view returns (uint256) {
        return caseEvidence[_caseId].length;
    }
    
    /**
     * @dev Batch submit multiple evidence items
     */
    function batchSubmitEvidence(
        string memory _caseId,
        bytes32[] memory _evidenceHashes,
        string[] memory _evidenceTypes,
        string[] memory _descriptions,
        string[] memory _metadatas
    ) public {
        require(_evidenceHashes.length == _evidenceTypes.length, "Array length mismatch");
        require(_evidenceHashes.length == _descriptions.length, "Array length mismatch");
        require(_evidenceHashes.length == _metadatas.length, "Array length mismatch");
        
        for (uint256 i = 0; i < _evidenceHashes.length; i++) {
            submitEvidence(_caseId, _evidenceHashes[i], _evidenceTypes[i], _descriptions[i], _metadatas[i]);
        }
    }
}
