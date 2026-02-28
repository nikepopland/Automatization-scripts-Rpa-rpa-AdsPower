const puppeteer = require('puppeteer-core');
const Humanizer = require('./Humanizer');

async function runTopicPostCommenter(browserWsEndpoint, topic, commentText) {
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

    const scrollIterations = Humanizer.randomInt(2, 4);
    for (let i = 0; i < scrollIterations; i++) {
        await Humanizer.smartScroll(page, Humanizer.randomInt(500, 1500));
        await Humanizer.randomWait(2000, 4000);
    }

    // Ищем кнопки "Leave a comment"
    console.log('Looking for posts to comment on...');
    const commentButtonSelector = 'div[aria-label="Leave a comment"][role="button"]';
    const commentButtons = await page.$$(commentButtonSelector);

    console.log(`Found ${commentButtons.length} potential posts.`);

    if (commentButtons.length > 0) {
        // Выбираем случайный пост из найденных (или первый)
        const randomIndex = Humanizer.randomInt(0, Math.min(3, commentButtons.length - 1));
        const button = commentButtons[randomIndex];

        await Humanizer.randomWait(1000, 2000);
        await button.click();
        console.log('Clicked comment button.');
        
        await Humanizer.randomWait(2000, 4000);

        // Ищем поле ввода
        const commentBoxSelector = 'div[role="textbox"][contenteditable="true"]';
        // Ждем появления поля, так как оно может быть внутри диалога или разворачиваться
        try {
            await page.waitForSelector(commentBoxSelector, { timeout: 10000 });
            const commentBox = await page.$(commentBoxSelector);
            
            if (commentBox) {
                console.log(`Typing comment: "${commentText}"...`);
                await commentBox.click();
                await Humanizer.randomWait(500, 1000);
                await commentBox.type(commentText, { delay: Humanizer.randomInt(50, 150) });
                await Humanizer.randomWait(1000, 2000);
                await page.keyboard.press('Enter');
                console.log('Comment submitted.');
                await Humanizer.randomWait(3000, 5000);
            }
        } catch (e) {
            console.log('Comment box not found or could not type:', e.message);
        }
    } else {
        console.log('No comment buttons found on the search results page.');
    }
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    await page.screenshot({ path: `topic_commenter_result_${timestamp}.png`, fullPage: false });

  } catch (error) {
    console.error('Error executing TopicPostCommenter script:', error);
    if (page) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        await page.screenshot({ path: `error_topic_commenter_${timestamp}.png`, fullPage: false }).catch(err => console.error('Failed to take error screenshot:', err));
    }
  } finally {
    if (browser) await browser.disconnect();
  }
}

const browserWsEndpoint = process.argv[2];
const topic = process.argv[3];
const commentText = process.argv[4];

if (browserWsEndpoint && topic && commentText) {
  runTopicPostCommenter(browserWsEndpoint, topic, commentText);
} else {
  console.error('Usage: node TopicPostCommenter.js <browserWsEndpoint> <topic> <commentText>');
}
