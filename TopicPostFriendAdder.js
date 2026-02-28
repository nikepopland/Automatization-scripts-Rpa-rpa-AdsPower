const puppeteer = require('puppeteer-core');
const Humanizer = require('./Humanizer');

async function runTopicPostFriendAdder(browserWsEndpoint, topic, maxFriendsToAdd) {
  let browser;
  let page;
  try {
    console.log(`Connecting to browser at ${browserWsEndpoint}...`);
    browser = await puppeteer.connect({
      browserWSEndpoint: browserWsEndpoint,
      defaultViewport: null,
      timeout: 90000
    });
    page = await browser.newPage();

    console.log(`Navigating to Facebook post search for topic: "${topic}"...`);
    await page.goto(`https://www.facebook.com/search/posts/?q=${encodeURIComponent(topic)}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await Humanizer.randomWait(5000, 8000);

    let friendsAdded = 0;
    const maxScrolls = Humanizer.randomInt(2, 4);

    for (let i = 0; i < maxScrolls; i++) {
        if (friendsAdded >= maxFriendsToAdd) break;

        await Humanizer.smartScroll(page, Humanizer.randomInt(500, 1500));
        await Humanizer.randomWait(2000, 4000);

        // Ищем ссылки на профили авторов постов
        // Обычно это ссылки внутри h2 или h3 или strong
        // Простой способ: ищем ссылки, которые ведут на /user/ или имеют определенную структуру, но FB ссылки сложнее
        // Попробуем искать элементы, которые выглядят как имя автора (обычно вверху поста)
        
        // Более надежный способ: найти пост, а внутри него найти первую ссылку
        const posts = await page.$$('div[role="article"]');
        console.log(`Found ${posts.length} posts on screen.`);

        for (const post of posts) {
            if (friendsAdded >= maxFriendsToAdd) break;

            // Ищем ссылку на автора внутри поста. Обычно это первая ссылка с жирным текстом или h2/h3
            const authorLink = await post.$('h2 a, h3 a, strong a');
            
            if (authorLink) {
                const authorUrl = await page.evaluate(el => el.href, authorLink);
                // Пропускаем группы и страницы (обычно /groups/ или /pages/ в URL, хотя не всегда)
                if (authorUrl.includes('/groups/') || authorUrl.includes('/pages/')) {
                    continue;
                }

                console.log(`Checking author: ${authorUrl}`);
                
                // Кликаем с Ctrl (cmd) чтобы открыть в новой вкладке? Нет, puppeteer лучше работает с одной
                // Просто кликнем и вернемся назад? Это долго.
                // Лучше открыть в новой странице
                const newPage = await browser.newPage();
                try {
                    await newPage.goto(authorUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
                    await Humanizer.randomWait(3000, 5000);

                    // Ищем кнопку "Add friend"
                    const addFriendButton = await newPage.$('div[aria-label="Add friend"][role="button"]');
                    if (addFriendButton) {
                        await addFriendButton.click();
                        console.log('Clicked "Add friend".');
                        friendsAdded++;
                        await Humanizer.randomWait(2000, 3000);
                    } else {
                        console.log('"Add friend" button not found (already friends, sent, or not allowed).');
                    }
                } catch (e) {
                    console.log('Error processing profile:', e.message);
                } finally {
                    await newPage.close();
                }
                
                await Humanizer.randomWait(1000, 2000);
            }
        }
    }

    console.log(`Finished. Total requests sent: ${friendsAdded}.`);
    
  } catch (error) {
    console.error('Error executing TopicPostFriendAdder script:', error);
  } finally {
    if (browser) await browser.disconnect();
  }
}

const browserWsEndpoint = process.argv[2];
const topic = process.argv[3];
const maxFriendsToAdd = parseInt(process.argv[4], 10) || 3;

if (browserWsEndpoint && topic) {
  runTopicPostFriendAdder(browserWsEndpoint, topic, maxFriendsToAdd);
} else {
  console.error('Usage: node TopicPostFriendAdder.js <browserWsEndpoint> <topic> [maxFriendsToAdd]');
}
