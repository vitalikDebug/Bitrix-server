import dotenv from "dotenv";
import { getDealFullData, getDealStageList } from "../utils/bitrixApi.js";
import { handleDealStageChange } from "../utils/dealHandlers.js";
import { createSimpleDeal } from "../utils/simpleSync.js";

dotenv.config();

const dealStageHistory = {};
const webhookLogs = [];

export const handleBitrixWebhook = async (req, res) => {
    try {
        console.log("=== GET WEBHOOK FROM BITRIX24 ===");
        let data = req.body;
        if (typeof data === "string") {
            try {
                data = JSON.parse(data);
            } catch (e) {
                const parsedData = {};
                const pairs = data.split("&");
                for (const pair of pairs) {
                    const [key, value] = pair.split("=");
                    if (key && value !== undefined) {
                        const decodedValue = decodeURIComponent(value);
                        try {
                            parsedData[key] = JSON.parse(decodedValue);
                        } catch {
                            parsedData[key] = decodedValue;
                        }
                    }
                }
                data = parsedData;
            }
        }
        if (data.auth?.domain === "b24-qvxr4e.bitrix24.ru") {
            return res.json({
                success: true,
                message: "Webhook from target portal ignored",
                timestamp: new Date().toISOString(),
            });
        }
        console.log(JSON.stringify(data, null, 2));
        const logEntry = {
            timestamp: new Date().toISOString(),
            method: req.method,
            url: req.url,
            headers: {
                "content-type": req.headers["content-type"],
                "user-agent": req.headers["user-agent"],
                "x-bitrix-token": req.headers["x-bitrix-token"] || "нет токена",
            },
            rawBody: req.body,
            parsedData: data,
            ip: req.ip || req.connection.remoteAddress,
        };

        webhookLogs.push(logEntry);
        if (data && data.event && data.data?.FIELDS?.ID) {
            const dealId = data.data.FIELDS.ID;
            console.log("- Event:", data.event);
            console.log("- Domain:", data.auth?.domain || "missed");
            console.log("- ID deal:", dealId);
            try {
                const dealFullData = await getDealFullData(dealId, data.auth);

                console.log("\n FULL DATE DEAL:");
                console.log("=============================================");
                console.log(`ID: ${dealFullData.ID}`);
                console.log(`TITLE: "${dealFullData.TITLE}"`);
                console.log(`CURRENT STAGE: ${dealFullData.STAGE_ID}`);
                console.log(`STAGE ID: ${dealFullData.CATEGORY_ID}`);
                console.log(`ASSIGNED ID: ${dealFullData.ASSIGNED_BY_ID}`);
                console.log(
                    `SUM: ${dealFullData.OPPORTUNITY} ${dealFullData.CURRENCY_ID}`
                );
                console.log("=============================================");
                logEntry.fullDealData = dealFullData;
                const stageCheck = hasStageChanged(
                    dealId,
                    data.auth.domain,
                    dealFullData.STAGE_ID
                );
                const shouldCreateDeal =
                    data.event === "ONCRMDEALADD" ||
                    (data.event === "ONCRMDEALUPDATE" && stageCheck.changed) ||
                    data.event === "ONCRMDEALMOVETOCATEGORY";

                if (shouldCreateDeal) {
                    try {
                        const result = await createSimpleDeal(dealFullData, data.auth);

                        console.log(`CREATE NEW DEAL`);
                        console.log(`ID NEW DEAL: ${result.newDealId}`);
                        console.log(`TITLE: "${result.title}"`);

                        logEntry.syncResult = result;
                        logEntry.success = true;
                        res.json({
                            success: true,
                            message: "Deal created in second portal",
                            timestamp: new Date().toISOString(),
                            stageChanged: stageCheck.changed,
                            oldStage: stageCheck.oldStage,
                            newStage: dealFullData.STAGE_ID,
                            source: {
                                dealId: dealId,
                                title: dealFullData.TITLE,
                                domain: data.auth.domain,
                                event: data.event,
                            },
                            target: {
                                dealId: result.newDealId,
                                title: result.title,
                                domain: result.targetDomain,
                            },
                        });
                    } catch (syncError) {
                        console.error(`ERROR CREATED NEW DEAL: ${syncError.message}`);
                        logEntry.error = syncError.message;
                        logEntry.success = false;

                        res.json({
                            success: false,
                            error: syncError.message,
                            timestamp: new Date().toISOString(),
                        });
                    }
                } else {
                    console.log(`\nℹSTAGE NOT CHANGED`);

                    res.json({
                        success: true,
                        message: "Deal updated but stage not changed",
                        timestamp: new Date().toISOString(),
                        stageChanged: false,
                        currentStage: dealFullData.STAGE_ID,
                    });
                }
            } catch (error) {
                console.error(error.message);
                logEntry.error = error.message;

                res.json({
                    success: true,
                    message: "Webhook received but error getting deal data",
                    timestamp: new Date().toISOString(),
                    error: error.message,
                });
            }
        } else {
            res.json({
                success: true,
                message: "Webhook received",
                timestamp: new Date().toISOString(),
            });
        }
    } catch (error) {
        webhookLogs.push({
            timestamp: new Date().toISOString(),
            error: error.message,
            body: req.body,
        });

        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: new Date().toISOString(),
        });
    }
};

export const getWebhookLogs = async (req, res) => {
    try {
        res.json({
            success: true,
            count: webhookLogs.length,
            logs: webhookLogs.reverse(),
            lastUpdate:
                webhookLogs.length > 0
                    ? webhookLogs[webhookLogs.length - 1].timestamp
                    : "NO DATE",
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
};

export const clearWebhookLogs = async (req, res) => {
    try {
        const count = webhookLogs.length;
        webhookLogs.length = 0;

        res.json({
            success: true,
            message: `CLEAR LOGS: ${count}`,
            deletedCount: count,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
};

export const checkToken = async (req, res) => {
    try {
        const token = req.headers["x-bitrix-token"] || req.query.token;

        res.json({
            success: true,
            tokenReceived: !!token,
            tokenValue: token ? "HIDDEN" : "NOT RECEIVED",
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
};

export const getDealInfo = async (req, res) => {
    try {
        const { id } = req.params;
        const { domain } = req.query;

        if (!id) {
            return res.status(400).json({
                success: false,
                error: "NOC RECEIVED",
            });
        }

        const authData = {
            domain: domain || "b24-271qj7.bitrix24.ru",
            client_endpoint: `https://${domain || "b24-271qj7.bitrix24.ru"}/rest/`,
            application_token: process.env.PORTAL1_OUTGOING_TOKEN,
        };

        const dealData = await getDealFullData(id, authData);

        res.json({
            success: true,
            deal: dealData,
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: new Date().toISOString(),
        });
    }
};

const hasStageChanged = (dealId, domain, newStage) => {
    const key = `${domain}_${dealId}`;
    const oldStage = dealStageHistory[key];

    if (!oldStage) {
        dealStageHistory[key] = newStage;
        return { changed: true, oldStage: null, newStage };
    }

    if (oldStage !== newStage) {
        dealStageHistory[key] = newStage;
        return { changed: true, oldStage, newStage };
    }

    return { changed: false, oldStage, newStage };
};
