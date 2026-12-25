// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title IncomeProofRegistry
 * @notice Minimal on-chain anchor for Primus zkTLS income threshold attestations.
 *         Stores only cryptographic proof hashes and threshold metadata—never raw salaries,
 *         payslips, bank statements, employer names, or unredacted identities.
 */
contract IncomeProofRegistry {
    enum ProofMode {
        MonthlySalary,
        AnnualIncome
    }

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

    error ProofAlreadyRecorded(bytes32 proofHash);
    error InvalidProofHash();

    /**
     * @notice Record a verified income proof hash on BNB Chain Testnet.
     * @param proofHash Canonical SHA-256 hash of the signed Primus attestation envelope.
     * @param thresholdUSD Proven minimum income threshold in whole USD.
     * @param mode 0 = MonthlySalary, 1 = AnnualIncome.
     * @param thresholdSatisfied Whether income >= threshold held inside the zkTLS attestation.
     * @param recipient Optional bound verifier/landlord/lender EVM address (zero address if unbound).
     */
    function recordProof(
        bytes32 proofHash,
        uint256 thresholdUSD,
        ProofMode mode,
        bool thresholdSatisfied,
        address recipient
    ) external {
        if (proofHash == bytes32(0)) revert InvalidProofHash();
        if (_exists[proofHash]) revert ProofAlreadyRecorded(proofHash);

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

    function totalProofs() external view returns (uint256) {
        return _proofHashes.length;
    }
}
