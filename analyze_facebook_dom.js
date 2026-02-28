const puppeteer = require('puppeteer');
const axios = require('axios');
const fs = require('fs');

const ADSPOWER_API = "http://local.adspower.net:50325";
const PROFILE_ID = "k19gbb67"; // Robert Kłowski
const TARGET_URL = "https://www.facebook.com/"; // Main Feed

async function analyzePage() {
    try {
        console.log(`[INFO] Запускаю профиль AdsPower: ${PROFILE_ID}...`);
        
        const startUrl = `${ADSPOWER_API}/api/v1/browser/start?user_id=${PROFILE_ID}&open_tabs=1&headless=0`;
        const response = await axios.get(startUrl);
        const wsUrl = response.data.data.ws.puppeteer;
        
        console.log(`[SUCCESS] WS URL: ${wsUrl}`);

        const browser = await puppeteer.connect({ browserWSEndpoint: wsUrl, defaultViewport: null });
        const pages = await browser.pages();
        const page = pages[0] || await browser.newPage();
        
        console.log(`[INFO] Перехожу на ${TARGET_URL}...`);
        await page.goto(TARGET_URL, { waitUntil: 'networkidle2', timeout: 60000 });
        
        console.log(`[WAIT] Ждем 10 секунд загрузку ленты...`);
        await new Promise(r => setTimeout(r, 10000));

        // Скроллим чуть-чуть
        await page.evaluate(() => window.scrollBy(0, 500));
        await new Promise(r => setTimeout(r, 3000));

        // Сохраняем HTML
        const html = await page.content();
        fs.writeFileSync('facebook_feed.html', html);
        console.log(`[SUCCESS] HTML сохранен в facebook_feed.html`);

    } catch (error) {
        console.error(`[ERROR] ${error.message}`);
    }
}

analyzePage();
