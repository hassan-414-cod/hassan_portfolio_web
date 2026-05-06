const { chromium } = require('playwright-chromium');
(async () => {
    const browser = await chromium.launch();
    const context = await browser.newContext();
    const page = await context.newPage();
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
    
    // We are going to embed the pages in a local HTML
    await page.setContent(`
        <html>
            <body>
                <iframe src="https://reel-score.vercel.app/"></iframe>
                <iframe src="https://logistics-sand-kappa.vercel.app/"></iframe>
            </body>
        </html>
    `);
    
    await page.waitForTimeout(5000);
    await browser.close();
})();
