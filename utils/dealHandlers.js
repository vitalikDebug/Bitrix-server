// utils/dealHandlers.js
import fetch from 'node-fetch';
import { getDealFullData } from './bitrixApi.js';

const STAGE_NAMES = {
    'FOR_PROCESSING': 'На обработку',
    'SELECTION_AND_INVOICE': 'Выбор и счет',
    'PAYMENT': 'Оплата',
    'CLARIFICATION_OF_DETAILS': 'Уточнение деталей',
    'VICTORY': 'Победа',
    'DEAL_FILED': 'Сделка провалена',
};

export const handleDealStageChange = async (dealData, authData) => {
    try {
        const { ID, TITLE, STAGE_ID, CATEGORY_ID, MOVED_TIME, MOVED_BY_ID } = dealData;
        const stageName = STAGE_NAMES[STAGE_ID] || STAGE_ID;

        console.log(`Сделка #${ID}: "${TITLE}"`);
        console.log(`Стадия: ${stageName}`);
        console.log(`Воронка ID: ${CATEGORY_ID}`);
        console.log(`Дата смены: ${MOVED_TIME}`);
        console.log(`Изменено пользователем ID: ${MOVED_BY_ID}`);

        await sendNotification(dealData);
        await syncWithExternalSystems(dealData, authData);
        await logToDatabase(dealData, authData);
        await sendToOtherPortal(dealData, authData);

        return {
            processed: true,
            dealId: ID,
            stageChanged: true,
            timestamp: new Date().toISOString()
        };

    } catch (error) {
        console.error(`Ошибка обработки сделки:`, error.message);
        throw error;
    }
};

const sendNotification = async (dealData) => {
};

const syncWithExternalSystems = async (dealData, authData) => {
};

const logToDatabase = async (dealData, authData) => {
};

const sendToOtherPortal = async (dealData, authData) => {
};


export const getStageName = (stageId) => {
    return STAGE_NAMES[stageId] || stageId;
};

export const formatDate = (dateString) => {
    if (!dateString) return 'не указана';
    const date = new Date(dateString);
    return date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};