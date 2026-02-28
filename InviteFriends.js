const puppeteer = require('puppeteer');
const Humanizer = require('./Humanizer'); // Assumes Humanizer.js is in the same directory

(async () => {
    // Basic browser setup
    const browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null,
        args: ['--start-maximized', '--disable-notifications']
    });

    try {
        const page = await browser.newPage();
        
        // 1. Go to Friends Suggestions
        await page.goto('https://www.facebook.com/friends/suggestions', { waitUntil: 'networkidle2' });
        
        // 2. Use Humanizer to scroll
        // Assuming Humanizer has a scroll method. If not, standard scroll is:
        // await page.evaluate(() => window.scrollBy(0, window.innerHeight));
        if (Humanizer.scroll) {
            console.log('Scrolling with Humanizer...');
            await Humanizer.scroll(page);
        } else {
            console.log('Humanizer.scroll not found, performing basic scroll...');
            await page.evaluate(() => window.scrollBy(0, 500));
            await new Promise(r => setTimeout(r, 1000));
        }

        // Random pause after scroll
        if (Humanizer.pause) await Humanizer.pause(page, 1000, 3000);

        // 3. Find 'Add Friend' buttons
        // FB often uses "Add friend" (lowercase f) or specific aria-labels.
        // We select buttons that contain "Add friend" in their aria-label.
        const addFriendButtons = await page.$$('[aria-label="Add friend"], [aria-label="Add Friend"]');
        
        console.log(`Found ${addFriendButtons.length} 'Add Friend' buttons.`);

        // 4. Click 3-5 buttons with random pauses
        const buttonsToClick = Math.floor(Math.random() * (5 - 3 + 1)) + 3;
        console.log(`Planning to click ${buttonsToClick} buttons.`);

        for (let i = 0; i < buttonsToClick && i < addFriendButtons.length; i++) {
            const btn = addFriendButtons[i];
            
            // Ensure button is visible before clicking
            try {
                await btn.hover();
                await btn.click();
                console.log(`Clicked button ${i + 1}`);
                
                // Random pause between clicks
                if (Humanizer.pause) {
                    await Humanizer.pause(page, 2000, 5000); 
                } else {
                    await new Promise(r => setTimeout(r, Math.random() * 3000 + 2000));
                }
            } catch (e) {
                console.error(`Failed to click button ${i + 1}:`, e.message);
            }
        }

    } catch (err) {
        console.error('Error in InviteFriends script:', err);
    } finally {
        // Uncomment to close automatically, or leave open for debugging
        // await browser.close();
    }
})();
