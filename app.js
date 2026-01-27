import express from "express";
import dotenv from "dotenv";
import webhookRoutes from "./routes/webhook.router.js";
import simpleRoutes from "./routes/simple.router.js";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use(express.urlencoded({ extended: true }));


app.use((req, res, next) => {
    console.log(`\n📨 ${new Date().toLocaleString()} - ${req.method} ${req.url}`);
    console.log("Headers:", {
        'content-type': req.headers['content-type'],
        'user-agent': req.headers['user-agent'],
        'x-bitrix-token': req.headers['x-bitrix-token'] || 'не указан'
    });
    next();
});

app.use('/api/bitrix', webhookRoutes);
app.use('/api/simple', simpleRoutes);

app.get('/', (req, res) => {
    res.json({
        service: "Bitrix24 Webhook Server",
        version: "2.0.0",
        status: "running",
        endpoints: {
            fullVersion: {
                webhook: "POST /api/bitrix/webhook",
                logs: "GET /api/bitrix/logs",
                test: "GET /api/bitrix/test"
            },
            simpleVersion: {
                webhook: "POST /api/simple/webhook",
                logs: "GET /api/simple/logs",
                test: "GET /api/simple/test",
                testConnection: "GET /api/simple/test-connection"
            }
        },
        description: {
            simpleVersion: "При каждом вебхуке создает новую сделку во втором портале",
            fullVersion: "Полная версия с логикой синхронизации"
        },
        timestamp: new Date().toISOString()
    });
});


app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: "Route not found",
        availableRoutes: {
            home: "GET /",
            webhook: "POST /api/bitrix/webhook",
            logs: "GET /api/bitrix/logs"
        }
    });
});

// Обработчик ошибок
app.use((err, req, res, next) => {
    console.error("Ошибка сервера:", err);
    res.status(500).json({
        success: false,
        error: err.message,
        timestamp: new Date().toISOString()
    });
});

// Запуск сервера
app.listen(PORT, () => {
    console.log("\n" + "=".repeat(50));
    console.log("Сервер запущен!");
    console.log("=".repeat(50));
    console.log(`Local URL: http://localhost:${PORT}`);
    console.log(`Ngrok URL: https://intercellular-bernita-nonauthoritatively.ngrok-free.dev`);
    console.log(`Webhook URL: https://intercellular-bernita-nonauthoritatively.ngrok-free.dev/api/bitrix/webhook`);

    console.log("=".repeat(50) + "\n");
});