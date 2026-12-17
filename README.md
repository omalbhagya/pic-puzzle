# Pic Puzzle

A 100-level jigsaw puzzle with interlocking pieces (4, 9, 16 and 25 pieces). Four groups of 25 levels, each with its own pictures: colorful animals (Starter), sea life, bugs and vehicles (Easy), vehicles, dinosaurs, space and treats (Medium), and famous places including Sri Lankan landmarks (Expert).
Players must enter a player name, and each level unlocks only after the one before it is solved.
Scores appear on a shared public leaderboard.

## Files

- `public/index.html` the whole game (one file, no build step)
- `netlify/functions/leaderboard.mjs` the leaderboard API (`/api/leaderboard`), stored in Netlify Blobs
- `netlify.toml`, `package.json` Netlify settings and the one dependency (`@netlify/blobs`)

## Deploy: GitHub then Netlify

1. Create a new empty repository on GitHub (for example `pic-puzzle`).
2. Upload everything in this folder to it (GitHub: **Add file > Upload files**, drag all files and folders, **Commit**), or push with git:
   ```
   git init && git add . && git commit -m "Pic Puzzle"
   git branch -M main
   git remote add origin https://github.com/<you>/pic-puzzle.git
   git push -u origin main
   ```
3. In Netlify choose **Add new site > Import an existing project > GitHub**, pick the repository and press **Deploy**. No build command or environment variables are needed. Netlify installs `@netlify/blobs`, builds the function and turns on Blobs automatically.
4. Open the site, enter a name, solve level 1 and check **Leaderboard > Everyone**.

Every `git push` redeploys the site.

## Real photos (optional)

All pictures are cartoon illustrations drawn in code. The 25 famous places in the Expert tier (levels 76 to 100) can be swapped for real photographs:

- **Automatic:** on your own computer run `node scripts/fetch-photos.mjs`. It downloads one freely licensed Wikimedia Commons photo per place into `public/images/` (`01.jpg` to `25.jpg`) and writes `credits.json`; the game then shows a **Photo credits** link. Look at every picture afterwards and replace any that you do not like.
- **Your own photos:** save one landscape JPG per place as `public/images/01.jpg` to `25.jpg` in the order of the level list (01 Great Pyramid, 02 Great Wall, 03 Petra, 04 Christ the Redeemer, 05 Machu Picchu, 06 Chichen Itza, 07 Colosseum, 08 Taj Mahal, 09 Sigiriya, 10 Temple of the Tooth, 11 Galle Lighthouse, 12 Nine Arch Bridge, 13 Lotus Tower, 14 Adam's Peak, 15 Ruwanwelisaya, 16 Stilt fishermen, 17 Tea hills, 18 Eiffel Tower, 19 Statue of Liberty, 20 Sydney Opera House, 21 Big Ben, 22 Burj Khalifa, 23 Mount Fuji, 24 Leaning Tower of Pisa, 25 Golden Gate Bridge).
- Any missing file falls back to the illustration. Photos only replace the Expert tier (levels 76 to 100). Only use photos you have the right to publish, and credit them where the license asks.

## Moderating the leaderboard

Entries are stored in Netlify Blobs (store name `leaderboard`). To remove one, open your site in the Netlify dashboard, go to **Blobs** and delete the entry.
Scores are reported by the player's browser, so the function only checks that they are plausible (stars between 1 and 3 per cleared level). It cannot stop a determined cheater.

## Notes

- Free Netlify plan: 300 credits per month; if they run out, the site pauses until the next month.
- Pictures are illustrations drawn in code (no image files), so there is nothing to host or license.
- Jigsaw piece shapes are random on every shuffle and interlock exactly when the picture is solved.

## Player codes (continue on another device)

Each player gets a code like `PANDA-MANGO-KITE-4821` when they pick a name. Progress (nickname, colour, stars, best times) is backed up online under that code by `netlify/functions/progress.mjs` (Netlify Blobs, path `/api/progress`). On a new device the player taps "I already have a player code" and types it.

- Backup is on by default and can be switched off per player in Players, which also deletes the online copy.
- Only a salted SHA-256 hash of the code is stored, so a lost code cannot be recovered.
- Codes have about 34 bits of randomness. That is plenty to stop casual guessing but it is not strong security, so the code only protects game progress. Do not put anything sensitive in this game.
- Progress from two devices is merged: the best result per level wins.
- Moderation: delete any record in the Netlify dashboard under Blobs, store `progress`.
