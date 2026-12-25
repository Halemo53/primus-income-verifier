export const INCOME_PROOF_REGISTRY_SOL = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract IncomeProofRegistry {
    enum ProofMode { MonthlySalary, AnnualIncome }

    struct ProofRecord {
        bytes32 proofHash;
        uint256 thresholdUSD;
        ProofMode mode;
        bool thresholdSatisfied;
        uint64 timestamp;
        address submitter;
        address recipient;
    }

    mapping(bytes32 => ProofRecord) private _proofs;
    mapping(bytes32 => bool) private _exists;
    bytes32[] private _proofHashes;

    event IncomeProofRecorded(
        bytes32 indexed proofHash,
        address indexed submitter,
        address indexed recipient,
        ProofMode mode,
        uint256 thresholdUSD,
        bool thresholdSatisfied,
        uint64 timestamp
    );

    function recordProof(
        bytes32 proofHash,
        uint256 thresholdUSD,
        ProofMode mode,
        bool thresholdSatisfied,
        address recipient
    ) external {
        require(proofHash != bytes32(0), "Invalid proof hash");
        require(!_exists[proofHash], "Proof already recorded");

        uint64 ts = uint64(block.timestamp);
        _proofs[proofHash] = ProofRecord({
            proofHash: proofHash,
            thresholdUSD: thresholdUSD,
            mode: mode,
            thresholdSatisfied: thresholdSatisfied,
            timestamp: ts,
            submitter: msg.sender,
            recipient: recipient
        });
        _exists[proofHash] = true;
        _proofHashes.push(proofHash);

        emit IncomeProofRecorded(
            proofHash,
            msg.sender,
            recipient,
            mode,
            thresholdUSD,
            thresholdSatisfied,
            ts
        );
    }

    function isProofRecorded(bytes32 proofHash) external view returns (bool) {
        return _exists[proofHash];
    }

    function getProof(bytes32 proofHash) external view returns (ProofRecord memory) {
        return _proofs[proofHash];
    }
}`;
