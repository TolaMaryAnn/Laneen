export type PaymentProviderId =
  | "PAYSTACK"
  | "FLUTTERWAVE"
  | "CRYPTO"
  | "NAIRA_SMART_CONTRACT";

export type PaymentLifecycleStatus =
  | "PENDING"
  | "PROCESSING"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED";

export type PaymentCurrency = "NGN" | "USDC" | "USDT" | "ETH" | "CNGN";

export interface Web3PaymentMetadata {
  blockchainNetwork?: string;
  walletAddress?: string;
  onChainTxHash?: string;
  smartContractRef?: string;
  chainId?: number;
  tokenStandard?: "ERC20" | "NATIVE";
  asset?: PaymentCurrency;
  tokenAddress?: string;
  amountUnits?: string;
  amountDisplay?: string;
  decimals?: number;
  orderIdHash?: string;
  explorerUrl?: string;
}

export interface InitializePaymentInput {
  reference: string;
  orderId: string;
  orderNumber: string;
  amountNgn: number;
  currency: PaymentCurrency;
  customerEmail: string;
  customerName: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}

export interface InitializePaymentResult {
  provider: PaymentProviderId;
  reference: string;
  status: PaymentLifecycleStatus;
  authorizationUrl?: string;
  providerReference?: string;
  // Optional Web3 / Smart Contract fields returned when an on-chain rail quotes a settlement
  web3?: Web3PaymentMetadata;
  raw?: Record<string, unknown>;
}

export interface VerifyPaymentInput {
  reference: string;
  expectedAmountNgn: number;
  expectedCurrency: PaymentCurrency;
  providerTransactionId?: string;
  web3?: Web3PaymentMetadata;
}

export interface VerifiedPaymentResult {
  provider: PaymentProviderId;
  reference: string;
  status: PaymentLifecycleStatus;
  verified: boolean;
  amountNgn: number;
  settledAmount: string;
  currency: PaymentCurrency;
  providerReference?: string;
  channel?: string;
  paidAt?: Date;
  failureReason?: string;
  web3?: Web3PaymentMetadata;
  raw?: Record<string, unknown>;
}

export interface WebhookEventResult {
  validSignature: boolean;
  eventType: string;
  reference?: string;
  status?: PaymentLifecycleStatus;
  rawPayload?: Record<string, unknown>;
}

export class PaymentError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 400, code = "PAYMENT_ERROR") {
    super(message);
    this.name = "PaymentError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface PaymentProviderAdapter {
  readonly providerId: PaymentProviderId;
  readonly displayName: string;
  readonly phase: 1 | 2;
  readonly supportedCurrencies: PaymentCurrency[];
  isConfigured(): boolean;
  initializePayment(input: InitializePaymentInput): Promise<InitializePaymentResult>;
  verifyPayment(input: VerifyPaymentInput): Promise<VerifiedPaymentResult>;
  parseWebhook?(
    headers: Headers,
    rawBody: string
  ): Promise<WebhookEventResult>;
}

