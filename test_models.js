require('dotenv').config();
const Groq = require('groq-sdk');
const fs = require('fs');

async function test() {
    try {
        const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
        const models = await groq.models.list();
        fs.writeFileSync('models.json', JSON.stringify(models.data.map(m => m.id), null, 2));
    } catch (e) {
        console.error("Error", e.message);
    }
}
test();
