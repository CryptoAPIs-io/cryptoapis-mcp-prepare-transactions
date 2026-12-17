import { test } from "node:test";
import assert from "node:assert/strict";

import { PrepareTransactionsEvmToolSchema } from "../dist/tools/evm/schema.js";
import { PrepareTransactionsXrpToolSchema } from "../dist/tools/xrp/schema.js";
import { prepareTransactionsEvmTool } from "../dist/tools/evm/index.js";

function makeFakeClient() {
    const calls = [];
    return {
        calls,
        request: async (method, path, opts) => {
            calls.push({ method, path, opts });
            return {
                data: {},
                creditsConsumed: 0,
                creditsAvailable: 0,
                responseTime: "0ms",
                throughputUsage: 0,
            };
        },
    };
}

const fakeLogger = { logInfo: () => {} };

function hasKeyAtAnyDepth(value, key) {
    if (value === null || typeof value !== "object") {
        return false;
    }
    if (Object.prototype.hasOwnProperty.call(value, key)) {
        return true;
    }
    return Object.values(value).some((child) => hasKeyAtAnyDepth(child, key));
}

const baseInputs = {
    "prepare-transaction-from-address": {
        action: "prepare-transaction-from-address",
        blockchain: "ethereum",
        network: "mainnet",
        fromAddress: "0xfrom",
        toAddress: "0xto",
        value: "0.001",
    },
    "prepare-fungible-token-transfer": {
        action: "prepare-fungible-token-transfer",
        blockchain: "ethereum",
        network: "mainnet",
        fromAddress: "0xfrom",
        toAddress: "0xto",
        contractAddress: "0xcontract",
        amount: "1.5",
    },
    "prepare-nft-transfer": {
        action: "prepare-nft-transfer",
        blockchain: "ethereum",
        network: "mainnet",
        fromAddress: "0xfrom",
        toAddress: "0xto",
        contractAddress: "0xcontract",
        tokenId: "42",
    },
};

const actions = Object.keys(baseInputs);

for (const action of actions) {
    test(`${action} with feePriority fast sends fee.priority fast`, async () => {
        const client = makeFakeClient();
        await prepareTransactionsEvmTool.handler(client, fakeLogger)({
            ...baseInputs[action],
            feePriority: "fast",
        });
        assert.strictEqual(client.calls.length, 1);
        assert.strictEqual(client.calls[0].opts.body.data.item.fee.priority, "fast");
    });

    test(`${action} with no feePriority sends fee.priority standard`, async () => {
        const client = makeFakeClient();
        await prepareTransactionsEvmTool.handler(client, fakeLogger)({
            ...baseInputs[action],
        });
        assert.strictEqual(client.calls.length, 1);
        assert.strictEqual(client.calls[0].opts.body.data.item.fee.priority, "standard");
    });

    test(`${action} parsed input with gasLimit/gasPrice sends no gasLimit or gasPrice key at any depth`, async () => {
        const parsed = PrepareTransactionsEvmToolSchema.parse({
            ...baseInputs[action],
            gasLimit: "21000",
            gasPrice: "2000000000",
        });
        const client = makeFakeClient();
        await prepareTransactionsEvmTool.handler(client, fakeLogger)(parsed);
        assert.strictEqual(client.calls.length, 1);
        assert.strictEqual(hasKeyAtAnyDepth(client.calls[0].opts.body, "gasLimit"), false);
        assert.strictEqual(hasKeyAtAnyDepth(client.calls[0].opts.body, "gasPrice"), false);
    });

    test(`${action} handler called directly with gasLimit/gasPrice sends no gasLimit or gasPrice key at any depth`, async () => {
        const client = makeFakeClient();
        await prepareTransactionsEvmTool.handler(client, fakeLogger)({
            ...baseInputs[action],
            gasLimit: "21000",
            gasPrice: "2000000000",
        });
        assert.strictEqual(client.calls.length, 1);
        assert.strictEqual(hasKeyAtAnyDepth(client.calls[0].opts.body, "gasLimit"), false);
        assert.strictEqual(hasKeyAtAnyDepth(client.calls[0].opts.body, "gasPrice"), false);
    });
}

test("PrepareTransactionsEvmToolSchema has no gasLimit or gasPrice field", () => {
    assert.strictEqual("gasLimit" in PrepareTransactionsEvmToolSchema.shape, false);
    assert.strictEqual("gasPrice" in PrepareTransactionsEvmToolSchema.shape, false);
});

test("PrepareTransactionsEvmToolSchema.feePriority accepts exactly slow, standard and fast, is optional, and matches the XRP wording", () => {
    const feePriority = PrepareTransactionsEvmToolSchema.shape.feePriority;
    assert.strictEqual(feePriority.isOptional(), true);
    assert.strictEqual(feePriority.unwrap().options.length, 3);
    assert.deepStrictEqual(feePriority.unwrap().options, ["slow", "standard", "fast"]);
    assert.throws(() => PrepareTransactionsEvmToolSchema.shape.feePriority.parse("urgent"));
    assert.strictEqual(feePriority.description, "Fee priority tier - defaults to standard if omitted");
    assert.strictEqual(feePriority.description, PrepareTransactionsXrpToolSchema.shape.feePriority.description);
});
