// controllers/simpleWebhook.controller.js
import dotenv from "dotenv";
import { getDealFullData } from "../utils/bitrixApi.js";
import { createSimpleDeal } from "../utils/simpleSync.js";
import path from "path";
import fs from "fs";

dotenv.config();

const simpleLogs = [];
const dealStageHistory = {};

const hasStageChanged = (dealId, domain, newStage) => {
    const key = `${domain}_${dealId}`;
    const oldStage = dealStageHistory[key];

    if (!oldStage) {
        dealStageHistory[key] = newStage;
        return true;
    }

    if (oldStage !== newStage) {
        dealStageHistory[key] = newStage;
        return true;
    }
    return false;
};

export const handleSimpleWebhook = async (req, res) => {
    try {
        let data = req.body;

        if (
            typeof data === "string" &&
            req.headers["content-type"] === "application/x-www-form-urlencoded"
        ) {
            try {
                const jsonMatch = data.match(/\{.*\}/);
                if (jsonMatch) {
                    data = JSON.parse(jsonMatch[0]);
                } else {
                    const parsed = {};
                    data.split("&").forEach((pair) => {
                        const [key, value] = pair.split("=");
                        if (key && value !== undefined) {
                            try {
                                parsed[key] = JSON.parse(decodeURIComponent(value));
                            } catch {
                                parsed[key] = decodeURIComponent(value);
                            }
                        }
                    });
                    data = parsed;
                }
            } catch (e) {
                console.error(e.message);
            }
        }
        if (data.auth?.domain === "b24-qvxr4e.bitrix24.ru") {
            return res.json({
                success: true,
                message: "Webhook from target portal",
                timestamp: new Date().toISOString(),
            });
        }
        if (data && data.event) {
            if (data.data?.FIELDS?.ID) {
                const dealId = data.data.FIELDS.ID;
                try {
                    const dealData = await getDealFullData(dealId, data.auth);
                    const currentStage = dealData.STAGE_ID;

                    const logEntry = {
                        timestamp: new Date().toISOString(),
                        sourceDealId: dealId,
                        sourceDealTitle: dealData.TITLE,
                        sourceDomain: data.auth.domain,
                        receivedData: data,
                    };

                    simpleLogs.push(logEntry);

                    const stageChanged = hasStageChanged(
                        dealId,
                        data.auth.domain,
                        currentStage
                    );

                    if (stageChanged) {
                        const result = await createSimpleDeal(dealData, data.auth);

                        logEntry.syncResult = result;
                        logEntry.success = true;
                        logEntry.stageChanged = true;
                        logEntry.oldStage =
                            dealStageHistory[`${data.auth.domain}_${dealId} || '?`];
                        logEntry.newStage = currentStage;
                        res.json({
                            success: true,
                            message: "Deal stage changed - created in second portal",
                            stageChanged: true,
                            oldStage: logEntry.oldStage,
                            newStage: currentStage,
                            timestamp: new Date().toISOString(),
                            source: {
                                dealId: dealId,
                                title: dealData.TITLE,
                                domain: data.auth.domain,
                            },
                            target: {
                                dealId: result.newDealId,
                                title: result.title,
                                domain: result.targetDomain,
                            },
                        });
                    } else {
                        console.log(`Stage didn't change`);

                        logEntry.stageChanged = false;
                        logEntry.currentStage = currentStage;

                        res.json({
                            success: true,
                            message: "Deal update but stage not changed",
                            stageChanged: false,
                            currentStage: currentStage,
                        });
                    }
                } catch (dealError) {
                    console.error(`${dealError.message}`);

                    res.json({
                        success: false,
                        error: dealError.message,
                        timestamp: new Date().toISOString(),
                    });
                }
            } else {
                res.json({
                    success: true,
                    message: "Webhook received, but no deal ID found",
                    timestamp: new Date().toISOString(),
                });
            }
        } else {
            res.json({
                success: true,
                message: "Webhook received",
                timestamp: new Date().toISOString(),
            });
        }

        console.log("\n" + "=".repeat(60));
        console.log("END");
        console.log("=".repeat(60) + "\n");
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            error: error.message,
            timestamp: new Date().toISOString(),
        });
    }
};

export const getSimpleLogs = async (req, res) => {
    try {
        const successCount = simpleLogs.filter((log) => log.success).length;
        const errorCount = simpleLogs.filter((log) => !log.success).length;

        res.json({
            success: true,
            total: simpleLogs.length,
            success: successCount,
            errors: errorCount,
            logs: simpleLogs.reverse().slice(0, 50),
            lastUpdate:
                simpleLogs.length > 0 ? simpleLogs[0].timestamp : "нет данных",
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
};


// export const testSimpleWebhook = async (req, res) => {
//     try {
//         const testData = {
//             event: "ONCRMDEALUPDATE",
//             data: {
//                 FIELDS: {
//                     ID: "32",
//                 },
//             },
//             auth: {
//                 domain: "b24-271qj7.bitrix24.ru",
//                 client_endpoint: "https://b24-271qj7.bitrix24.ru/rest/",
//                 application_token: process.env.PORTAL1_OUTGOING_TOKEN,
//             },
//         };
//         const mockReq = {
//             method: "POST",
//             url: "/api/simple/webhook",
//             headers: {
//                 "content-type": "application/x-www-form-urlencoded",
//             },
//             body:
//                 `event=${encodeURIComponent(JSON.stringify(testData.event))}&` +
//                 `data=${encodeURIComponent(JSON.stringify(testData.data))}&` +
//                 `auth=${encodeURIComponent(JSON.stringify(testData.auth))}`,
//         };

//         const mockRes = {
//             json: (data) => {
//                 console.log("Ответ от обработчика:", JSON.stringify(data, null, 2));
//                 return data;
//             },
//         };

//         await handleSimpleWebhook(mockReq, mockRes);

//         res.json({
//             success: true,
//             message: "Тестовый вебхук отправлен",
//             testData: testData,
//         });
//     } catch (error) {
//         console.error("Ошибка тестового вебхука:", error);
//         res.status(500).json({
//             success: false,
//             error: error.message,
//         });
//     }
// };

export const getStageHistory = async (req, res) => {
    try {
        const logFile = path.join(process.cwd(), "logs", "stage-changes.json");

        let stageLogs = [];
        if (fs.existsSync(logFile)) {
            const data = fs.readFileSync(logFile, "utf8");
            stageLogs = JSON.parse(data);
        }

        const currentStates = Object.entries(stageStorage).map(([key, stage]) => {
            const [domain, dealId] = key.split("_");
            return { domain, dealId, stage };
        });

        res.json({
            success: true,
            currentStates: currentStates,
            totalCurrent: currentStates.length,
            stageChanges: stageLogs.reverse().slice(0, 100),
            totalChanges: stageLogs.length,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
};
