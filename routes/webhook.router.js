// routes/webhook.router.js
import express from 'express';
import {
    handleBitrixWebhook,
    getWebhookLogs,
    clearWebhookLogs,
    checkToken,
    getDealInfo
} from '../controllers/webhook.controller.js';

const router = express.Router();

router.post('/webhook', handleBitrixWebhook);
router.get('/check-token', checkToken);
router.get('/logs', getWebhookLogs);
router.delete('/logs', clearWebhookLogs);
// router.get('/test', testSimpleWebhook);
router.get('/deal/:id', getDealInfo);

export default router;