// routes/simple.router.js
import express from 'express';
import {
    handleSimpleWebhook,
    getSimpleLogs,
    getStageHistory
} from '../controllers/simpleWebhook.controller.js';

const router = express.Router();

router.post('/webhook', handleSimpleWebhook);
router.get('/logs', getSimpleLogs);
// router.get('/test', testSimpleWebhook);
router.get('/stage-history', getStageHistory)

export default router;