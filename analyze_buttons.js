const cheerio = require('cheerio');
const fs = require('fs');

const html = fs.readFileSync('facebook_feed.html', 'utf8');
const $ = cheerio.load(html);

console.log("--- Анализ кнопок Facebook Reels ---");

// Ищем кнопки Like с любым текстом, похожим на Like/Нравится
const likeCandidates = $('[aria-label*="Like"], [aria-label*="Нравится"]');

console.log(`Найдено кандидатов Like: ${likeCandidates.length}`);
likeCandidates.each((i, el) => {
    console.log(`Кнопка #${i}: tag=${el.tagName}, aria-label="${$(el).attr('aria-label')}", class="${$(el).attr('class')}"`);
});

// Ищем кнопки Next Reel
const nextCandidates = $('[aria-label*="Next"], [aria-label*="Следующее"]');
console.log(`Найдено кандидатов Next: ${nextCandidates.length}`);
nextCandidates.each((i, el) => {
    console.log(`Кнопка #${i}: tag=${el.tagName}, aria-label="${$(el).attr('aria-label')}"`);
});



