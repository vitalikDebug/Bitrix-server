import fetch from "node-fetch";

export const getDealFullData = async (dealId, authData) => {
    try {
        const domain = authData.domain

        let webhookUrl;

        if (domain === 'b24-271qj7.bitrix24.ru') {

            webhookUrl = process.env.PORTAL1_WEBHOOK

        } else if (domain === 'b24-qvxr4e.bitrix24.ru') {
            webhookUrl = process.env.PORTAL2_WEBHOOK
        } else {
            throw new Error(`Неизвестный домен: ${domain}`);
        }

        if (!webhookUrl) {
            throw new Error(`Не найден вебхук для домена: ${domain}`);
        }

        console.log(` Запрашиваю данные сделки #${dealId}...`);

        const method = 'crm.deal.get';
        const apiUrl = `${webhookUrl}${method}`;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                id: dealId
            })
        });

        if (!response.ok) {
            console.error(` HTTP ошибка: ${response.status} ${response.statusText}`);
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        if (result.error) {
            console.error('Ошибка Bitrix24 API:', result.error_description || result.error);
            throw new Error(result.error_description || result.error);
        }

        if (!result.result) {
            console.error(' Нет данных в ответе:', result);
            throw new Error('Нет данных в ответе от Bitrix24');
        }

        console.log(` Данные сделки #${dealId} получены успешно`);
        return result.result;

    } catch (error) {
        console.error(`Ошибка получения данных сделки #${dealId}:`, error.message);
        throw error;
    }
};


export const updateDeal = async (dealId, fields, authData) => {
    try {
        const domain = authData.domain;
        let webhookUrl;

        if (domain === 'b24-271qj7.bitrix24.ru') {
            webhookUrl = process.env.PORTAL1_WEBHOOK;
        } else if (domain === 'b24-qvxr4e.bitrix24.ru') {
            webhookUrl = process.env.PORTAL2_WEBHOOK;
        }

        const apiUrl = `${webhookUrl}crm.deal.update`;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                id: dealId,
                fields: fields
            })
        });

        return await response.json();
    } catch (error) {
        console.error('Ошибка обновления сделки:', error);
        throw error;
    }
};

export const getDealStageList = async (categoryId, authData) => {
    try {
        const domain = authData.domain;
        let webhookUrl;

        if (domain === 'b24-271qj7.bitrix24.ru') {
            webhookUrl = process.env.PORTAL1_WEBHOOK;
        } else if (domain === 'b24-qvxr4e.bitrix24.ru') {
            webhookUrl = process.env.PORTAL2_WEBHOOK;
        }

        const apiUrl = `${webhookUrl}crm.dealcategory.stage.list`;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                id: categoryId
            })
        });

        const result = await response.json();
        return result.result || [];
    } catch (error) {
        console.error('Ошибка получения списка стадий:', error);
        return [];
    }
};



export const getCategoryList = async (authData) => {
    try {
        const domain = authData.domain;
        let webhookUrl;

        if (domain === 'b24-271qj7.bitrix24.ru') {
            webhookUrl = process.env.PORTAL1_WEBHOOK;
        } else if (domain === 'b24-qvxr4e.bitrix24.ru') {
            webhookUrl = process.env.PORTAL2_WEBHOOK;
        }

        const apiUrl = `${webhookUrl}crm.category.list`
        const response = await fetch(apiUrl, {
            entityTypeId: 2
        })
        return await response.json()
    } catch (err) {

    }

}