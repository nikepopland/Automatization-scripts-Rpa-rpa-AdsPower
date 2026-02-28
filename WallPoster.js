const puppeteer = require('puppeteer-core');
const fs = require('fs');
const Humanizer = require('./Humanizer');

async function runWallPoster(browserWsEndpoint, postText) {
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

    console.log('Navigating to Facebook...');
    await page.goto('https://www.facebook.com', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await Humanizer.randomWait(3000, 5000);

    // 1. Открытие диалога создания поста
    console.log('Opening create post dialog...');
    
    // Приоритетный селектор: кнопка с aria-label содержащим "What's on your mind"
    let createPostClicked = false;
    
    // Попытка 1: aria-label селектор
    const createPostButton = await page.$('div[role="button"][aria-label*="What\'s on your mind"]');
    if (createPostButton) {
        await createPostButton.click();
        createPostClicked = true;
        console.log('Clicked create post button using aria-label selector.');
    }
    
    // Попытка 2: поиск по тексту
    if (!createPostClicked) {
        console.log('Trying to find create post button by text content...');
        const buttons = await page.$$('div[role="button"]');
        for (const btn of buttons) {
            const text = await page.evaluate(el => el.textContent, btn);
            if (text && text.includes("What's on your mind")) {
                await btn.click();
                createPostClicked = true;
                console.log('Clicked "What\'s on your mind?" button by text.');
                break;
            }
        }
    }
    
    // Попытка 3: старый RPA+ селектор
    if (!createPostClicked) {
        console.log('Trying RPA+ selector for create post button...');
        const rpaPlusButton = await page.$('[role="region"] [role="button"] [style*="box"]');
        if (rpaPlusButton) {
            await rpaPlusButton.click();
            createPostClicked = true;
            console.log('Clicked create post button using RPA+ selector.');
        }
    }
    
    if (!createPostClicked) {
        throw new Error('Could not find create post button. Are you logged in?');
    }

    await Humanizer.randomWait(2000, 4000);

    // 2. Ввод текста поста
    console.log(`Typing post text: "${postText}"...`);
    
    // Приоритетный селектор: textbox внутри диалога
    let textBox = await page.$('div[role="dialog"] div[role="textbox"]');
    
    // Альтернативный селектор
    if (!textBox) {
        console.log('Trying alternative textbox selector...');
        textBox = await page.$('form[method="POST"] div[role="textbox"]');
    }
    
    // Еще один альтернативный селектор
    if (!textBox) {
        console.log('Trying contenteditable textbox selector...');
        textBox = await page.$('div[contenteditable="true"][role="textbox"]');
    }
    
    if (!textBox) {
        throw new Error('Could not find post textbox.');
    }
    
    await textBox.click();
    await Humanizer.randomWait(500, 1000);
    await page.keyboard.type(postText, { delay: Humanizer.randomInt(50, 150) });
    console.log('Post text entered.');

    await Humanizer.randomWait(1000, 2000);

    // 3. Публикация поста
    console.log('Publishing post...');
    
    // Приоритетный селектор: кнопка Post внутри диалога
    let postButton = await page.$('div[role="dialog"] div[aria-label="Post"]');
    
    // Альтернативный селектор
    if (!postButton) {
        console.log('Trying alternative Post button selector...');
        postButton = await page.$('div[aria-label="Post"][role="button"]');
    }
    
    // Поиск по тексту
    if (!postButton) {
        console.log('Trying to find Post button by text...');
        const dialogButtons = await page.$$('div[role="dialog"] div[role="button"]');
        for (const btn of dialogButtons) {
            const text = await page.evaluate(el => el.textContent, btn);
            if (text && text.trim() === 'Post') {
                postButton = btn;
                console.log('Found Post button by text.');
                break;
            }
        }
    }
    
    if (!postButton) {
        throw new Error('Could not find Post button.');
    }
    
    // Ждем, пока кнопка станет активной
    await page.waitForFunction(
        () => {
            const btn = document.querySelector('div[role="dialog"] div[aria-label="Post"]');
            if (!btn) return false;
            return !btn.getAttribute('aria-disabled') && btn.getAttribute('aria-disabled') !== 'true';
        },
        { timeout: 10000 }
    ).catch(() => {
        console.log('Post button might still be disabled, attempting click anyway...');
    });
    
    await Humanizer.randomWait(500, 1500);
    await postButton.click();
    console.log('Clicked Post button.');

    // Ждем закрытия модального окна
    await page.waitForSelector('div[role="dialog"]', { hidden: true, timeout: 20000 }).catch(() => {
        console.log('Post dialog might not have closed as expected, but post should be sent.');
    });
    console.log('Post published successfully.');
    
    await Humanizer.randomWait(5000, 7000);

    // 4. Скриншот
    console.log('Taking success screenshot...');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const screenshotPath = `post_success_${timestamp}.png`;
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`Screenshot saved to ${screenshotPath}`);

  } catch (error) {
    console.error('WallPoster error:', error);
    if (page) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        await page.screenshot({ path: `error_wallposter_${timestamp}.png`, fullPage: false }).catch(err => console.error('Failed to take error screenshot:', err));
    }
  } finally {
    if (browser) {
      console.log('Disconnecting from browser...');
      await browser.disconnect();
      console.log('Browser disconnected.');
    }
  }
}

const browserWsEndpoint = process.argv[2];
const postTextFromArgs = process.argv[3];

if (browserWsEndpoint && postTextFromArgs) {
  runWallPoster(browserWsEndpoint, postTextFromArgs);
} else {
  console.error('Usage: node WallPoster.js <browserWsEndpoint> "<postText>"');
}
