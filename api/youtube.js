// Latest videos from the Black Belt Guitars YouTube channel, via its public RSS feed.
// No API key needed. Cached at the edge for an hour.
const CHANNEL_ID = 'UCvQuhft-EsrSnK8wsDqBIEw';

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

export default async function handler(req, res) {
  try {
    const r = await fetch(
      'https://www.youtube.com/feeds/videos.xml?channel_id=' + CHANNEL_ID,
      { headers: { 'user-agent': 'blackbeltguitars.vercel.app' } }
    );
    if (!r.ok) throw new Error('feed ' + r.status);
    const xml = await r.text();
    const videos = [];
    const entryRe = /<entry>([\s\S]*?)<\/entry>/g;
    let m;
    while ((m = entryRe.exec(xml)) !== null && videos.length < 15) {
      const e = m[1];
      const id = (e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
      const title = (e.match(/<title>([^<]+)<\/title>/) || [])[1];
      const published = (e.match(/<published>([^<]+)<\/published>/) || [])[1];
      if (id) {
        videos.push({
          id,
          title: decodeEntities(title || ''),
          published: published || null,
          thumb: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg',
          url: 'https://www.youtube.com/watch?v=' + id,
        });
      }
    }
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    res.status(200).json({ videos });
  } catch (err) {
    res.setHeader('Cache-Control', 's-maxage=60');
    res.status(502).json({ videos: [], error: 'feed unavailable' });
  }
}
