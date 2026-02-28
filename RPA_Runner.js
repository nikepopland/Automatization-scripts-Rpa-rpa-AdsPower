const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// --- Helper: Random Sleep ---
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const randomSleep = async (min, max) => {
    const time = Math.floor(Math.random() * (max - min + 1)) + min;
    console.log(`[Wait] Sleeping for ${time}ms...`);
    await sleep(time);
};

// --- Helper: Get Element Handle (CSS or XPath) ---
const getElement = async (page, selector, type) => {
    try {
        if (type === 'XPath' || type === 'xpath') {
            const elements = await page.evaluateHandle((xpath) => {
                const res = document.evaluate(xpath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
                const results = [];
                for (let i = 0; i < res.snapshotLength; i++) results.push(res.snapshotItem(i));
                return results;
            }, selector);
            return elements.length > 0 ? elements[0] : null;
        } else {
            // Default to CSS
            return await page.$(selector);
        }
    } catch (e) {
        console.error(`[Error] Failed to find element ${selector} (${type}): ${e.message}`);
        return null;
    }
};

// --- Helper: Check Existence for IfElse ---
const checkExist = async (page, selector, type) => {
    const el = await getElement(page, selector, type);
    return el !== null;
};

// --- Main RPA Runner Class ---
class RPARunner {
    constructor(jsonPath) {
        this.jsonPath = jsonPath;
        this.browser = null;
        this.page = null;
        this.data = null;
        this.nodeMap = {};
    }

    async init() {
        console.log(`[Init] Loading scenario from: ${this.jsonPath}`);
        try {
            const raw = fs.readFileSync(this.jsonPath, 'utf8');
            this.data = JSON.parse(raw);
        } catch (e) {
            console.error(`[Fatal] Could not read JSON: ${e.message}`);
            process.exit(1);
        }

        // Map nodes by ID for quick lookup if "nodes" format is used
        if (this.data.nodes && Array.isArray(this.data.nodes)) {
            this.data.nodes.forEach(node => {
                this.nodeMap[node.id] = node;
            });
        }

        console.log('[Init] Launching Browser...');
        this.browser = await puppeteer.launch({
            headless: false, // Visible for debugging/RPA
            defaultViewport: null,
            args: ['--start-maximized', '--no-sandbox', '--disable-setuid-sandbox']
        });
        const pages = await this.browser.pages();
        this.page = pages.length > 0 ? pages[0] : await this.browser.newPage();
        console.log('[Init] Browser ready.');
    }

    async close() {
        if (this.browser) {
            await this.browser.close();
            console.log('[Stop] Browser closed.');
        }
    }

    // --- Execution Logic ---
    async run() {
        try {
            if (this.data.nodes) {
                // Flowchart mode (AdsPower "Process" style)
                // Look for a start node or use the first one if not specified
                // Often start nodes have type 'start' or specific ID. 
                // We'll assume standard AdsPower structure where there is a start node.
                let currentNode = this.data.nodes.find(n => n.type === 'start') || this.data.nodes[0];
                
                if (!currentNode) {
                    throw new Error('No start node found.');
                }

                console.log(`[Run] Starting flow execution from node ${currentNode.id} (${currentNode.type})`);
                await this.executeFlow(currentNode);

            } else if (Array.isArray(this.data)) {
                // Sequential array mode (simple steps)
                console.log('[Run] Starting sequential execution...');
                for (const step of this.data) {
                    await this.executeStep(step);
                }
            } else {
                throw new Error('Unknown JSON format (no "nodes" or array found).');
            }
        } catch (e) {
            console.error(`[Fatal] Execution failed: ${e.message}`);
            console.error(e.stack);
        } finally {
            await this.close();
        }
    }

    // Recursive flow executor
    async executeFlow(node) {
        if (!node) return;

        console.log(`[Step] Processing node: ${node.type} (ID: ${node.id})`);
        
        let nextNodeId = null;

        // Execute the action for this node
        try {
            const result = await this.executeAction(node);
            
            // Determine next node based on result (for ifElse) or default flow
            if (node.type === 'ifElse') {
                // ifElse result should be true/false
                if (result === true) {
                    // Start branch (often labeled 'yes' or first child)
                    // In AdsPower raw JSON, connections might be stored in 'children' or 'nextNodeId'
                    // Adapting generic logic here: check for 'children' array where condition met
                    // Simplified: Assuming 'children' has objects like { edge: 'true', nextId: '...' }
                    // OR simple properties like trueNodeId / falseNodeId if customized.
                    // Let's assume standard AdsPower export often puts connections in a separate list or children.
                    
                    // HEURISTIC: Check specific "yes" property or first child
                    nextNodeId = node.children && node.children.length > 0 ? node.children[0].nextId : null; 
                    // Note: You may need to adjust this field mapping based on exact JSON export structure
                } else {
                    // False branch
                    nextNodeId = node.children && node.children.length > 1 ? node.children[1].nextId : null;
                }
            } else {
                // Linear flow
                nextNodeId = node.nextNodeId || (node.children && node.children.length > 0 ? node.children[0].nextId : null);
            }

        } catch (e) {
            console.error(`[Error] Error in node ${node.id}: ${e.message}`);
            // Decide if we should continue or stop. For now, log and try next if exists.
        }

        if (nextNodeId && this.nodeMap[nextNodeId]) {
            await this.executeFlow(this.nodeMap[nextNodeId]);
        } else {
            console.log(`[Flow] End of branch (Next ID: ${nextNodeId || 'None'}).`);
        }
    }

    async executeStep(step) {
        console.log(`[Step] Action: ${step.type}`);
        await this.executeAction(step);
    }

    // --- Action Handler ---
    async executeAction(node) {
        const { type, settings } = node;
        // settings usually contains the params like url, selector, etc.
        // If "settings" is missing, try using "node" itself (flat structure)
        const params = settings || node; 

        switch (type) {
            case 'gotoUrl':
            case 'open-url':
                if (params.url) {
                    console.log(`  -> Going to: ${params.url}`);
                    await this.page.goto(params.url, { waitUntil: 'networkidle2', timeout: 60000 });
                }
                break;

            case 'click':
                const selectorClick = params.selector;
                const selectorTypeClick = params.selectorRadio || 'CSS'; // 'CSS' or 'XPath'
                console.log(`  -> Clicking: ${selectorClick} (${selectorTypeClick})`);
                
                const elClick = await getElement(this.page, selectorClick, selectorTypeClick);
                if (elClick) {
                    await elClick.click();
                } else {
                    throw new Error(`Element not found: ${selectorClick}`);
                }
                break;

            case 'inputContent':
            case 'type-text':
                const selectorInput = params.selector;
                const selectorTypeInput = params.selectorRadio || 'CSS';
                const text = params.content || params.text || '';
                const interval = params.interval || 100; // Typing speed

                console.log(`  -> Typing "${text}" into ${selectorInput}`);
                const elInput = await getElement(this.page, selectorInput, selectorTypeInput);
                if (elInput) {
                    await elInput.type(text, { delay: interval });
                } else {
                    throw new Error(`Element not found for input: ${selectorInput}`);
                }
                break;

            case 'waitTime':
            case 'sleep':
                const min = parseInt(params.minWait || params.time || 1000);
                const max = parseInt(params.maxWait || params.time || 1000);
                await randomSleep(min, max);
                break;

            case 'scrollPage':
                // Use scroll distance or to bottom
                const x = params.scrollX || 0;
                const y = params.scrollY || 500;
                console.log(`  -> Scrolling ${x}, ${y}`);
                
                // Try to use Humanizer if available (not included here, falling back to window.scroll)
                await this.page.evaluate((sx, sy) => {
                    window.scrollBy(sx, sy);
                }, x, y);
                break;

            case 'javaScript':
                if (params.code) {
                    console.log('  -> Executing custom JS...');
                    await this.page.evaluate(params.code);
                }
                break;

            case 'screenshotPage':
                const pathSc = params.path || `screenshot_${Date.now()}.png`;
                console.log(`  -> Saving screenshot to: ${pathSc}`);
                await this.page.screenshot({ path: pathSc, fullPage: !!params.fullPage });
                break;

            case 'ifElse':
                // Check condition. Usually "Element Exist"
                const condition = params.condition || 'exist';
                const selectorIf = params.selector;
                const selectorTypeIf = params.selectorRadio || 'CSS';
                
                console.log(`  -> Checking Condition: ${condition} on ${selectorIf}`);
                
                if (condition === 'exist') {
                    const exists = await checkExist(this.page, selectorIf, selectorTypeIf);
                    console.log(`     Result: ${exists}`);
                    return exists; // Returns boolean to flow controller
                }
                // Add more conditions (text equals, url contains, etc.) here if needed
                return false;

            default:
                if (type !== 'start') {
                    console.warn(`[Warn] Unknown action type: ${type}`);
                }
                break;
        }
    }
}

// --- Entry Point ---
(async () => {
    const args = process.argv.slice(2);
    if (args.length < 1) {
        console.error('Usage: node RPA_Runner.js <path_to_json>');
        process.exit(1);
    }

    const runner = new RPARunner(args[0]);
    await runner.init();
    await runner.run();
})();
