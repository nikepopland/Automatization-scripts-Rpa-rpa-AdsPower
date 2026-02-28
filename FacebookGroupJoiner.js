const puppeteer = require('puppeteer');
const axios = require('axios');

// Настройки
const ADSPOWER_API = "http://local.adspower.net:50325";
const PROFILE_ID = "k19gbb67"; 
const SEARCH_QUERY = "Marketing";
const MAX_GROUPS = 3;

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runGroupJoiner() {
    try {
        console.log(`[INFO] Запускаю профиль AdsPower: ${PROFILE_ID}...`);
        
        // 1. Запуск профиля
        const startUrl = `${ADSPOWER_API}/api/v1/browser/start?user_id=${PROFILE_ID}&open_tabs=1&headless=0`;
        const response = await axios.get(startUrl);
        const wsUrl = response.data.data.ws.puppeteer;
        console.log(`[SUCCESS] WS URL: ${wsUrl}`);

        // 2. Подключение
        const browser = await puppeteer.connect({ browserWSEndpoint: wsUrl, defaultViewport: null });
        const pages = await browser.pages();
        const page = pages[0] || await browser.newPage();
        
        console.log(`[INFO] Перехожу к поиску групп: ${SEARCH_QUERY}...`);
        // Правильный URL поиска групп
        await page.goto(`https://www.facebook.com/groups/search/groups/?q=${encodeURIComponent(SEARCH_QUERY)}`, { waitUntil: 'networkidle2' });
        await sleep(5000);

        // ... Логика поиска кнопок (уже написана ниже) ...
        
        // Селекторы (English Only)
        // Ищем aria-label="Join group" или текст "Join"
        // Используем XPath для надежности, так как текст может быть внутри span
        console.log(`[SEARCH] Ищу кнопки Join...`);
        let joinedCount = 0;

        // Попробуем проскроллить
        await page.evaluate(() => window.scrollBy(0, 500));
        await sleep(3000);

        // XPath через evaluate (так как page.$x deprecated)
        const buttons = await page.evaluateHandle(() => {
            const xpath = "//div[@role='button']//span[contains(text(), 'Join')] | //div[@role='button'][@aria-label='Join group']";
            const result = [];
            const nodesSnapshot = document.evaluate(xpath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
            for (let i = 0; i < nodesSnapshot.snapshotLength; i++) {
                result.push(nodesSnapshot.snapshotItem(i));
            }
            return result;
        });
        
        // Преобразуем Handle в ElementHandle[]
        const buttonHandles = [];
        const properties = await buttons.getProperties();
        for (const property of properties.values()) {
            const element = property.asElement();
            if (element) buttonHandles.push(element);
        }
        
        console.log(`[INFO] Найдено кнопок (XPath): ${buttonHandles.length}`);

        for (const btn of buttonHandles) {
            if (joinedCount >= MAX_GROUPS) break;

            // Проверяем видимость
            const isVisible = await btn.evaluate(el => {
                const rect = el.getBoundingClientRect();
                return (rect.top >= 0 && rect.bottom <= window.innerHeight);
            });

            if (isVisible) {
                try {
                    // Проверяем текст (не Joined/Pending)
                    const text = await btn.evaluate(el => el.textContent);
                    if (text.includes('Joined') || text.includes('Pending') || text.includes('Request sent')) {
                        continue;
                    }

                    console.log(`[ACTION] Вступаю в группу #${joinedCount + 1}...`);
                    await btn.click();
                    joinedCount++;
                    
                    // Пауза (анти-спам)
                    const waitTime = Math.floor(Math.random() * 5000) + 4000;
                    console.log(`[WAIT] Жду ${waitTime}ms...`);
                    await sleep(waitTime);

                    // Обработка модальных окон (Rules/Questions)
                    try {
                        // Ждем 2 сек, вдруг появится окно
                        await sleep(2000);
                        
                        // Ищем диалог
                        const dialog = await page.$('div[role="dialog"]');
                        if (dialog) {
                            console.log(`[INFO] Появилось модальное окно (Rules/Questions).`);
                            
                            // Пробуем найти кнопку Submit / Join / Agree / OK
                            const submitBtn = await dialog.$('div[aria-label="Submit"][role="button"], div[aria-label="Join"][role="button"], span:contains("Submit"), span:contains("Agree")');
                            
                            if (submitBtn) {
                                console.log(`[ACTION] Нажимаю Submit/Agree в модальном окне...`);
                                await submitBtn.click();
                                await sleep(2000);
                            } else {
                                // Если кнопки нет (или сложные вопросы) -> жмем Escape (закрыть/отменить)
                                // Или пробуем просто кликнуть по "Exit"
                                console.log(`[WARN] Не нашел кнопку подтверждения. Жму Escape.`);
                                await page.keyboard.press('Escape');
                                await sleep(1000);
                                
                                // Иногда нужно подтвердить выход ("Leave?")
                                const confirmExit = await page.$('div[aria-label="Exit"][role="button"]');
                                if (confirmExit) await confirmExit.click();
                            }
                        }
                    } catch (err) {
                        console.log(`[INFO] Модального окна нет или ошибка обработки: ${err.message}`);
                    }
                    
                } catch (e) {
                    console.error(`[WARN] Не удалось кликнуть: ${e.message}`);
                }
            }
        }

        console.log(`\n[DONE] Вступлений: ${joinedCount}`);
        // await browser.disconnect();

    } catch (error) {
        console.error(`[ERROR] ${error.message}`);
    }
}

runGroupJoiner();

