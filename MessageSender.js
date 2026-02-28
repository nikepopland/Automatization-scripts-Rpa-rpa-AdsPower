const puppeteer = require('puppeteer');
const axios = require('axios');

// Настройки
const ADSPOWER_API = "http://local.adspower.net:50325";
const PROFILE_ID = "k19gbb67"; 

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runMessageSender(userId, messageText) {
    try {
        console.log(`[INFO] Запускаю профиль AdsPower: ${PROFILE_ID}...`);
        
        // 1. Запуск
        const startUrl = `${ADSPOWER_API}/api/v1/browser/start?user_id=${PROFILE_ID}&open_tabs=1&headless=0`;
        const response = await axios.get(startUrl);
        const wsUrl = response.data.data.ws.puppeteer;

        const browser = await puppeteer.connect({ browserWSEndpoint: wsUrl, defaultViewport: null });
        const pages = await browser.pages();
        const page = pages[0] || await browser.newPage();
        
        // URL Чата (прямая ссылка)
        const chatUrl = `https://www.facebook.com/messages/t/${userId}`;
        console.log(`[INFO] Перехожу в чат с пользователем: ${chatUrl}...`);
        await page.goto(chatUrl, { waitUntil: 'networkidle2' });
        await sleep(5000);

        // 3. Поиск поля ввода
        console.log(`[SEARCH] Ищу поле ввода сообщения...`);
        
        // Селекторы (EN) - часто это div с contenteditable=true
        // role="textbox" aria-label="Message"
        const inputSelector = 'div[role="textbox"][aria-label="Message"], div[role="textbox"][aria-label="Type a message"]';
        
        // XPath
        const inputs = await page.evaluateHandle((xpath) => {
                const res = document.evaluate(xpath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
                const results = [];
                for (let i = 0; i < res.snapshotLength; i++) results.push(res.snapshotItem(i));
                return results;
            }, "//div[@role='textbox'][contains(@aria-label, 'Message')] | //div[@role='textbox'][contains(@aria-label, 'Type a message')]");
        
        if (inputs.length > 0) {
            console.log(`[ACTION] Кликаю на поле ввода...`);
            await inputs[0].click();
            await sleep(1000);
            
            // 4. Ввод текста
            console.log(`[ACTION] Ввожу текст...`);
            await page.keyboard.type(messageText, { delay: 100 });
            await sleep(2000);
            
            // 5. Отправка (Enter)
            console.log(`[ACTION] Жму Enter...`);
            await page.keyboard.press('Enter');
            console.log(`[SUCCESS] Сообщение отправлено!`);
            await sleep(3000);
            
        } else {
            console.log(`[WARN] Не нашел поле ввода сообщения.`);
        }

        console.log(`\n[DONE] Завершено.`);
        // await browser.disconnect();

    } catch (error) {
        console.error(`[ERROR] ${error.message}`);
    }
}

// CLI
const args = process.argv.slice(2);
if (args.length >= 2) {
    runMessageSender(args[0], args[1]);
} else {
    console.log("Usage: node MessageSender.js <USER_ID> <MESSAGE>");
}
