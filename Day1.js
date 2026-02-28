const puppeteer = require('puppeteer-core');
const path = require('path');
const Humanizer = require('./Humanizer');

// Функция для взаимодействия с постами (лайк, возможно комментарий)
async function interactWithPost(page, postElement, comments = []) {
    await Humanizer.randomWait(1000, 2000);

    // Попытка лайкнуть пост
    const likeButton = await postElement.$('div[aria-label="Like"]');
    if (likeButton) {
        console.log('Found like button, attempting to click.');
        await likeButton.click();
        console.log('Liked a post.');
        await Humanizer.randomWait(500, 1500);
    } else {
        console.log('Like button not found for this post.');
    }

    // Попытка прокомментировать пост, если есть комментарии
    if (comments.length > 0) {
        const commentButton = await postElement.$('div[aria-label="Leave a comment"]');
        if (commentButton) {
            console.log('Found comment button, attempting to click.');
            await commentButton.click();
            await Humanizer.randomWait(2000, 4000);
            
            const commentBox = await page.$('form[role="presentation"] div[contenteditable="true"][role="textbox"]');
            if (commentBox) {
                const randomComment = comments[Humanizer.randomInt(0, comments.length - 1)];
                console.log(`Typing comment: "${randomComment}".`);
                await commentBox.type(randomComment, { delay: Humanizer.randomInt(50, 150) });
                await Humanizer.randomWait(1000, 2000);
                await page.keyboard.press('Enter');
                console.log(`Commented: "${randomComment}".`);
                await Humanizer.randomWait(3000, 5000);
            } else {
                console.log('Comment textbox not found.');
            }
        }
    } else {
        console.log('No comments provided, skipping commenting.');
    }
}

async function runDay1(browserWsEndpoint, commentsForPosts = []) {
  let browser;
  let page; 
  try {
    console.log(`Attempting to connect to browser at ${browserWsEndpoint}...`);
    browser = await puppeteer.connect({
      browserWSEndpoint: browserWsEndpoint,
      defaultViewport: null,
      timeout: 90000 
    });
    console.log('Successfully connected to browser.');

    page = await browser.newPage(); 
    console.log('New page created.');

    console.log('Navigating to Facebook homepage...');
    await page.goto('https://www.facebook.com/', { waitUntil: 'domcontentloaded', timeout: 90000 }); 
    console.log('Navigated to Facebook homepage.');
    await Humanizer.randomWait(3000, 5000);

    // --- Проверка языка и смена --- 
    console.log('Checking language...');
    const lang = await page.evaluate(() => document.documentElement.getAttribute('lang'));
    if (lang !== 'en') {
      console.log(`Current language is ${lang}, changing to English (US)...`);
      await page.goto('https://www.facebook.com/settings/?tab=language', { waitUntil: 'domcontentloaded', timeout: 90000 });
      await Humanizer.randomWait(5000, 7000);
      
      const langButton = await page.$('div[role="main"] div[style*="border-radius"] [role="button"]');
      if (langButton) {
          console.log('Found language change button, clicking it.');
          await langButton.click();
          await Humanizer.randomWait(5000, 7000);
      } else {
          console.warn('Language change button not found.');
      }

      const langInput = await page.$('div[aria-labelledby][role="dialog"] input[placeholder][type="text"]');
      if (langInput) {
        console.log('Found language input field, typing "US".');
        await langInput.type('US', { delay: Humanizer.randomInt(50, 150) });
        await Humanizer.randomWait(1000, 2000);
        const firstResult = await page.$('div[aria-labelledby][role="dialog"] div[data-visualcompletion="ignore-dynamic"] > div:nth-of-type(1)');
        if (firstResult) {
            console.log('Selected language from search results.');
            await firstResult.click();
        } else {
            console.log('Pressed Enter to confirm language.');
            await page.keyboard.press('Enter');
        }
      } else {
          console.log('Language input field not found.');
      }
      await Humanizer.randomWait(5000, 7000);
      await page.goto('https://www.facebook.com/', { waitUntil: 'domcontentloaded', timeout: 90000 });
      console.log('Navigated back to Facebook homepage after language change.');
      await Humanizer.randomWait(3000, 5000);
    } else {
        console.log('Language is already English (US).');
    }

    console.log('Starting smart scroll...');
    await Humanizer.smartScroll(page, 2000);
    await Humanizer.randomWait(2000, 4000);

    console.log('Liking and potentially commenting on posts...');
    const postsToInteract = Humanizer.randomInt(2, 4);
    for (let i = 0; i < postsToInteract; i++) {
        console.log(`Processing post interaction ${i + 1}/${postsToInteract}.`);
        await Humanizer.randomWait(1000, 2000);
        await Humanizer.smartScroll(page, Humanizer.randomInt(300, 800)); 
        await Humanizer.randomWait(2000, 4000);
        
        const allPosts = await page.$$('div[role="feed"] > div[data-pagelet^="FeedUnit_"]');
        if (allPosts.length > 0) {
            const randomIndex = Humanizer.randomInt(0, allPosts.length - 1);
            const postElement = allPosts[randomIndex];
            console.log(`Interacting with selected post.`);
            await interactWithPost(page, postElement, commentsForPosts);
        } else {
            console.log('No posts found to interact with on this scroll.');
        }
    }
    
    // --- Просмотр сторис (улучшенная логика) ---
    console.log('Navigating to Stories page...');
    await page.goto('https://www.facebook.com/stories', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await Humanizer.randomWait(3000, 5000);

    // Закрытие модального окна "You're viewing Stories" (если появилось)
    const okButton = await page.$('div[role="dialog"] div[role="button"]');
    if (okButton) {
        const buttonText = await page.evaluate(el => el.textContent, okButton);
        if (buttonText && buttonText.toLowerCase().includes('ok')) {
            console.log('Found "OK" dialog, clicking to dismiss.');
            await okButton.click();
            await Humanizer.randomWait(2000, 3000);
        }
    }
    // Альтернативный селектор для кнопки OK
    const okButtonAlt = await page.$('div[aria-label="OK"], button:has-text("OK")');
    if (okButtonAlt) {
        console.log('Found alternative "OK" button, clicking to dismiss.');
        await okButtonAlt.click();
        await Humanizer.randomWait(2000, 3000);
    }

    // Проверка наличия сторис для просмотра
    const noStoriesText = await page.evaluate(() => {
        const body = document.body.innerText;
        return body.includes('Select a story to open') || body.includes('their stories will show up here');
    });

    if (noStoriesText) {
        console.log('No stories available to watch. Skipping story viewing.');
    } else {
        console.log('Stories available. Attempting to watch stories...');
        const storiesToWatch = Humanizer.randomInt(2, 4);
        
        // Попытка найти и кликнуть первую сторис в левой панели
        const storyCards = await page.$$('div[role="listitem"] a, div[data-pagelet*="Story"] a');
        if (storyCards.length > 0) {
            console.log(`Found ${storyCards.length} story cards. Clicking the first one.`);
            await storyCards[0].click();
            await Humanizer.randomWait(3000, 5000);

            for (let i = 0; i < storiesToWatch; i++) {
                console.log(`Watching story ${i + 1}/${storiesToWatch}.`);
                await Humanizer.randomWait(4000, 7000); // Смотрим сторис несколько секунд
                
                // Переход к следующей сторис (стрелка вправо или клик)
                const nextButton = await page.$('div[aria-label="Next story"], div[aria-label="Next"], button[aria-label="Next"]');
                if (nextButton) {
                    await nextButton.click();
                    console.log('Clicked next story button.');
                } else {
                    // Используем клавишу стрелки вправо как запасной вариант
                    await page.keyboard.press('ArrowRight');
                    console.log('Pressed ArrowRight to advance story.');
                }
                await Humanizer.randomWait(1000, 2000);
            }
        } else {
            console.log('No story cards found in the sidebar. Skipping story viewing.');
        }
    }

    // Выход из режима просмотра сторис
    await page.keyboard.press('Escape');
    console.log('Pressed Escape to exit story viewer.');
    await Humanizer.randomWait(1000, 2000);

    console.log('Day 1 Warmup completed successfully.');

  } catch (error) {
    console.error('Day 1 script error:', error);
    if (page) { 
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        console.log(`Taking error screenshot to error_day1_snapshot_${timestamp}.png`);
        await page.screenshot({ path: `error_day1_snapshot_${timestamp}.png`, fullPage: false }).catch(err => console.error('Failed to take error screenshot in Day1:', err));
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
const rawComments = process.argv[3];

let commentsForPosts = [];
if (rawComments) {
    try {
        commentsForPosts = JSON.parse(rawComments);
        if (!Array.isArray(commentsForPosts)) {
            console.error('Error: comments argument must be a JSON array of strings.');
            commentsForPosts = [];
        }
    } catch (e) {
        console.error('Error parsing comments argument as JSON:', e);
        commentsForPosts = [];
    }
}

if (browserWsEndpoint) {
  runDay1(browserWsEndpoint, commentsForPosts);
} else {
  console.error('Usage: node Day1.js <browserWsEndpoint> ["[\"comment1\",\"comment2\"]"]');
}
