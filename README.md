# LANEEN

> Considered objects for everyday focus — minimalist desk and everyday hardware designed in Lagos, Nigeria.

LANEEN is a full-stack e-commerce storefront built on **Next.js 15**. It offers NGN-only storefront pricing, **real-money fiat settlement (Paystack & Flutterwave)**, **functioning EVM Smart Contract escrow checkout (`LaneenCheckoutEscrow.sol`)** for `cNGN`, `USDC`, `USDT`, and `ETH`, Nigerian courier zone logic, PostgreSQL/Prisma with automatic durable local store fallback, and a protected Studio Admin Console.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, React 19) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 (custom architectural palette & grid system) |
| Persistence | PostgreSQL via Prisma 6 + atomic `.data/laneen-store.json` local store fallback |
| Fiat Payments | Paystack API (HMAC-SHA512 webhooks) · Flutterwave v3 (`verif-hash` webhooks) |
| Smart Contract | Solidity `^0.8.24` (`contracts/LaneenCheckoutEscrow.sol`) + `viem` + `solc` |
| Validation | Zod |
| Testing | Node.js built-in `node:test` + `tsx` |
| Fonts | Plus Jakarta Sans · IBM Plex Mono |

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
# Fill in your Paystack / Flutterwave keys, Admin credentials, and optional Web3 config.
```

| Variable | Purpose |
|---|---|
| `PAYSTACK_SECRET_KEY` | Paystack secret key (from Paystack Dashboard → API Keys & Webhooks) |
| `PAYSTACK_WEBHOOK_SECRET` | Webhook signature secret from Paystack Dashboard |
| `FLUTTERWAVE_SECRET_KEY` | Flutterwave v3 secret key |
| `FLUTTERWAVE_WEBHOOK_HASH` | Secret hash set in Flutterwave Webhooks |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` | Required to log into `/admin` (`ADMIN_SESSION_SECRET` min 16+ chars) |
| `DATABASE_URL` | Optional in local dev (uses `.data/laneen-store.json` automatically); recommended PostgreSQL URL in production |
| `NEXT_PUBLIC_LANEEN_ESCROW_ADDRESS` | Deployed `LaneenCheckoutEscrow` contract address |
| `WEB3_CHAIN_ID` / `NEXT_PUBLIC_WEB3_CHAIN_ID` | Default chain (`8453` Base, `84532` Base Sepolia, `137` Polygon, `1` Ethereum, `56` BSC, `31337` Local) |
| `NEXT_PUBLIC_CNGN_CONTRACT_ADDRESS` | cNGN ERC-20 token address on your target chain |

### 3. Optional PostgreSQL setup

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

### 4. Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Smart Contract (`LaneenCheckoutEscrow.sol`)

`contracts/LaneenCheckoutEscrow.sol` is a Solidity `^0.8.24` checkout and escrow settlement contract supporting:
- **Native Coins** (`payOrderNative(orderReference, expectedNgnAmount)`) for ETH / POL / BNB
- **ERC-20 Tokens** (`payOrderToken(orderReference, token, tokenAmount, expectedNgnAmount)`) for `cNGN`, `USDC`, `USDT`
- **Replay Protection**: unique `orderIdHash = keccak256(abi.encodePacked(orderReference))` prevents double payments
- **Instant Treasury vs Escrow Hold Mode**: forward immediately or hold in contract until owner calls `releaseEscrow` or `refundOrder`
- **Reentrancy Lock & SafeERC20** helpers cleanly built in with zero fragile external imports

### Compile & Deploy

Compile ABI + bytecode from Solidity source:
```bash
npm run contract:compile
```

Deploy via CLI:
```bash
WEB3_RPC_URL="https://sepolia.base.org" \
DEPLOYER_PRIVATE_KEY="0x..." \
WEB3_TREASURY_WALLET="0x..." \
npm run contract:deploy
```

Or deploy **directly from your browser wallet** inside **Admin Studio Console → Smart Contract** (`/admin`)!

### Server-Side On-Chain Verification

Checkout transmits your MetaMask/browser wallet transaction hash (`txHash`) to `POST /api/payments/confirm-onchain`. The server independently calls `getTransactionReceipt` + `getBlockNumber` via `viem`, verifies block confirmations and `receipt.status === "success"`, decodes the `OrderPaid` event log emitted strictly by the configured `LaneenCheckoutEscrow` contract, checks `orderIdHash`, `token`, and `amountPaid >= quotedAmountUnits`, and **only then** marks the order `CONFIRMED` and deducts inventory.

---

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start Next.js development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript strict typecheck |
| `npm test` | Run all unit tests (`tests/*.test.ts`) |
| `npm run contract:compile` | Compile `contracts/LaneenCheckoutEscrow.sol` |
| `npm run contract:deploy` | Deploy `LaneenCheckoutEscrow` to an EVM RPC |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Push Prisma schema to PostgreSQL |
| `npm run db:seed` | Seed PostgreSQL database |

---

## Webhooks

- Paystack Webhook URL: `https://yourdomain.com/api/payments/webhook/paystack`
- Flutterwave Webhook URL: `https://yourdomain.com/api/payments/webhook/flutterwave`

---

## License

© LANEEN Objects Studio, Lagos. All rights reserved.
