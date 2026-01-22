import axios from "axios";

export default class Bitrix24API {
    constructor(
        webhookUrl = "https://b24-271qj7.bitrix24.ru/rest/1/z4vmt72b9rz8hbjn/",
        portalName
    ) {
        if (!webhookUrl) {
            console.error(" Bitrix24API: webhookUrl не указан!");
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
            const res = await this.client.post(method, data);
            return res.data;
        } catch (error) {
            console.log(error);
        }
    }

    async getDealFields() {
        try {
            const result = await this.makeRequest("crm.deal.fields", {});
            return result.result || result;
        } catch (err) {
            console.log(err);
            throw err;
        }
    }

    async getDeals(options = {}) {
        const { funnelId = 0, limit = 50, offset = 0 } = options;

        return this.makeRequest("crm.deal.list", {
            filter: { CATEGORY_ID: funnelId },
            select: [
                "ID",
                "TITLE",
                "STAGE_ID",
                "OPPORTUNITY",
                "DATE_CREATE",
                "TYPE_ID",
                "CATEGORY_ID",
                "CURRENCY_ID",
                "COMPANY_ID",
                "CONTACT_ID",
                "SOURCE_ID",
                "SOURCE_DESCRIPTION",
                "COMMENTS",
                "BEGINDATE",
                "CLOSEDATE",
                "ASSIGNED_BY_ID",
                "PROBABILITY",
            ],
            order: { DATE_CREATE: "DESC" },
            start: offset,
        });
    }

    async getDealsFullInfo(options = {}) {
        try {
            const dealResponse = await this.getDeals(options);
            const deals = dealResponse.result;

            const fieldsResponse = await this.getDealFields();

            const extendedDeals = deals.map((deal) => ({
                ...deal,
                filedInfo: fieldsResponse,
            }));

            return {
                deals: extendedDeals,
                fields: fieldsResponse,
                total: dealResponse.total || deals.length,
            };
        } catch (err) {
            console.log(err);
        }
    }

    async createNewDeal(dealData) {
        try {
            console.log("Try to create new Deal");

            const normalizedData = this.prepareDealData(dealData);

            const result = await this.makeRequest("crm.deal.add", {
                fields: normalizedData.fields,
                params: normalizedData.params || {},
            });

            return result;
        } catch (error) {
            console.log(error);
        }
    }

    prepareDealData(dealData) {
        const now = new Date();
        const after10Days = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);

        const defaultFields = {
            TITLE: dealData.TITLE || "Новая сделка",
            TYPE_ID: "SALE",
            CATEGORY_ID: 0,
            STAGE_ID: "NEW",
            IS_RECURRING: "N",
            IS_RETURN_CUSTOMER: "N",
            IS_REPEATED_APPROACH: "N",
            PROBABILITY: 50,
            CURRENCY_ID: "RUB",
            OPPORTUNITY: "0.00",
            IS_MANUAL_OPPORTUNITY: "N",
            TAX_VALUE: 0,
            OPENED: "Y",
            CLOSED: "N",
            BEGINDATE: now.toISOString(),
            CLOSEDATE: after10Days.toISOString(),
            COMMENTS: "",
            SOURCE_ID: "SELF",
            SOURCE_DESCRIPTION: "Создано через REST API",
            ADDITIONAL_INFO: "",
            UTM_SOURCE: "",
            UTM_MEDIUM: "",
            REGISTER_SONET_EVENT: "N",
        };

        const fields = {
            ...defaultFields,
            ...dealData,
        };

        this.convertDataTypes(fields);

        return {
            fields: fields,
            params: {
                REGISTER_SONET_EVENT: fields.REGISTER_SONET_EVENT || "N",
            },
        };
    }

    convertDataTypes(fields) {
        if (fields.OPPORTUNITY !== undefined) {
            if (typeof fields.OPPORTUNITY === "number") {
                fields.OPPORTUNITY = fields.OPPORTUNITY.toFixed(2);
            } else if (typeof fields.OPPORTUNITY === "string") {
                const num = parseFloat(fields.OPPORTUNITY);
                if (!isNaN(num)) {
                    fields.OPPORTUNITY = num.toFixed(2);
                }
            }
        }

        if (fields.PROBABILITY !== undefined)
            fields.PROBABILITY = parseInt(fields.PROBABILITY);

        if (fields.CATEGORY_ID !== undefined)
            fields.CATEGORY_ID = parseInt(fields.CATEGORY_ID);

        if (fields.COMPANY_ID !== undefined)
            fields.COMPANY_ID = parseInt(fields.COMPANY_ID);

        if (fields.CONTACT_IDS !== undefined) {
            if (typeof fields.CONTACT_IDS === "string") {
                try {
                    fields.CONTACT_IDS = JSON.parse(fields.CONTACT_IDS);
                } catch {
                    fields.CONTACT_IDS = [parseInt(fields.CONTACT_IDS)].filter(Boolean);
                }
            } else if (Array.isArray(fields.CONTACT_IDS)) {
                fields.CONTACT_IDS = fields.CONTACT_IDS.map((id) =>
                    parseInt(id)
                ).filter(Boolean);
            }
        }

        Object.keys(fields).forEach((key) => {
            if (typeof fields[key] === "boolean") {
                fields[key] = fields[key] ? "Y" : "N";
            }
        });
    }
}
