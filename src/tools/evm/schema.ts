import * as z from "zod";
import { RequestMetadataSchema } from "@cryptoapis-io/mcp-shared";
import { PrepareEvmAction, EvmBlockchain, EvmNetwork } from "./base-schema.js";

export const PrepareTransactionsEvmToolSchema = z
    .object({
        action: PrepareEvmAction.describe("Action to perform"),
        blockchain: EvmBlockchain.describe("Blockchain protocol"),
        network: EvmNetwork.describe("Network name"),
        fromAddress: z.string().min(1).optional().describe("Sender address (required for all actions)"),
        toAddress: z.string().min(1).optional().describe("Recipient address (required for all actions)"),
        value: z.string().optional().describe("Amount in whole native coins, not wei, e.g. \"0.001\" for 0.001 ETH (required for prepare-transaction-from-address)"),
        gasLimit: z.string().optional().describe("Not accepted by the API: setting it makes the request fail with extra_body_attributes. Leave it unset; the gas limit is estimated"),
        gasPrice: z.string().optional().describe("Not accepted by the API: setting it makes the request fail with extra_body_attributes. Leave it unset; the gas price is estimated"),
        contractAddress: z.string().optional().describe("Token contract address (required for prepare-fungible-token-transfer and prepare-nft-transfer)"),
        amount: z.string().optional().describe("Token amount in whole tokens, not base units, e.g. \"1.5\" for 1.5 tokens (required for prepare-fungible-token-transfer)"),
        tokenId: z.string().optional().describe("NFT token ID (required for prepare-nft-transfer)"),
    })
    .merge(RequestMetadataSchema);

export type PrepareTransactionsEvmToolInput = z.infer<typeof PrepareTransactionsEvmToolSchema>;
