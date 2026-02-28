const puppeteer = require('puppeteer');
const axios = require('axios');

// Settings
const ADSPOWER_API = "http://local.adspower.net:50325";
const PROFILE_ID = "k15436pc"; // Jakub Rosiński

async function setLanguage() {
  try {
    const response = await axios.get(`${ADSPOWER_API}/api/v1/browser/start?user_id=${PROFILE_ID}&headless=0&open_tabs=1`);
     if (response.data.code !== 0) {
            console.error(`[ERROR] Не удалось запустить профиль: ${response.data.msg}`);
            return;
        }

        const wsUrl = response.data.data.ws.puppeteer;
     console.log(`[SUCCESS] WS URL: ${wsUrl}`);
        const browser = await puppeteer.connect({
            browserWSEndpoint: wsUrl,
             defaultViewport: null,
         });
      const page = await browser.newPage();

    try {
     await page.goto('https://www.facebook.com/settings?tab=language');

     /* const res = await page.evaluate(() => {
             const xpath = "//div[contains(text(), 'Język konta')] | //div[@aria-label='Język konta']";
            const el = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
            if(el) return el.outerHTML || null
            return null
        })
console.log("elem == null : " + (res==null))*/


    } catch (error) {
      console.log("что то пошло не так на старинце смены языка", error);
    }


  } catch (error) {
    console.error('setLanguage  Error:', error);
  }
}

setLanguage()