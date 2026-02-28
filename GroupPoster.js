const puppeteer = require('puppeteer');
const axios = require('axios');
const fs = require('fs');

// Настройки
const ADSPOWER_API = "http://local.adspower.net:50325";
const PROFILE_ID = "k19gbb67"; 

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runGroupPoster(groupUrl, postText, imagePath) {
    try {
        console.log(`[INFO] Запускаю профиль AdsPower: ${PROFILE_ID}...`);
        
        const startUrl = `${ADSPOWER_API}/api/v1/browser/start?user_id=${PROFILE_ID}&open_tabs=1&headless=0`;
        const response = await axios.get(startUrl);
        const wsUrl = response.data.data.ws.puppeteer;

        const browser = await puppeteer.connect({ browserWSEndpoint: wsUrl, defaultViewport: null });
        const pages = await browser.pages();
        const page = pages[0] || await browser.newPage();
        
        console.log(`[INFO] Перехожу: ${groupUrl}...`);
        await page.goto(groupUrl, { waitUntil: 'networkidle2' });
        await sleep(5000);

        console.log(`[SEARCH] Ищу поле ввода...`);
        const inputClicked = await page.evaluate(() => {
            const xpath = "//span[contains(text(), 'Write something')] | //div[@aria-label='Create a public post'] | //span[contains(text(), \"What's on your mind\")]";
            const el = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
            if (el) {
                el.click();
                return true;
            }
            return false;
        });

        if (inputClicked) {
            await sleep(3000);
            console.log(`[ACTION] Ввожу текст...`);
            await page.keyboard.type(postText, { delay: 100 });
            await sleep(2000);

            // Шаг NEXT
            console.log(`[CHECK] Ищу кнопку Next...`);
            const nextClicked = await page.evaluate(() => {
                const xpath = "//div[@role='button']//span[text()='Next'] | //div[@role='button'][@aria-label='Next']";
                const el = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
                if (el) {
                    el.click();
                    return true;
                }
                return false;
            });

            if (nextClicked) {
                console.log(`[ACTION] Нажата кнопка Next.`);
                await sleep(3000);
            }

            // Шаг POST
            console.log(`[ACTION] Жму Post...`);
            const posted = await page.evaluate(() => {
                const xpath = "//div[@aria-label='Post'][@role='button'] | //span[text()='Post'] | //div[@role='button']//span[text()='Post']";
                const el = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
                if (el) {
                    el.click();
                    return true;
                }
                return false;
            });

            if (posted) {
                console.log(`[SUCCESS] Пост отправлен!`);
                await sleep(5000);
            } else {
                console.log(`[WARN] Кнопка Post не найдена.`);
            }
        } else {
            console.log(`[WARN] Не нашел поле ввода.`);
        }

        await browser.disconnect();

    } catch (error) {
        console.error(`[ERROR] ${error.message}`);
    }
}

const args = process.argv.slice(2);
if (args.length >= 1) {
    runGroupPoster(args[0], args[1] || "Test post");
} else {
    console.log("Usage: node GroupPoster.js <URL> [TEXT]");
}
