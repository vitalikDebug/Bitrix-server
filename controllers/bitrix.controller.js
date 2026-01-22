import axios from "axios";
import Bitrix24API from "../services/Bitrix24API.js";
import dotenv from "dotenv";

dotenv.config();

const webhook = process.env.PORTAL1_WEBHOOK;
const portalName = process.env.PORTAL1_NAME;

const webhook2 = process.env.PORTAL2_WEBHOOK;
const portalName2 = process.env.PORTAL2_NAME;

console.log(`webhook1 -`, webhook);
console.log(`webhook2 -`, webhook2);

const bitrixApi = new Bitrix24API(webhook, portalName);
const bitrixApi2 = new Bitrix24API(webhook2, portalName2);

function getApiByPortal(portalName) {
    switch (portalName?.toLowerCase()) {
        case "laytar":
            return bitrixApi;
        case "bitrix24":
            return bitrixApi2;
        default:
            return bitrixApi;
    }
}

export const testConnector = async (req, res) => {
    try {
        const result = await bitrixApi.testConnector();
        res.json(result.data);
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: error.message,
        });
    }
};

export const getDeals = async (req, res) => {
    try {
        console.log("staring get full deal list");
        console.log(`query params`, req.query);

        const { funnelId = 0, limit = 50, offset = 0 } = req.query;

        let result;

        result = await bitrixApi.getDealsFullInfo({
            funnelId: parseInt(funnelId),
            limit: parseInt(limit),
            offset: parseInt(offset),
        });

        console.log("=== GET DEALS END ===");

        res.status(200).json(result);
    } catch (error) {
        console.error(error);
    }
};

export const createDeal = async (req, res) => {
    try {
        console.log("=== CREATE DEAL ===");

        // Логирование входящих данных
        console.log("Headers:", req.headers);
        console.log("Method:", req.method);
        console.log("URL:", req.url);
        console.log("Query params:", req.query);

        // Проверяем, есть ли raw body
        if (req.rawBody) {
            console.log("Raw body from middleware:", req.rawBody);
        }

        console.log("Parsed body (req.body):", req.body);
        console.log("Type of req.body:", typeof req.body);

        const dealData = req.body;

        console.log("Deal data:", dealData);

        if (!dealData || !dealData.TITLE) {
            return res.status(400).json({
                success: false,
                error: "TITLE is required. Received body: " + JSON.stringify(dealData)
            });
        }

        const { portal = portalName2 } = req.query;
        const api = getApiByPortal(portal);

        const dataForBitrix = {
            TITLE: dealData.TITLE,
            OPPORTUNITY: dealData.OPPORTUNITY || "10000",
            STAGE_ID: "NEW",
            TYPE_ID: "SALE",
            CATEGORY_ID: "0",
            CURRENCY_ID: "RUB",
            ASSIGNED_BY_ID: "1",
        };

        const result = await api.createNewDeal(dataForBitrix);

        res.json({
            success: true,
            dealId: result?.result,
            data: dataForBitrix,
        });
    } catch (error) {
        console.error("Error:", error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

export const testCreateDeal = async (req, res) => {
    try {

        const testData = {
            TITLE: "Тестовая сделка",
            OPPORTUNITY: "5000"
        };

        const { portal = portalName2 } = req.query;
        const api = getApiByPortal(portal);

        const dataForBitrix = {
            TITLE: testData.TITLE,
            OPPORTUNITY: testData.OPPORTUNITY || "10000",
            STAGE_ID: "NEW",
            TYPE_ID: "SALE",
            CATEGORY_ID: "0",
            CURRENCY_ID: "RUB",
            ASSIGNED_BY_ID: "1",
        };

        const result = await api.createNewDeal(dataForBitrix);

        res.json({
            success: true,
            dealId: result?.result,
            data: dataForBitrix,
            message: "Тестовая сделка создана"
        });
    } catch (error) {
        console.error("Error:", error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
};
