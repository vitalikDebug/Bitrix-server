export const validateWebhookToken = (req) => {
    const token = req.headers['x-bitrix-token'];

    if (!token) {
        console.warn(' Токен не предоставлен');
        return false;
    }

    const validTokens = [
        process.env.PORTAL1_OUTGOING_TOKEN,
        process.env.PORTAL2_OUTGOING_TOKEN
    ].filter(Boolean);

    const isValid = validTokens.includes(token);

    if (!isValid) {
        console.warn(`⚠️ Неверный токен: ${token.substring(0, 10)}...`);
    }

    return isValid;
};