import fs from 'fs';
import path from 'path';

export const logStageChange = (dealId, domain, oldStage, newStage, dealTitle) => {
    const logDir = path.join(process.cwd(), 'logs');
    if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
    }

    const logFile = path.join(logDir, 'stage-changes.json');

    const logEntry = {
        timestamp: new Date().toISOString(),
        dealId,
        domain,
        oldStage,
        newStage,
        dealTitle,
        type: 'STAGE_CHANGE'
    };

    let logs = [];
    if (fs.existsSync(logFile)) {
        const data = fs.readFileSync(logFile, 'utf8');
        logs = JSON.parse(data);
    }

    logs.push(logEntry);

    if (logs.length > 1000) {
        logs = logs.slice(-1000);
    }

    fs.writeFileSync(logFile, JSON.stringify(logs, null, 2));

    console.log(`Изменение стадии записано в лог`);
};