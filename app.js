import express from "express"
// import cors from "cors"
import dotenv from "dotenv"
import bitrixRouter from "./routes/bitrix.router.js"

dotenv.config()

const app = express()

app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    console.log('Content-Type:', req.headers['content-type']);
    console.log('Content-Length:', req.headers['content-length']);

    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => {
        req.rawBody = Buffer.concat(chunks).toString();
        console.log('Raw body received:', req.rawBody);
    });

    next();
});

app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/api/bitrix', bitrixRouter)

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`api server running on port ${PORT}`)
})

export default app
