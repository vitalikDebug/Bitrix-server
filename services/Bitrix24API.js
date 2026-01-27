import axios from "axios";

export default class Bitrix24API {
    constructor(webhookUrl, portalName) {
        if (!webhookUrl) {
            console.error("Bitrix24API: webhookUrl не указан!");
            throw new Error("Webhook URL обязателен");
        }

        this.webhook = webhookUrl;
        this.portalName = portalName;
        this.client = axios.create({
            baseURL: this.webhook,
            timeout: 30000,
            headers: {
                "Content-Type": "application/json",
                "User-Agent": "Bitrix24-Sync/1.0",
            },
        });
    }

    async makeRequest(method, data = {}) {
        try {
            console.log(`[${this.portalName}] Запрос к ${method}`);
            const res = await this.client.post(method, data);

            if (res.data.error) {
                console.error(`[${this.portalName}] Ошибка API:`, res.data.error);
                throw new Error(res.data.error_description || res.data.error);
            }

            return res.data;
        } catch (error) {
            console.error(`[${this.portalName}] Ошибка запроса:`, {
                message: error.message,
                status: error.response?.status,
                data: error.response?.data
            });
            throw error;
        }
    }

    async getDealById(dealId) {
        return this.makeRequest("crm.deal.get", { id: dealId });
    }

    async createDeal(dealData) {
        return this.makeRequest("crm.deal.add", { fields: dealData });
    }

    async getDealFields() {
        return this.makeRequest("crm.deal.fields", {});
    }
}