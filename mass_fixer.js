const fs = require('fs');
const path = require('path');

const dir = './scripts_final';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));

files.forEach(file => {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    
    if (content.includes('page.$x(')) {
        console.log(`Fixing ${file}...`);
        // Заменяем page.$x(...) на page.evaluateHandle(() => { ... XPath logic ... })
        content = content.replace(/page\.\$x\((.*?)\)/g, (match, xpath) => {
            return `page.evaluateHandle((xpath) => {
                const res = document.evaluate(xpath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
                const results = [];
                for (let i = 0; i < res.snapshotLength; i++) results.push(res.snapshotItem(i));
                return results;
            }, ${xpath})`;
        });
        fs.writeFileSync(filePath, content);
    }
});
console.log('All files processed.');