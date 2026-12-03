// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title LaneenCheckoutEscrow
 * @notice Verifiable on-chain checkout settlement and optional escrow contract
 *         for LANEEN NGN, cNGN, USDC, USDT, and native ETH payments.
 *
 * Security properties:
 *  - Minimal SafeERC20 transfer helpers supporting non-standard tokens (e.g. USDT)
 *  - Strict reentrancy lock on all payment, release, and refund flows
 *  - Per-orderIdHash uniqueness guarantee preventing duplicate double-charges
 *  - Supports instant settlement to treasury OR held-in-escrow mode with release/refund
 */
contract LaneenCheckoutEscrow {
    struct OrderReceipt {
        address payer;
        address token; // address(0) denotes native coin (ETH / MATIC)
        uint256 amountPaid;
        uint256 expectedNgnAmount;
        uint256 paidAt;
        bool paid;
        bool released;
        bool refunded;
        string orderReference;
    }

    address public owner;
    address public pendingOwner;
    address public treasury;
    bool public escrowMode;
    bool public paused;
    uint256 public totalOrdersSettled;

    mapping(bytes32 => OrderReceipt) public receipts;
    mapping(address => bool) public allowlistedTokens;
    mapping(address => uint256) public escrowedBalances;

    uint256 private _lock = 1;

    event OrderPaid(
        bytes32 indexed orderIdHash,
        address indexed payer,
        address indexed token,
        uint256 amountPaid,
        uint256 expectedNgnAmount,
        uint256 timestamp,
        string orderReference
    );

    event EscrowReleased(
        bytes32 indexed orderIdHash,
        address indexed treasury,
        address indexed token,
        uint256 amount
    );

    event OrderRefunded(
        bytes32 indexed orderIdHash,
        address indexed payer,
        address indexed token,
        uint256 amount
    );

    event TreasuryUpdated(address indexed previousTreasury, address indexed newTreasury);
    event TokenAllowlistUpdated(address indexed token, bool allowed);
    event EscrowModeUpdated(bool enabled);
    event PausedUpdated(bool isPaused);
    event OwnershipTransferStarted(address indexed currentOwner, address indexed nextOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    error Unauthorized();
    error ContractPaused();
    error ReentrancyDetected();
    error ZeroAddress();
    error InvalidAmount();
    error OrderAlreadyPaid();
    error TokenNotAllowlisted();
    error ReceiptNotFound();
    error AlreadySettledOrRefunded();
    error NativeTransferFailed();
    error TokenTransferFailed();

    modifier onlyOwner() {
        if (msg.sender != owner) revert Unauthorized();
        _;
    }

    modifier nonReentrant() {
        if (_lock != 1) revert ReentrancyDetected();
        _lock = 2;
        _;
        _lock = 1;
    }

    modifier whenNotPaused() {
        if (paused) revert ContractPaused();
        _;
    }

    constructor(
        address _treasury,
        bool _escrowMode,
        address[] memory _initialTokens
    ) {
        if (_treasury == address(0)) revert ZeroAddress();
        owner = msg.sender;
        treasury = _treasury;
        escrowMode = _escrowMode;

        for (uint256 i = 0; i < _initialTokens.length; i++) {
            address token = _initialTokens[i];
            if (token != address(0)) {
                allowlistedTokens[token] = true;
                emit TokenAllowlistUpdated(token, true);
            }
        }
    }

    function computeOrderIdHash(string calldata orderReference) external pure returns (bytes32) {
        return keccak256(abi.encodePacked(orderReference));
    }

    /**
     * @notice Pay an order in native currency (ETH / chain gas coin).
     */
    function payOrderNative(
        string calldata orderReference,
        uint256 expectedNgnAmount
    ) external payable nonReentrant whenNotPaused {
        if (msg.value == 0 || expectedNgnAmount == 0) revert InvalidAmount();

        bytes32 orderIdHash = keccak256(abi.encodePacked(orderReference));
        if (receipts[orderIdHash].paid) revert OrderAlreadyPaid();

        bool releaseNow = !escrowMode;

        receipts[orderIdHash] = OrderReceipt({
            payer: msg.sender,
            token: address(0),
            amountPaid: msg.value,
            expectedNgnAmount: expectedNgnAmount,
            paidAt: block.timestamp,
            paid: true,
            released: releaseNow,
            refunded: false,
            orderReference: orderReference
        });

        totalOrdersSettled += 1;

        if (releaseNow) {
            (bool ok, ) = treasury.call{value: msg.value}("");
            if (!ok) revert NativeTransferFailed();
        } else {
            escrowedBalances[address(0)] += msg.value;
        }

        emit OrderPaid(
            orderIdHash,
            msg.sender,
            address(0),
            msg.value,
            expectedNgnAmount,
            block.timestamp,
            orderReference
        );
    }

    /**
     * @notice Pay an order with an allowlisted ERC-20 token (cNGN, USDC, USDT).
     *         Caller must approve `tokenAmount` to this contract beforehand.
     */
    function payOrderToken(
        string calldata orderReference,
        address token,
        uint256 tokenAmount,
        uint256 expectedNgnAmount
    ) external nonReentrant whenNotPaused {
        if (token == address(0)) revert ZeroAddress();
        if (!allowlistedTokens[token]) revert TokenNotAllowlisted();
        if (tokenAmount == 0 || expectedNgnAmount == 0) revert InvalidAmount();

        bytes32 orderIdHash = keccak256(abi.encodePacked(orderReference));
        if (receipts[orderIdHash].paid) revert OrderAlreadyPaid();

        bool releaseNow = !escrowMode;

        receipts[orderIdHash] = OrderReceipt({
            payer: msg.sender,
            token: token,
            amountPaid: tokenAmount,
            expectedNgnAmount: expectedNgnAmount,
            paidAt: block.timestamp,
            paid: true,
            released: releaseNow,
            refunded: false,
            orderReference: orderReference
        });

        totalOrdersSettled += 1;

        address destination = releaseNow ? treasury : address(this);
        _safeTransferFrom(token, msg.sender, destination, tokenAmount);

        if (!releaseNow) {
            escrowedBalances[token] += tokenAmount;
        }

        emit OrderPaid(
            orderIdHash,
            msg.sender,
            token,
            tokenAmount,
            expectedNgnAmount,
            block.timestamp,
            orderReference
        );
    }

    /**
     * @notice Releases an escrowed order's funds to the LANEEN treasury.
     */
    function releaseEscrow(bytes32 orderIdHash) external onlyOwner nonReentrant {
        OrderReceipt storage r = receipts[orderIdHash];
        if (!r.paid) revert ReceiptNotFound();
        if (r.released || r.refunded) revert AlreadySettledOrRefunded();

        r.released = true;
        uint256 amount = r.amountPaid;
        address token = r.token;

        escrowedBalances[token] -= amount;

        if (token == address(0)) {
            (bool ok, ) = treasury.call{value: amount}("");
            if (!ok) revert NativeTransferFailed();
        } else {
            _safeTransfer(token, treasury, amount);
        }

        emit EscrowReleased(orderIdHash, treasury, token, amount);
    }

    /**
     * @notice Refunds an escrowed order back to the original payer before release.
     */
    function refundOrder(bytes32 orderIdHash) external onlyOwner nonReentrant {
        OrderReceipt storage r = receipts[orderIdHash];
        if (!r.paid) revert ReceiptNotFound();
        if (r.released || r.refunded) revert AlreadySettledOrRefunded();

        r.refunded = true;
        uint256 amount = r.amountPaid;
        address token = r.token;

        escrowedBalances[token] -= amount;

        if (token == address(0)) {
            (bool ok, ) = r.payer.call{value: amount}("");
            if (!ok) revert NativeTransferFailed();
        } else {
            _safeTransfer(token, r.payer, amount);
        }

        emit OrderRefunded(orderIdHash, r.payer, token, amount);
    }

    function setTreasury(address newTreasury) external onlyOwner {
        if (newTreasury == address(0)) revert ZeroAddress();
        address prev = treasury;
        treasury = newTreasury;
        emit TreasuryUpdated(prev, newTreasury);
    }

    function setTokenAllowlist(address token, bool allowed) external onlyOwner {
        if (token == address(0)) revert ZeroAddress();
        allowlistedTokens[token] = allowed;
        emit TokenAllowlistUpdated(token, allowed);
    }

    function setEscrowMode(bool enabled) external onlyOwner {
        escrowMode = enabled;
        emit EscrowModeUpdated(enabled);
    }

    function setPaused(bool isPaused) external onlyOwner {
        paused = isPaused;
        emit PausedUpdated(isPaused);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        pendingOwner = newOwner;
        emit OwnershipTransferStarted(owner, newOwner);
    }

    function acceptOwnership() external {
        if (msg.sender != pendingOwner) revert Unauthorized();
        address prev = owner;
        owner = pendingOwner;
        pendingOwner = address(0);
        emit OwnershipTransferred(prev, owner);
    }

    function getReceipt(string calldata orderReference) external view returns (OrderReceipt memory) {
        return receipts[keccak256(abi.encodePacked(orderReference))];
    }

    function _safeTransfer(address token, address to, uint256 value) private {
        (bool ok, bytes memory data) = token.call(
            abi.encodeWithSelector(0xa9059cbb, to, value)
        );
        if (!ok || (data.length > 0 && !abi.decode(data, (bool)))) {
            revert TokenTransferFailed();
        }
    }

    function _safeTransferFrom(
        address token,
        address from,
        address to,
        uint256 value
    ) private {
        (bool ok, bytes memory data) = token.call(
            abi.encodeWithSelector(0x23b872dd, from, to, value)
        );
        if (!ok || (data.length > 0 && !abi.decode(data, (bool)))) {
            revert TokenTransferFailed();
        }
    }
}

