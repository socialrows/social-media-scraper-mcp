# Social Media Scraper MCP Server

One server for nine platforms: Instagram, TikTok, YouTube, X, Facebook, Reddit, Threads, Bluesky and LinkedIn. Ask in normal words, it finds the right one of 136 endpoints and reads the answer.

Works with Claude, Codex, Cursor and every other program that supports MCP. [More about it](https://socialrows.com/mcp)

## Ask things like

- What are people saying about us on all platforms?
- Is this username still free anywhere?
- Which of our last 20 reels did best, and what do they have in common?
- Compare how Adidas and Nike do on TikTok, Instagram and YouTube.

## Set it up in a minute

**1. Run the command for your assistant**

| Assistant | Command |
|---|---|
| Claude Code or Claude desktop | `npx -y socialrows-social-media-scraper-mcp install claude` |
| Codex | `npx -y socialrows-social-media-scraper-mcp install codex` |
| Cursor | `npx -y socialrows-social-media-scraper-mcp install cursor` |

**2. Paste your key.** The installer opens the page where you create it. 100 requests are free, no card needed.

**3. Restart your assistant and ask:** "What are people saying about us on all platforms?"

Your key goes only to SocialRows and into your assistant's settings. Your other servers stay as they are.

### Without installing anything

In the Claude app, go to Settings, Connectors, Add custom connector, paste this address and log in when the browser opens. No key needed. It also works in other apps that take a server address:

```
https://mcp.socialrows.com/mcp
```

### By hand

Create a key at [socialrows.com](https://socialrows.com/dashboard/api-keys) and add this to the MCP settings of your app:

```json
{
  "mcpServers": {
    "socialrows-social-media-scraper": {
      "command": "npx",
      "args": [
        "-y",
        "socialrows-social-media-scraper-mcp"
      ],
      "env": {
        "SOCIALROWS_API_KEY": "your key"
      }
    }
  }
}
```

This package passes messages on to SocialRows and adds your key. It has no dependencies and needs Node 18 or newer.

## Only need one platform?

The server above covers everything. These 12 smaller ones know one thing well, with the same account and the same credits. Put the name of the package into the command above, for example `npx -y socialrows-tiktok-scraper-mcp install claude`.

| Server | What it does | Tools | Package | Address |
|---|---|---|---|---|
| [Instagram Scraper MCP Server](https://socialrows.com/instagram-mcp) | Get Instagram profiles, posts, reels, comments, stories and transcripts in Claude or Codex. | 15 | [npm](https://www.npmjs.com/package/socialrows-instagram-scraper-mcp) | `https://mcp.socialrows.com/instagram` |
| [TikTok Scraper MCP Server](https://socialrows.com/tiktok-mcp) | Get TikTok videos, comments, transcripts, hashtags, trends and shop data in Claude or Codex. | 14 | [npm](https://www.npmjs.com/package/socialrows-tiktok-scraper-mcp) | `https://mcp.socialrows.com/tiktok` |
| [YouTube Scraper MCP Server](https://socialrows.com/youtube-mcp) | Get YouTube videos, channels, comments and transcripts in Claude or Codex. No Google API key. | 12 | [npm](https://www.npmjs.com/package/socialrows-youtube-scraper-mcp) | `https://mcp.socialrows.com/youtube` |
| [Twitter (X) Scraper MCP Server](https://socialrows.com/x-mcp) | Search tweets and get X posts, replies, followers and trends in Claude or Codex. No X API key. | 12 | [npm](https://www.npmjs.com/package/socialrows-twitter-scraper-mcp) | `https://mcp.socialrows.com/x` |
| [Facebook Scraper MCP Server](https://socialrows.com/facebook-mcp) | Get Facebook Page posts, reels, comments, groups, events and Marketplace data in Claude or Codex. | 14 | [npm](https://www.npmjs.com/package/socialrows-facebook-scraper-mcp) | `https://mcp.socialrows.com/facebook` |
| [Reddit Scraper MCP Server](https://socialrows.com/reddit-mcp) | Search Reddit posts, read comments and subreddits in Claude or Codex. No Reddit API key needed. | 12 | [npm](https://www.npmjs.com/package/socialrows-reddit-scraper-mcp) | `https://mcp.socialrows.com/reddit` |
| [Threads Scraper MCP Server](https://socialrows.com/threads-mcp) | Search Threads posts and read profiles, replies and tags in Claude or Codex. No login needed. | 8 | [npm](https://www.npmjs.com/package/socialrows-threads-scraper-mcp) | `https://mcp.socialrows.com/threads` |
| [Bluesky Scraper MCP Server](https://socialrows.com/bluesky-mcp) | Search Bluesky posts and read profiles, followers, likes and replies in Claude or Codex. | 10 | [npm](https://www.npmjs.com/package/socialrows-bluesky-scraper-mcp) | `https://mcp.socialrows.com/bluesky` |
| [LinkedIn Scraper MCP Server](https://socialrows.com/linkedin-mcp) | Get LinkedIn companies, profiles, jobs, posts and ads in Claude or Codex. No LinkedIn login. | 10 | [npm](https://www.npmjs.com/package/socialrows-linkedin-scraper-mcp) | `https://mcp.socialrows.com/linkedin` |
| [YouTube Transcript MCP Server](https://socialrows.com/youtube-transcript-mcp) | Get YouTube video transcripts, subtitles and captions in Claude and Codex, with times or as text. | 6 | [npm](https://www.npmjs.com/package/socialrows-youtube-transcript-mcp) | `https://mcp.socialrows.com/youtube-transcript` |
| [Facebook Ads Library Scraper MCP](https://socialrows.com/facebook-ad-library-mcp) | Search the Meta Ad Library in Claude or Codex: competitors' Facebook and Instagram ads, with text. | 6 | [npm](https://www.npmjs.com/package/socialrows-facebook-ads-library-scraper-mcp) | `https://mcp.socialrows.com/facebook-ad-library` |
| [TikTok Comments Scraper MCP](https://socialrows.com/tiktok-comments-mcp) | Get TikTok comments and replies in Claude or Codex, find questions, feedback and sentiment. | 5 | [npm](https://www.npmjs.com/package/socialrows-tiktok-comments-scraper-mcp) | `https://mcp.socialrows.com/tiktok-comments` |

## Rather a program than an assistant?

These work on the command line and save everything for Excel: [tiktok-scraper](https://github.com/socialrows/tiktok-scraper), [instagram-scraper](https://github.com/socialrows/instagram-scraper), [youtube-scraper](https://github.com/socialrows/youtube-scraper), [youtube-transcript](https://github.com/socialrows/youtube-transcript), [facebook-ads-library-scraper](https://github.com/socialrows/facebook-ads-library-scraper), [reddit-scraper](https://github.com/socialrows/reddit-scraper).

## Tools of the big server

| Tool | What it does |
|---|---|
| `find_endpoint` | Find out which of the 136 endpoints answers a question. |
| `get_data` | Run one endpoint and get one page of live public data, such as a profile, a post, comments or search results. |
| `collect_data` | Run one endpoint page after page until there are enough results, for example the last 100 comments. |
| `search_everywhere` | Search one topic on TikTok, YouTube, Reddit, Threads, Bluesky and LinkedIn at once and get up to 10 posts from each, with text, author and numbers. |
| `get_account` | Get the SocialRows credits that are left and how many credits and requests were used in the last 30 days, with a link to buy more. |

## Price

100 requests are free. After that you buy credits once, from $49, and they never expire. Failed and empty requests cost nothing. [Prices](https://socialrows.com/pricing)

It only reads public data. It can't post, like or message for you, and it never asks for your social media logins.

Not affiliated with the platforms named here. [Terms](https://socialrows.com/terms), [privacy](https://socialrows.com/privacy), hello@socialrows.com
