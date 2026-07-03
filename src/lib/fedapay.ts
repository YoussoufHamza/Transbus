// FedaPay payment gateway client — server-side only
// eslint-disable-next-line @typescript-eslint/no-require-imports
const FedaPay = require("fedapay");

export interface FedaPayTransaction {
  id: number;
  reference: string;
  amount: number;
  status: "pending" | "approved" | "declined" | "cancelled" | "transferred";
  description: string;
  generateToken: () => Promise<{ token: string; url: string }>;
}

export interface FedaPayEvent {
  id: string;
  name:
    | "transaction.approved"
    | "transaction.declined"
    | "transaction.cancelled"
    | "transaction.transferred"
    | string;
  object: string;
  data: {
    object: FedaPayTransaction;
  };
}

function getClient() {
  FedaPay.setApiKey(process.env.FEDAPAY_SECRET_KEY ?? "");
  FedaPay.setEnvironment(process.env.FEDAPAY_ENVIRONMENT ?? "sandbox");
  return FedaPay;
}

export interface CreateTransactionParams {
  amount: number;
  description: string;
  callbackUrl: string;
  customer: {
    firstname: string;
    lastname: string;
    email?: string;
    phone?: string;
  };
}

export async function createFedaPayTransaction(
  params: CreateTransactionParams
): Promise<{ transaction: FedaPayTransaction; checkoutUrl: string }> {
  const client = getClient();

  const nameParts = params.customer.firstname.trim().split(" ");
  const firstname = nameParts[0] ?? "Client";
  const lastname = nameParts.slice(1).join(" ") || "TransBus";

  const currencyIso = process.env.FEDAPAY_CURRENCY ?? "XOF";
  const phoneCountry = process.env.FEDAPAY_PHONE_COUNTRY ?? "TG";

  const transaction: FedaPayTransaction = await client.Transaction.create({
    description: params.description,
    amount: Math.round(params.amount),
    currency: { iso: currencyIso },
    callback_url: params.callbackUrl,
    customer: {
      firstname,
      lastname,
      email: params.customer.email ?? `client-${Date.now()}@transbus.td`,
      ...(params.customer.phone
        ? { phone_number: { number: params.customer.phone, country: phoneCountry } }
        : {}),
    },
  });

  const token = await transaction.generateToken();
  return { transaction, checkoutUrl: token.url };
}

export async function retrieveFedaPayTransaction(
  id: number
): Promise<FedaPayTransaction> {
  const client = getClient();
  return client.Transaction.retrieve(id);
}
