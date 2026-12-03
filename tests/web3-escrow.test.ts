import test from "node:test";
import assert from "node:assert/strict";
import { encodeAbiParameters, encodeEventTopics, zeroAddress } from "viem";
import {
  LANEEN_ESCROW_ABI,
  LANEEN_ESCROW_BYTECODE,
} from "../src/lib/web3/compiled/laneen-checkout-escrow";
import {
  computeOrderIdHash,
  extractAndValidateOrderPaidFromLogs,
} from "../src/lib/web3/escrow-service";
import { quoteOnChainAmount } from "../src/lib/payments/fx-service";

const SAMPLE_CONTRACT = "0x1111111111111111111111111111111111111111";
const SAMPLE_PAYER = "0x2222222222222222222222222222222222222222";
const SAMPLE_CNGN = "0x3333333333333333333333333333333333333333";

function buildOrderPaidLog(params: {
  emitter?: string;
  orderReference: string;
  token: `0x${string}`;
  amountPaid: bigint;
  expectedNgnAmount: bigint;
}) {
  const orderIdHash = computeOrderIdHash(params.orderReference);
  const data = encodeAbiParameters(
    [
      { name: "amountPaid", type: "uint256" },
      { name: "expectedNgnAmount", type: "uint256" },
      { name: "timestamp", type: "uint256" },
      { name: "orderReference", type: "string" },
    ],
    [
      params.amountPaid,
      params.expectedNgnAmount,
      BigInt(Math.floor(Date.now() / 1000)),
      params.orderReference,
    ]
  );

  const topics = encodeEventTopics({
    abi: LANEEN_ESCROW_ABI,
    eventName: "OrderPaid",
    args: {
      orderIdHash,
      payer: SAMPLE_PAYER,
      token: params.token,
    },
  });

  return {
    address: params.emitter ?? SAMPLE_CONTRACT,
    data,
    topics: topics as [`0x${string}`, ...`0x${string}`[]],
  };
}

test("Compiled LaneenCheckoutEscrow smart contract has valid ABI and bytecode", () => {
  assert.ok(LANEEN_ESCROW_BYTECODE.startsWith("0x"));
  assert.ok(LANEEN_ESCROW_BYTECODE.length > 2000);
  const fnNames = LANEEN_ESCROW_ABI.filter((x) => x.type === "function").map(
    (x) => x.name
  );
  assert.ok(fnNames.includes("payOrderNative"));
  assert.ok(fnNames.includes("payOrderToken"));
  assert.ok(fnNames.includes("releaseEscrow"));
  assert.ok(fnNames.includes("refundOrder"));
});

test("quoteOnChainAmount deterministically quotes cNGN 1:1, USDC/USDT, and ETH", () => {
  const rates = {
    ngnPerUsd: 1600,
    usdPerEth: 3200,
    ngnPerEth: 5120000,
    source: "env-override" as const,
    fetchedAt: new Date().toISOString(),
  };

  const cngn = quoteOnChainAmount({ amountNgn: 145000, asset: "CNGN", rates });
  assert.equal(cngn.decimals, 6);
  assert.equal(cngn.amountUnits, "145000000000");

  const usdc = quoteOnChainAmount({ amountNgn: 160000, asset: "USDC", rates });
  assert.equal(usdc.decimals, 6);
  assert.equal(usdc.amountUnits, "100000000");

  const eth = quoteOnChainAmount({ amountNgn: 512000, asset: "ETH", rates });
  assert.equal(eth.decimals, 18);
  assert.equal(eth.amountUnits, "100000000000000000");
});

test("extractAndValidateOrderPaidFromLogs verifies valid cNGN & Native receipts and rejects forged/underpaid logs", () => {
  const ref = "LN-PAY-SC-9988";
  const expectedUnits = "145000000000";

  const validLog = buildOrderPaidLog({
    orderReference: ref,
    token: SAMPLE_CNGN,
    amountPaid: BigInt(expectedUnits),
    expectedNgnAmount: BigInt(145000),
  });

  const ok = extractAndValidateOrderPaidFromLogs({
    logs: [validLog],
    expectedContractAddress: SAMPLE_CONTRACT,
    expectedReference: ref,
    expectedTokenAddress: SAMPLE_CNGN,
    expectedMinAmountUnits: expectedUnits,
    expectedMinNgnAmount: 145000,
  });
  assert.equal(ok.matched, true);
  assert.equal(ok.payer?.toLowerCase(), SAMPLE_PAYER.toLowerCase());

  // Wrong contract emitter must fail
  const wrongEmitter = extractAndValidateOrderPaidFromLogs({
    logs: [
      buildOrderPaidLog({
        emitter: "0x9999999999999999999999999999999999999999",
        orderReference: ref,
        token: SAMPLE_CNGN,
        amountPaid: BigInt(expectedUnits),
        expectedNgnAmount: BigInt(145000),
      }),
    ],
    expectedContractAddress: SAMPLE_CONTRACT,
    expectedReference: ref,
    expectedTokenAddress: SAMPLE_CNGN,
    expectedMinAmountUnits: expectedUnits,
    expectedMinNgnAmount: 145000,
  });
  assert.equal(wrongEmitter.matched, false);

  // Underpayment must fail
  const underpaid = extractAndValidateOrderPaidFromLogs({
    logs: [
      buildOrderPaidLog({
        orderReference: ref,
        token: SAMPLE_CNGN,
        amountPaid: BigInt("100000000000"),
        expectedNgnAmount: BigInt(145000),
      }),
    ],
    expectedContractAddress: SAMPLE_CONTRACT,
    expectedReference: ref,
    expectedTokenAddress: SAMPLE_CNGN,
    expectedMinAmountUnits: expectedUnits,
    expectedMinNgnAmount: 145000,
  });
  assert.equal(underpaid.matched, false);

  // Wrong token (e.g. paid with rogue token instead of cNGN / zeroAddress) must fail
  const wrongToken = extractAndValidateOrderPaidFromLogs({
    logs: [
      buildOrderPaidLog({
        orderReference: ref,
        token: zeroAddress,
        amountPaid: BigInt(expectedUnits),
        expectedNgnAmount: BigInt(145000),
      }),
    ],
    expectedContractAddress: SAMPLE_CONTRACT,
    expectedReference: ref,
    expectedTokenAddress: SAMPLE_CNGN,
    expectedMinAmountUnits: expectedUnits,
    expectedMinNgnAmount: 145000,
  });
  assert.equal(wrongToken.matched, false);
});
