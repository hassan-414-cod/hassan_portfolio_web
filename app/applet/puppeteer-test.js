const puppeteer = require('puppeteer');
(async () => {
    const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    const page = await browser.newPage();
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
    
    await page.setContent(`
        <html>
            <body>
                <iframe src="https://reel-score.vercel.app/" width="400" height="400"></iframe>
            </body>
        </html>
    `);
    
    await page.waitForTimeout(5000);
    await browser.close();
})();
