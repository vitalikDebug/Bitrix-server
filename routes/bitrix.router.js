import express from 'express';
import {
    getDeals,
    createDeal,
    testCreateDeal
} from '../controllers/bitrix.controller.js';

const router = express.Router();

router.get('/createDeal', getDeals);
router.post('/createDeal', createDeal);
router.post('/test-create', testCreateDeal);

export default router;