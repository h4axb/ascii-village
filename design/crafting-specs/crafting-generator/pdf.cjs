const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + __dirname + '/crafting.html'); await p.waitForTimeout(500);
  await p.pdf({ path: __dirname + '/out.pdf', format: 'A4', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: '<div></div>',
    footerTemplate: '<div style="font-size:7pt;color:#999;width:100%;text-align:center">Crafting-Generator · <span class="pageNumber"></span>/<span class="totalPages"></span></div>' });
  await b.close();
})();
