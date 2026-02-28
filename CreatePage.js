const puppeteer = require('puppeteer');
const Humanizer = require('./Humanizer'); // Assumes Humanizer.js is in the same directory

// Random names if none provided via args
const DEFAULT_NAMES = [
    'Urban Pulse', 
    'Green Horizon', 
    'Tech Pioneer', 
    'Daily Vibe',
    'Modern Living'
];

(async () => {
    const browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null,
        args: ['--start-maximized', '--disable-notifications']
    });

    try {
        const page = await browser.newPage();

        // 1. Go to Page Creation
        await page.goto('https://www.facebook.com/pages/creation', { waitUntil: 'networkidle2' });

        // Wait for load
        if (Humanizer.pause) await Humanizer.pause(page, 2000, 4000);

        // 2. Fill Name
        // Select logic: Argument -> Random Array
        const pageName = process.argv[2] || DEFAULT_NAMES[Math.floor(Math.random() * DEFAULT_NAMES.length)];
        
        // Selector for Page Name input (usually has aria-label="Page name" or similar)
        // We look for the input inside the main creation form
        const nameSelector = 'input[aria-label="Page name"], input[name="name_input"]'; 
        await page.waitForSelector(nameSelector, { timeout: 10000 });
        
        console.log(`Typing page name: ${pageName}`);
        await page.type(nameSelector, pageName, { delay: 100 });
        
        if (Humanizer.pause) await Humanizer.pause(page, 1000, 2000);

        // 3. Fill Category
        const categoryArg = Math.random() > 0.5 ? 'Marketing' : 'Brand';
        const categorySelector = 'input[aria-label="Category"], input[aria-label="Category (required)"]';
        
        console.log(`Typing category: ${categoryArg}`);
        await page.type(categorySelector, categoryArg, { delay: 150 });
        
        // Wait for suggestions to appear
        if (Humanizer.pause) await Humanizer.pause(page, 1500, 2500);
        
        // Press Enter to select the first category suggestion
        await page.keyboard.press('Enter');

        if (Humanizer.pause) await Humanizer.pause(page, 1000, 3000);

        // 4. Click 'Create Page'
        // Find button usually by text or aria-label
        const createBtnSelector = '[aria-label="Create Page"], [aria-label="Create page"]';
        
        // Sometimes the button is disabled until validation passes. Wait a moment.
        await new Promise(r => setTimeout(r, 2000));

        const createBtn = await page.$(createBtnSelector);
        
        if (createBtn) {
            console.log("Clicking 'Create Page'...");
            await createBtn.click();
        } else {
            console.error("Create Page button not found or selector changed.");
        }
        
        // Wait to see result
        if (Humanizer.pause) await Humanizer.pause(page, 5000, 10000);

    } catch (err) {
        console.error('Error in CreatePage script:', err);
    } finally {
        // await browser.close();
    }
})();
