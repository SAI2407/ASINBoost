const axios = require('axios');
const cheerio = require('cheerio');

async function fetchProductByASIN(asin) {
  // Allow domain override via env (e.g. set AMAZON_DOMAIN=www.amazon.in)
  const domain = process.env.AMAZON_DOMAIN || 'www.amazon.com';
  const url = `https://${domain}/dp/${asin}`;

  try {
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0 Safari/537.36',
      },
      timeout: 10000,
    });

    const $ = cheerio.load(data);

  const title = $('#productTitle').text().trim() || $('h1 span#title').text().trim();

    const bullets = [];
    $('#feature-bullets li').each((i, el) => {
      const txt = $(el).text().trim();
      if (txt) bullets.push(txt);
    });

    const description = $('#productDescription').text().trim() || $('#bookDescription_feature_div').text().trim() || $('div#description').text().trim();

    // Try to find the main product image - prefer og:image, then known image containers
    let image = null;
    const og = $('meta[property="og:image"]').attr('content') || $('meta[name="og:image"]').attr('content');
    if (og && og.startsWith('http')) image = og;

    if (!image) {
      // Amazon may use img tag with id landingImage or img inside #imgTagWrapperId
      const img1 = $('#landingImage').attr('src') || $('#landingImage').attr('data-old-hires');
      if (img1 && img1.startsWith('http')) image = img1;
    }

    if (!image) {
      const img2 = $('#imgTagWrapperId img').attr('data-old-hires') || $('#imgTagWrapperId img').attr('src');
      if (img2 && img2.startsWith('http')) image = img2;
    }

    if (!image) {
      // fallback: first product image element
      const anyImg = $('img[data-a-image-source\'\']').first().attr('src') || $('img').first().attr('src');
      if (anyImg && anyImg.startsWith('http')) image = anyImg;
    }

    // If no meaningful content found, throw to trigger fallback
    if (!title && bullets.length === 0 && !description) {
      throw new Error('Scrape returned empty result');
    }

  return { title, bullets, description, url, image };
  } catch (err) {
    console.warn('Scraping failed, returning mock sample for development:', err.message);
    // Fallback mock data to allow development without heavy scraping
    return {
      title: 'Sample Product Title for ASIN ' + asin,
      bullets: [
        'Sample bullet 1 describing a feature',
        'Sample bullet 2 describing another feature',
      ],
      description: 'Sample product description. Replace with live scrape in production.',
      url,
      image: 'https://via.placeholder.com/400?text=No+Image',
    };
  }
}

module.exports = { fetchProductByASIN };
