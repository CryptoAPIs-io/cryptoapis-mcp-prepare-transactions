import { test } from "node:test";
import assert from "node:assert/strict";

import { PrepareTransactionsEvmToolSchema } from "../dist/tools/evm/schema.js";
import { PrepareTransactionsXrpToolSchema } from "../dist/tools/xrp/schema.js";
import { PrepareTransactionsTronToolSchema } from "../dist/tools/tron/schema.js";
import { PrepareTransactionsSolanaToolSchema } from "../dist/tools/solana/schema.js";
import { PrepareTransactionsTezosToolSchema } from "../dist/tools/tezos/schema.js";
import { registerPrompts } from "../dist/prompts/index.js";

function capturePrompts() {
    const prompts = new Map();
    const fakeServer = {
        registerPrompt(name, config) {
            prompts.set(name, config);
        },
    };
    registerPrompts(fakeServer);
    return prompts;
}

test("evm value describes whole native coins, not wei", () => {
    assert.strictEqual(
        PrepareTransactionsEvmToolSchema.shape.value.description,
        'Amount in whole native coins, not wei, e.g. "0.001" for 0.001 ETH (required for prepare-transaction-from-address)'
    );
});

test("evm gasLimit describes that the API rejects it", () => {
    assert.strictEqual(
        PrepareTransactionsEvmToolSchema.shape.gasLimit.description,
        "Not accepted by the API: setting it makes the request fail with extra_body_attributes. Leave it unset; the gas limit is estimated"
    );
});

test("evm gasPrice describes that the API rejects it", () => {
    assert.strictEqual(
        PrepareTransactionsEvmToolSchema.shape.gasPrice.description,
        "Not accepted by the API: setting it makes the request fail with extra_body_attributes. Leave it unset; the gas price is estimated"
    );
});

test("evm amount describes whole tokens, not base units", () => {
    assert.strictEqual(
        PrepareTransactionsEvmToolSchema.shape.amount.description,
        'Token amount in whole tokens, not base units, e.g. "1.5" for 1.5 tokens (required for prepare-fungible-token-transfer)'
    );
});

test("xrp amount describes whole XRP, not drops", () => {
    assert.strictEqual(
        PrepareTransactionsXrpToolSchema.shape.amount.description,
        'Amount in whole XRP, not drops, e.g. "20" for 20 XRP (required)'
    );
});

test("tron amount describes whole TRX and whole tokens", () => {
    assert.strictEqual(
        PrepareTransactionsTronToolSchema.shape.amount.description,
        'Amount in whole units, not sun or token base units: whole TRX for native-coins (e.g. "2" for 2 TRX), whole tokens for trc20-tokens (e.g. "1.5" for 1.5 tokens) (required for native-coins, trc20-tokens)'
    );
});

test("tron feeLimit is unchanged (sun is correct)", () => {
    assert.strictEqual(
        PrepareTransactionsTronToolSchema.shape.feeLimit.description,
        "Max TRX fee limit in sun (trc20-tokens, non-fungible-tokens only)"
    );
});

test("prepare-evm-transaction prompt amount argument describes whole native coins, not wei", () => {
    const prompts = capturePrompts();
    const config = prompts.get("prepare-evm-transaction");
    assert.ok(config, "prepare-evm-transaction prompt should be registered");
    assert.strictEqual(
        config.argsSchema.amount.description,
        'Amount in whole native coins, not wei, e.g. "0.001" for 0.001 ETH'
    );
});

test("solana amount description is unchanged", () => {
    assert.strictEqual(
        PrepareTransactionsSolanaToolSchema.shape.amount.description,
        "Amount in lamports for native-coins, or token base units for spl-tokens (required for all actions)"
    );
});

test("tezos amount description is unchanged", () => {
    assert.strictEqual(
        PrepareTransactionsTezosToolSchema.shape.amount.description,
        "Amount to send, in mutez for native-coins, or in the token's base units for fa1-2-tokens/fa2-tokens (required for all actions)"
    );
});

test("no touched field description names a smallest unit outside the named exceptions", () => {
    const forbidden = /smallest unit|in wei\b|in drops\b|in sun for native|base units for trc20/i;
    const schemas = [
        ["evm", PrepareTransactionsEvmToolSchema, new Set()],
        ["xrp", PrepareTransactionsXrpToolSchema, new Set()],
        // Exception: tron feeLimit legitimately says "in sun".
        ["tron", PrepareTransactionsTronToolSchema, new Set(["feeLimit"])],
    ];
    for (const [schemaName, schema, exceptions] of schemas) {
        for (const [name, field] of Object.entries(schema.shape)) {
            if (exceptions.has(name)) {
                continue;
            }
            const description = field.description;
            assert.ok(
                !forbidden.test(description ?? ""),
                `${schemaName} ${name} description should not name a smallest unit: "${description}"`
            );
        }
    }
});
