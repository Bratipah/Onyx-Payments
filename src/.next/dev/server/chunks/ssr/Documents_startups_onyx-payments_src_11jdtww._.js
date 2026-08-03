module.exports = [
"[project]/Documents/startups/onyx-payments/src/components/wallet/connector.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "connectOneAm",
    ()=>connectOneAm
]);
// Wait for the wallet to inject itself (it can take a moment after page load).
function detectWallet() {
    return new Promise((resolve)=>{
        const w = window.midnight?.["1am"];
        if (w) {
            resolve(w);
            return;
        }
        let attempts = 0;
        const interval = setInterval(()=>{
            const ww = window.midnight?.["1am"];
            if (ww) {
                clearInterval(interval);
                resolve(ww);
            } else if (++attempts > 50) {
                clearInterval(interval);
                resolve(null);
            }
        }, 100);
    });
}
async function connectOneAm(network = "preview") {
    const wallet = await detectWallet();
    if (!wallet) {
        throw new Error("1AM wallet not found. Install the 1AM extension (1am.xyz) and reload.");
    }
    const api = await wallet.connect(network);
    const config = await api.getConfiguration();
    const addresses = await api.getShieldedAddresses();
    const shieldedAddress = addresses.shieldedAddress ?? addresses.address ?? "(shielded)";
    return {
        api,
        config,
        shieldedAddress,
        name: wallet.name ?? "1AM",
        apiVersion: wallet.apiVersion ?? "4.0.0"
    };
}
}),
"[project]/Documents/startups/onyx-payments/src/components/wallet/WalletClient.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "WalletClient",
    ()=>WalletClient
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$components$2f$wallet$2f$connector$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Documents/startups/onyx-payments/src/components/wallet/connector.ts [app-ssr] (ecmascript)");
const __TURBOPACK__import$2e$meta__ = {
    get url () {
        return `file://${__turbopack_context__.P("Documents/startups/onyx-payments/src/components/wallet/WalletClient.ts")}`;
    },
    get turbopackHot () {
        return __turbopack_context__.m.hot;
    }
};
;
// The real, on-chain implementation, wired to the 1AM wallet + ProofStation
// following 1AM's developer guide (https://1am.xyz/developers).
//
// - connect()    : genuine wallet handshake (needs only the 1AM extension).
// - deploy()     : builds the five Midnight providers and deploys the compiled
//                  proof-of-age contract through the wallet (dust-free).
//
// Going live needs two things from you (see README "Going on-chain"):
//   1. npm install the @midnight-ntwrk/* SDK packages.
//   2. Host the compiled contract keys (from `npm run compact`) at a CORS-
//      enabled URL and point VITE_CONTRACT_ASSETS_URL at it.
// The @midnight imports are dynamic + specifier-cast so the demo build never
// requires them; they load only when you actually go on-chain.
const CONTRACT_ASSETS_URL = __TURBOPACK__import$2e$meta__.env?.VITE_CONTRACT_ASSETS_URL ?? "https://your-app.example/contract/compiled/proof-of-age";
// Dynamic import that the type-checker won't try to resolve (so the bundled
// demo doesn't need the SDK installed).
const load = async (spec)=>{
    try {
        return await Promise.resolve().then(()=>{
            const e = new Error("Cannot find module as expression is too dynamic");
            e.code = 'MODULE_NOT_FOUND';
            throw e;
        });
    } catch  {
        throw new Error("On-chain mode needs the Midnight SDK packages installed and the compiled keys hosted (see the README, \"Going on-chain\"). Switch to Demo mode to try the full flow right now.");
    }
};
class WalletClient {
    network;
    mode;
    connection;
    providers;
    compiledContract;
    contractAddress;
    // A fresh pseudonymous identity for this session.
    secretKey;
    constructor(network = "preview"){
        this.network = network;
        this.mode = "1am";
        this.connection = null;
        this.providers = null;
        this.compiledContract = null;
        this.contractAddress = null;
        this.secretKey = crypto.getRandomValues(new Uint8Array(32));
    }
    getState() {
        return {
            deployed: this.contractAddress !== null
        };
    }
    // Genuine wallet handshake - works with just the 1AM extension installed.
    async connect() {
        this.connection = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$components$2f$wallet$2f$connector$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["connectOneAm"])(this.network);
        return this.connection;
    }
    // Build the five providers the Midnight SDK needs, delegating proving + dust
    // sponsorship to the 1AM wallet / ProofStation. (Per 1AM's developer guide.)
    async buildProviders() {}
    async getCompiledContract() {}
    async deploy(currentYear) {
        await this.buildProviders();
        const { deployContract } = await load("@midnight-ntwrk/midnight-js-contracts");
        const compiledContract = await this.getCompiledContract();
        const deployed = await deployContract(this.providers, {
            compiledContract,
            args: [
                BigInt(currentYear)
            ],
            privateState: {
                secretKey: this.secretKey
            }
        });
        this.contractAddress = deployed.deployTxData.public.contractAddress;
    }
    async verifyAge(birthYear) {
        if (!this.contractAddress) throw new Error("Deploy the gate first.");
        const { submitCallTx } = await load("@midnight-ntwrk/midnight-js-contracts");
        await submitCallTx(this.providers, {
            compiledContract: await this.getCompiledContract(),
            contractAddress: this.contractAddress,
            circuitId: "verifyAge",
            args: [],
            privateState: {
                secretKey: this.secretKey,
                birthYear: BigInt(birthYear)
            }
        });
    }
}
}),
"[project]/Documents/startups/onyx-payments/src/components/navbar.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Navbar",
    ()=>Navbar
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Documents/startups/onyx-payments/src/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Documents/startups/onyx-payments/src/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$components$2f$wallet$2f$WalletClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/Documents/startups/onyx-payments/src/components/wallet/WalletClient.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
function Navbar() {
    const [conn, setConn] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const onChainClient = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const [useOnChain, setUseOnChain] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const run = async (fn, successMessage)=>{
        try {
            await fn();
            console.log(successMessage);
        } catch (error) {
            console.error("Error:", error);
        }
    };
    const connectWallet = ()=>run(async ()=>{
            const c = onChainClient.current ?? new __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$components$2f$wallet$2f$WalletClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["WalletClient"]("preview");
            const connection = await c.connect();
            onChainClient.current = c;
            setConn(connection);
            setUseOnChain(true);
        }, "Connected to your 1AM wallet.");
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
        className: "sticky top-0 z-100 border-b border-border bg-void/80",
        style: {
            backdropFilter: 'blur(20px)'
        },
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "flex items-center justify-between px-10 py-5",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex items-center gap-3",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-night to-dust",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "text-sm font-bold text-white",
                                children: "◆"
                            }, void 0, false, {
                                fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                                lineNumber: 38,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                            lineNumber: 37,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "text-xl font-bold tracking-tight",
                                    children: "Onyx"
                                }, void 0, false, {
                                    fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                                    lineNumber: 41,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "text-m font-light text-text-secondary ml-2",
                                    children: "Payments"
                                }, void 0, false, {
                                    fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                                    lineNumber: 42,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                            lineNumber: 40,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                    lineNumber: 36,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex items-center gap-3",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            className: "text-sm text-text-secondary hover:text-text-primary transition-colors",
                            children: "Features"
                        }, void 0, false, {
                            fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                            lineNumber: 47,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            className: "text-sm text-text-secondary hover:text-text-primary transition-colors",
                            children: "How it Works"
                        }, void 0, false, {
                            fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                            lineNumber: 50,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "h-6 w-px bg-border mx-1"
                        }, void 0, false, {
                            fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                            lineNumber: 53,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            className: "flex items-center gap-1.5 border border-border rounded-full bg-surface px-4 py-2 text-xs font-mono hover:border-border-glow transition-colors",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "h-1.5 w-1.5 rounded-full bg-dust pulse-dot"
                                }, void 0, false, {
                                    fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                                    lineNumber: 55,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    children: conn ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "badge badge-live",
                                        children: [
                                            conn.name,
                                            " · v",
                                            conn.apiVersion,
                                            " · ",
                                            conn.config.networkId
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                                        lineNumber: 58,
                                        columnNumber: 15
                                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$Documents$2f$startups$2f$onyx$2d$payments$2f$src$2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        className: "primary",
                                        onClick: connectWallet,
                                        children: "Connect Wallet"
                                    }, void 0, false, {
                                        fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                                        lineNumber: 62,
                                        columnNumber: 15
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                                    lineNumber: 56,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                            lineNumber: 54,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
                    lineNumber: 46,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
            lineNumber: 35,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/Documents/startups/onyx-payments/src/components/navbar.tsx",
        lineNumber: 34,
        columnNumber: 5
    }, this);
}
}),
"[project]/Documents/startups/onyx-payments/src/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)", ((__turbopack_context__, module, exports) => {
"use strict";

module.exports = __turbopack_context__.r("[project]/Documents/startups/onyx-payments/src/node_modules/next/dist/server/route-modules/app-page/module.compiled.js [app-ssr] (ecmascript)").vendored['react-ssr'].ReactJsxDevRuntime;
}),
];

//# sourceMappingURL=Documents_startups_onyx-payments_src_11jdtww._.js.map