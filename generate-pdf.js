const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

(async () => {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    headless: true
  });

  const page = await browser.newPage();
  const filePath = 'file://' + path.resolve('index.html');

  // First pass: load at default viewport to measure
  await page.setViewport({ width: 1240, height: 900 });
  await page.goto(filePath, { waitUntil: 'networkidle2', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);

  // Measure real scroll height
  const totalHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  const totalWidth  = await page.evaluate(() => document.documentElement.scrollWidth);

  console.log(`Document size: ${totalWidth}x${totalHeight}px`);

  // Second pass: set viewport to full document size so nothing is cut off
  await page.setViewport({ width: totalWidth, height: totalHeight });
  await page.goto(filePath, { waitUntil: 'networkidle2', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);

  // Wait a little for any CSS animations/transitions
  await new Promise(r => setTimeout(r, 1500));

  const finalHeight = await page.evaluate(() => document.documentElement.scrollHeight);

  await page.pdf({
    path: 'Top_Miesta_na_Piknik.pdf',
    width:  totalWidth  + 'px',
    height: finalHeight + 'px',
    printBackground: true,
    margin: { top: '0', right: '0', bottom: '0', left: '0' }
  });

  await browser.close();

  const stats = fs.statSync('Top_Miesta_na_Piknik.pdf');
  console.log(`✅ PDF generated! Size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
})();
